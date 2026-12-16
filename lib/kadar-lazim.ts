/**
 * Kadar lazim eksipien tablet (draf, perlu dicek Naila) dan pengisian otomatis kolom persen.
 * Datanya ada di satu tempat, api/data/kadar_lazim.json, agar bisa dipakai ulang oleh fitur cek kadar eksipien.
 */
import data from "@/api/data/kadar_lazim.json";

export type PeranKadar = "pengisi" | "pengikat" | "penghancur" | "lubricant" | "glidan" | "pembasah";
type Rentang = { min: number; maks: number; saran?: number };
export type KadarLazim = { peran: PeranKadar; min?: number; maks?: number; saran?: number; rasio?: number; sebagai_penghancur?: Rentang };

export const KADAR_LAZIM = data.bahan as Record<string, KadarLazim>;
export const SUMBER_KADAR = data.sumber;
export const KADAR_DRAF = data.status !== "tervalidasi";

const KODE_AMILUM = "amilum_jagung";

export function kadarLazim(kode: string | null | undefined): KadarLazim | undefined {
  return kode ? KADAR_LAZIM[kode] : undefined;
}

const angkaId = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** Teks singkat rentang lazim untuk ditampilkan di baris bahan, mis. "kadar lazim 0,25–5 %". */
export function teksKadarLazim(kode: string | null | undefined): string | null {
  const k = kadarLazim(kode);
  if (!k) return null;
  const bagian: string[] = [];
  if (k.min != null && k.maks != null) bagian.push(`kadar lazim ${angkaId(k.min)}–${angkaId(k.maks)} %`);
  else if (k.peran === "pengisi") bagian.push("pengisi, bisa mengambil sisa hingga 100 %");
  if (k.sebagai_penghancur) bagian.push(`sebagai penghancur ${angkaId(k.sebagai_penghancur.min)}–${angkaId(k.sebagai_penghancur.maks)} %`);
  return bagian.length ? bagian.join("; ") : null;
}

export type BarisKadar = { kunci: number; jenis: "zat_aktif" | "eksipien"; bahan: string | null; nama: string; persen: number | null };
export type HasilIsiKadar = {
  /** Persen baru per kunci baris. Baris yang tidak disebut tidak berubah. */
  persen: Map<number, number>;
  /** Kalimat ringkas tentang apa yang diisi dan apa yang perlu diisi sendiri. */
  pesan: string[];
};

const bulat = (n: number) => Math.round(n * 100) / 100;
const pendek = (nama: string) => nama.split(" (")[0];

/**
 * Isi kadar eksipien secara otomatis.
 * - `isiSaran`: eksipien bukan pengisi yang kolomnya masih kosong diisi nilai saran (kolom yang sudah terisi tidak diubah).
 * - Pengisi selalu mengambil sisa agar total 100 %. Bila ada lebih dari satu, sisa dibagi menurut perbandingan
 *   isian pengisi saat ini; bila belum semua terisi, menurut rasio bawaan (mis. laktosa : MCC = 2 : 1).
 * - Amilum jagung dianggap penghancur bila formula tidak punya penghancur lain dan masih ada pengisi lain.
 */
export function isiKadar(baris: BarisKadar[], isiSaran: boolean): HasilIsiKadar {
  const persen = new Map<number, number>();
  const pesan: string[] = [];
  const terisi = baris.filter((b) => b.nama.trim());
  const eks = terisi.filter((b) => b.jenis === "eksipien");

  const peran = new Map<number, PeranKadar | null>(eks.map((b) => [b.kunci, kadarLazim(b.bahan)?.peran ?? null]));
  const adaPenghancur = eks.some((b) => peran.get(b.kunci) === "penghancur");
  const pengisiLain = eks.filter((b) => peran.get(b.kunci) === "pengisi" && b.bahan !== KODE_AMILUM);
  const amilumPenghancur = !adaPenghancur && pengisiLain.length > 0;
  for (const b of eks) if (b.bahan === KODE_AMILUM && amilumPenghancur) peran.set(b.kunci, "penghancur");

  const nilai = (b: BarisKadar) => (persen.has(b.kunci) ? persen.get(b.kunci)! : b.persen);

  if (isiSaran) {
    const diisi: string[] = [];
    const manual: string[] = [];
    for (const b of eks) {
      const p = peran.get(b.kunci);
      if (p === "pengisi" || b.persen != null) continue;
      const k = kadarLazim(b.bahan);
      const saran = b.bahan === KODE_AMILUM ? k?.sebagai_penghancur?.saran : k?.saran;
      if (saran == null) {
        manual.push(pendek(b.nama));
        continue;
      }
      persen.set(b.kunci, saran);
      diisi.push(`${pendek(b.nama)} ${angkaId(saran)} %`);
    }
    if (diisi.length) pesan.push(`Diisi kadar lazim: ${diisi.join(", ")}.`);
    if (amilumPenghancur && eks.some((b) => b.bahan === KODE_AMILUM)) pesan.push("Amilum jagung dianggap penghancur karena formula belum punya penghancur lain.");
    if (manual.length) pesan.push(`Belum ada kadar lazim untuk ${manual.join(", ")}. Isi sendiri.`);
  }

  const pengisi = eks.filter((b) => peran.get(b.kunci) === "pengisi");
  if (pengisi.length === 0) {
    pesan.push("Formula belum punya pengisi, jadi sisa hingga 100 % tidak bisa dibagikan otomatis.");
    return { persen, pesan };
  }
  const zatKosong = terisi.filter((b) => b.jenis === "zat_aktif" && b.persen == null);
  if (zatKosong.length) {
    pesan.push(`Isi dulu jumlah ${zatKosong.map((b) => pendek(b.nama)).join(", ")} agar sisa untuk pengisi bisa dihitung.`);
    return { persen, pesan };
  }
  const lainKosong = terisi.filter((b) => !pengisi.includes(b) && nilai(b) == null);
  const sisa = bulat(100 - terisi.filter((b) => !pengisi.includes(b)).reduce((s, b) => s + (nilai(b) ?? 0), 0));
  if (sisa <= 0) {
    pesan.push(`Bahan selain pengisi sudah ${angkaId(100 - sisa)} %, jadi tidak ada sisa untuk pengisi. Kurangi kadar bahan lain dulu.`);
    return { persen, pesan };
  }
  const semuaTerisi = pengisi.every((b) => (b.persen ?? 0) > 0);
  const bobot = pengisi.map((b) => (semuaTerisi ? b.persen! : (kadarLazim(b.bahan)?.rasio ?? 1)));
  const totalBobot = bobot.reduce((s, x) => s + x, 0);
  let terbagi = 0;
  pengisi.forEach((b, i) => {
    const p = i === pengisi.length - 1 ? bulat(sisa - terbagi) : bulat((sisa * bobot[i]) / totalBobot);
    terbagi += p;
    persen.set(b.kunci, p);
  });
  const teksPengisi = pengisi.map((b) => `${pendek(b.nama)} ${angkaId(persen.get(b.kunci)!)} %`).join(", ");
  const dasar = pengisi.length > 1 ? (semuaTerisi ? " (perbandingan isian sebelumnya tetap)" : ` (rasio ${bobot.map(angkaId).join(" : ")})`) : "";
  pesan.push(`Pengisi mengambil sisa ${angkaId(sisa)} %: ${teksPengisi}${dasar}.`);
  if (lainKosong.length) pesan.push(`${lainKosong.map((b) => pendek(b.nama)).join(", ")} masih kosong dan dihitung 0 %.`);
  return { persen, pesan };
}

export type CekKadar = {
  /** Rentang lazim yang berlaku, mis. "0,25–5 %", atau keterangan pengganti. */
  teks: string;
  /** "rendah"/"tinggi" bila kadar di luar rentang; "ok" bila di dalam; null bila tidak bisa dinilai. */
  status: "ok" | "rendah" | "tinggi" | null;
  /** Kalimat penjelas untuk tooltip/keterangan. */
  ket: string;
};

type ItemCek = { jenis: string | null; kode: string | null; persen: number | null };

/**
 * Kadar lazim tiap bahan dalam satu formula dan apakah kadarnya di luar rentang.
 * Amilum jagung dinilai sebagai penghancur bila formula tidak punya penghancur lain dan masih ada pengisi lain
 * (aturan yang sama dengan isiKadar dan rencana produksi).
 */
export function cekKadarFormula(item: ItemCek[]): CekKadar[] {
  const eks = item.filter((i) => i.jenis !== "zat_aktif");
  const adaPenghancur = eks.some((i) => kadarLazim(i.kode)?.peran === "penghancur");
  const pengisiLain = eks.some((i) => kadarLazim(i.kode)?.peran === "pengisi" && i.kode !== KODE_AMILUM);
  const amilumPenghancur = !adaPenghancur && pengisiLain;
  return item.map((i) => {
    if (i.jenis === "zat_aktif") return { teks: "–", status: null, ket: "Kadar zat aktif mengikuti dosis, bukan rentang lazim eksipien." };
    const k = kadarLazim(i.kode);
    if (!k) return { teks: "–", status: null, ket: i.kode ? "Kadar lazim bahan ini belum ada di data." : "Bahan tidak ada di basis data." };
    const r = i.kode === KODE_AMILUM && amilumPenghancur ? k.sebagai_penghancur : k.min != null && k.maks != null ? { min: k.min, maks: k.maks } : undefined;
    if (!r) return { teks: "sisa", status: null, ket: "Pengisi: mengambil sisa hingga 100 %, tidak ada rentang baku." };
    const teks = `${angkaId(r.min)}–${angkaId(r.maks)} %`;
    const sebagai = i.kode === KODE_AMILUM && amilumPenghancur ? " sebagai penghancur" : "";
    if (i.persen == null) return { teks, status: null, ket: `Kadar lazim${sebagai} ${teks}. Kadar belum diisi.` };
    if (i.persen < r.min) return { teks, status: "rendah", ket: `Di bawah kadar lazim${sebagai} (${teks}). Periksa lagi bila tidak disengaja.` };
    if (i.persen > r.maks) return { teks, status: "tinggi", ket: `Di atas kadar lazim${sebagai} (${teks}). Periksa lagi bila tidak disengaja.` };
    return { teks, status: "ok", ket: `Dalam kadar lazim${sebagai} (${teks}).` };
  });
}

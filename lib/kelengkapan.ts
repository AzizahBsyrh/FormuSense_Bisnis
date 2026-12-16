/**
 * Cek kelengkapan fungsi eksipien tablet (pengisi, pengikat, penghancur, lubricant, glidan),
 * digabung dengan tanda kadar di luar rentang lazim. Hanya saran: tidak memblokir skrining.
 * Acuan fungsi: Modul FTSO Buku 1 Subbab 3.2; kadar lazim: lib/kadar-lazim.ts (draf).
 */
import { cekKadarFormula, kadarLazim } from "@/lib/kadar-lazim";
import { labelKategori } from "@/lib/tipe";

export type Fungsi = "pengisi" | "pengikat" | "penghancur" | "lubricant" | "glidan";

export type ItemCekFungsi = { jenis: string | null; kode: string | null; nama: string; kategori: string | null | undefined; persen: number | null };

export type BarisFungsi = {
  fungsi: Fungsi;
  label: string;
  /** "ada": terpenuhi; "kurang": sebaiknya ditambah; "opsional": boleh tidak ada. */
  status: "ada" | "kurang" | "opsional";
  bahan: string[];
  pesan: string;
  /** Kode eksipien yang lazim untuk ditambahkan. */
  saran: string[];
};

export type TemuanKadar = { nama: string; pesan: string };

export type HasilKelengkapan = {
  fungsi: BarisFungsi[];
  kadar: TemuanKadar[];
  /** Jumlah hal yang perlu diperhatikan (fungsi kurang + kadar di luar lazim). */
  jumlahPerhatian: number;
  ringkasan: string;
};

const LABEL: Record<Fungsi, string> = {
  pengisi: "Pengisi",
  pengikat: "Pengikat",
  penghancur: "Penghancur",
  lubricant: "Lubricant",
  glidan: "Glidan",
};

export const SARAN_FUNGSI: Record<Fungsi, string[]> = {
  pengisi: ["laktosa_monohidrat", "mcc"],
  pengikat: ["povidon", "hpmc"],
  penghancur: ["natrium_amilum_glikolat", "kroskarmelosa_na"],
  lubricant: ["magnesium_stearat", "natrium_stearil_fumarat"],
  glidan: ["silikon_dioksida_koloidal", "talk"],
};

/** Pengisi yang juga berfungsi sebagai pengikat kering pada kempa langsung. */
const PENGIKAT_KERING = new Set(["mcc", "pati_pregelatinasi"]);
const KODE_AMILUM = "amilum_jagung";

function fungsiDari(i: ItemCekFungsi): Fungsi | null {
  const k = labelKategori(i.kategori, i.kode).toLowerCase();
  if (k in LABEL) return k as Fungsi;
  const p = kadarLazim(i.kode)?.peran;
  return p && p in LABEL ? (p as Fungsi) : null;
}

const pendek = (nama: string) => nama.split(" (")[0];

export function cekKelengkapan(item: ItemCekFungsi[]): HasilKelengkapan {
  const eks = item.filter((i) => i.jenis !== "zat_aktif" && i.nama.trim());
  const grup: Record<Fungsi, ItemCekFungsi[]> = { pengisi: [], pengikat: [], penghancur: [], lubricant: [], glidan: [] };
  for (const i of eks) {
    const f = fungsiDari(i);
    if (f) grup[f].push(i);
  }
  // Amilum jagung dianggap penghancur bila belum ada penghancur lain dan masih ada pengisi lain (sama dengan rencana produksi).
  const amilum = grup.pengisi.filter((i) => i.kode === KODE_AMILUM);
  let amilumPenghancur = false;
  if (!grup.penghancur.length && amilum.length && grup.pengisi.length > amilum.length) {
    grup.pengisi = grup.pengisi.filter((i) => i.kode !== KODE_AMILUM);
    grup.penghancur.push(...amilum);
    amilumPenghancur = true;
  }
  const nama = (f: Fungsi) => grup[f].map((i) => pendek(i.nama));
  const pengikatKering = grup.pengisi.filter((i) => i.kode && PENGIKAT_KERING.has(i.kode)).map((i) => pendek(i.nama));
  const zatPersen = item.filter((i) => i.jenis === "zat_aktif").reduce((s, i) => s + (i.persen ?? 0), 0);

  const baris: BarisFungsi[] = [];
  const tambah = (fungsi: Fungsi, status: BarisFungsi["status"], pesan: string) =>
    baris.push({ fungsi, label: LABEL[fungsi], status, bahan: nama(fungsi), pesan, saran: status === "ada" ? [] : SARAN_FUNGSI[fungsi] });

  if (grup.pengisi.length) tambah("pengisi", "ada", `Ada: ${nama("pengisi").join(", ")}.`);
  else if (zatPersen >= 80) tambah("pengisi", "opsional", "Belum ada pengisi, tetapi zat aktif sudah mengisi sebagian besar bobot tablet.");
  else tambah("pengisi", "kurang", "Formula belum punya pengisi. Pengisi dibutuhkan agar bobot tablet cukup untuk dicetak.");

  if (grup.pengikat.length) tambah("pengikat", "ada", `Ada: ${nama("pengikat").join(", ")}.`);
  else if (pengikatKering.length)
    tambah("pengikat", "ada", `Belum ada pengikat tersendiri, tetapi ${pengikatKering.join(", ")} juga berfungsi sebagai pengikat kering (cukup untuk kempa langsung). Granulasi basah tetap membutuhkan larutan pengikat.`);
  else tambah("pengikat", "kurang", "Formula belum punya pengikat. Granulasi basah membutuhkan larutan pengikat; untuk kempa langsung, pakai pengisi yang juga pengikat kering seperti MCC.");

  if (grup.penghancur.length)
    tambah("penghancur", "ada", amilumPenghancur ? `Amilum jagung dianggap penghancur karena belum ada penghancur lain.` : `Ada: ${nama("penghancur").join(", ")}.`);
  else tambah("penghancur", "kurang", "Formula belum punya penghancur. Tablet berisiko lama hancur.");

  if (grup.lubricant.length) tambah("lubricant", "ada", `Ada: ${nama("lubricant").join(", ")}.`);
  else tambah("lubricant", "kurang", "Formula belum punya lubricant. Tablet bisa melekat pada punch dan cetakan.");

  if (grup.glidan.length) tambah("glidan", "ada", `Ada: ${nama("glidan").join(", ")}.`);
  else tambah("glidan", "opsional", "Belum ada glidan. Opsional, tambahkan bila sifat alir campuran kurang baik.");

  const cek = cekKadarFormula(item);
  const kadar: TemuanKadar[] = [];
  item.forEach((i, idx) => {
    const c = cek[idx];
    if (c.status === "rendah" || c.status === "tinggi")
      kadar.push({ nama: pendek(i.nama), pesan: `${pendek(i.nama)} ${(i.persen ?? 0).toLocaleString("id-ID")} % ${c.status === "rendah" ? "di bawah" : "di atas"} kadar lazim (${c.teks}).` });
  });

  const kurang = baris.filter((b) => b.status === "kurang");
  const jumlahPerhatian = kurang.length + kadar.length;
  const bagian: string[] = [];
  if (kurang.length) bagian.push(`belum ada ${kurang.map((b) => b.label.toLowerCase()).join(", ")}`);
  if (kadar.length) bagian.push(`${kadar.length} kadar di luar lazim`);
  const ringkasan = jumlahPerhatian ? `Kelengkapan eksipien: ${bagian.join("; ")}.` : "Fungsi eksipien lengkap dan semua kadar dalam rentang lazim.";
  return { fungsi: baris, kadar, jumlahPerhatian, ringkasan };
}

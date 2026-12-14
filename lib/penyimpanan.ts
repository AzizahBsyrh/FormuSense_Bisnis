/**
 * Penyimpanan formula dan hasil skrining.
 * - Mode Supabase: tabel formula, formula_item, hasil_skrining, hasil_lengkap (dilindungi RLS).
 * - Mode lokal: localStorage di browser ini saja (untuk pengembangan dan demo tanpa internet).
 */
import { supabase, supabaseAktif } from "./supabase";
import type { FormulaMasuk, HasilSkrining, Rekaman } from "./tipe";

const KUNCI = "formusense:riwayat";

function bacaLokal(): Rekaman[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KUNCI) ?? "[]");
  } catch {
    return [];
  }
}

function tulisLokal(data: Rekaman[]) {
  localStorage.setItem(KUNCI, JSON.stringify(data));
}

function versiBerikut(daftar: { nama: string; versi: number }[], nama: string) {
  const sama = daftar.filter((r) => r.nama.trim().toLowerCase() === nama.trim().toLowerCase());
  return sama.length ? Math.max(...sama.map((r) => r.versi)) + 1 : 1;
}

export async function simpan(formula: FormulaMasuk, hasil: HasilSkrining): Promise<string> {
  if (!supabaseAktif) {
    const daftar = bacaLokal();
    const id = crypto.randomUUID();
    daftar.unshift({
      id,
      nama: formula.nama,
      bentuk_sediaan: formula.bentuk_sediaan,
      versi: versiBerikut(daftar, formula.nama),
      dibuat_pada: new Date().toISOString(),
      jumlah: hasil.jumlah,
      formula,
      hasil,
    });
    tulisLokal(daftar);
    return id;
  }

  const sb = supabase();
  const { data: lama } = await sb.from("formula").select("nama, versi").ilike("nama", formula.nama.trim());
  const versi = versiBerikut(lama ?? [], formula.nama);
  const { data: f, error } = await sb
    .from("formula")
    .insert({ nama: formula.nama.trim(), bentuk_sediaan: formula.bentuk_sediaan, versi })
    .select("id")
    .single();
  if (error || !f) throw new Error(error?.message ?? "Gagal menyimpan formula");

  const { data: bahan } = await sb
    .from("bahan")
    .select("id, kode")
    .in("kode", formula.item.map((i) => i.bahan).filter(Boolean) as string[]);
  const idBahan = new Map((bahan ?? []).map((b) => [b.kode, b.id]));

  const langkah = await Promise.all([
    sb.from("formula_item").insert(
      formula.item.map((i, urutan) => ({
        formula_id: f.id,
        bahan_id: i.bahan ? idBahan.get(i.bahan) ?? null : null,
        nama: i.nama,
        persen: i.persen,
        urutan,
      })),
    ),
    sb.from("hasil_skrining").insert(
      hasil.pasangan.map((p) => ({
        formula_id: f.id,
        bahan_a: p.a,
        bahan_b: p.b,
        status: p.status,
        asal: p.asal,
        alasan: p.alasan.join(" "),
        versi_data: hasil.versi_data,
      })),
    ),
    sb.from("hasil_lengkap").insert({ formula_id: f.id, data: { formula, hasil } }),
    sb.from("log_akses").insert({ formula_id: f.id, aksi: "buat" }),
  ]);
  const gagal = langkah.find((l) => l.error);
  if (gagal?.error) throw new Error(gagal.error.message);
  return f.id;
}

export async function daftarRiwayat(): Promise<Rekaman[]> {
  if (!supabaseAktif) return bacaLokal();
  const { data, error } = await supabase()
    .from("formula")
    .select("id, nama, bentuk_sediaan, versi, dibuat_pada, hasil_lengkap(data)")
    .order("dibuat_pada", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => {
    const lengkap = (Array.isArray(r.hasil_lengkap) ? r.hasil_lengkap[0] : r.hasil_lengkap) as
      | { data: { formula: FormulaMasuk; hasil: HasilSkrining } }
      | undefined;
    return {
      id: r.id,
      nama: r.nama,
      bentuk_sediaan: r.bentuk_sediaan,
      versi: r.versi,
      dibuat_pada: r.dibuat_pada,
      jumlah: lengkap?.data.hasil.jumlah ?? { merah: 0, kuning: 0, hijau: 0, abu: 0 },
      formula: lengkap?.data.formula ?? { nama: r.nama, bentuk_sediaan: r.bentuk_sediaan, item: [] },
    };
  });
}

export async function ambil(id: string): Promise<Rekaman | null> {
  if (!supabaseAktif) return bacaLokal().find((r) => r.id === id) ?? null;
  const sb = supabase();
  const { data, error } = await sb
    .from("formula")
    .select("id, nama, bentuk_sediaan, versi, dibuat_pada, hasil_lengkap(data)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const lengkap = (Array.isArray(data.hasil_lengkap) ? data.hasil_lengkap[0] : data.hasil_lengkap) as {
    data: { formula: FormulaMasuk; hasil: HasilSkrining };
  };
  void sb.from("log_akses").insert({ formula_id: id, aksi: "buka" });
  return {
    id: data.id,
    nama: data.nama,
    bentuk_sediaan: data.bentuk_sediaan,
    versi: data.versi,
    dibuat_pada: data.dibuat_pada,
    jumlah: lengkap.data.hasil.jumlah,
    formula: lengkap.data.formula,
    hasil: lengkap.data.hasil,
  };
}

export async function hapus(id: string) {
  if (!supabaseAktif) {
    tulisLokal(bacaLokal().filter((r) => r.id !== id));
    return;
  }
  const sb = supabase();
  await sb.from("log_akses").insert({ formula_id: id, aksi: "hapus" });
  const { error } = await sb.from("formula").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function catatUnduh(id: string) {
  if (supabaseAktif) await supabase().from("log_akses").insert({ formula_id: id, aksi: "unduh_pdf" });
}

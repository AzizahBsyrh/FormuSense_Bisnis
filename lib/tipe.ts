export type Status = "merah" | "kuning" | "hijau" | "abu";

export type BahanRingkas = {
  kode: string;
  nama: string;
  jenis: "zat_aktif" | "eksipien";
  kategori: string;
  sinonim: string[];
  ada_struktur: boolean;
};

export type ItemFormula = {
  bahan: string | null; // kode bahan, null bila tidak dikenal
  nama: string;
  persen: number | null;
};

export type FormulaMasuk = {
  nama: string;
  bentuk_sediaan: string;
  /** Bobot total satu satuan sediaan (mis. 1 tablet) dalam mg. Opsional. */
  bobot_satuan_mg?: number | null;
  /** Jumlah satuan sediaan per batch (mis. 10.000 tablet). Opsional. */
  jumlah_batch?: number | null;
  item: ItemFormula[];
};

export type SumberBukti = {
  kode?: string;
  jenis?: string;
  rujukan?: string;
  tahun?: number;
  doi?: string | null;
  tingkat_bukti: string;
  hasil: string;
  mekanisme?: string | null;
  kondisi_uji?: string | null;
  status_tinjauan?: string;
};

export type Pasangan = {
  a: string;
  b: string;
  kode_a: string | null;
  kode_b: string | null;
  status: Status;
  label: string;
  arti: string;
  asal: string;
  asal_label: string;
  alasan: string[];
  sumber: SumberBukti[];
  tingkat_bukti: string | null;
  tingkat_bukti_label: string;
  belum_diketahui: string;
  alternatif: string[];
  uji: string[];
  draf: boolean;
};

export type ItemHasil = {
  kode: string | null;
  nama: string;
  persen: number | null;
  jenis: string | null;
  kategori: string | null;
  dikenali: boolean;
  gugus: string[];
};

export type HasilSkrining = {
  nama: string;
  bentuk_sediaan: string;
  bobot_satuan_mg?: number | null;
  jumlah_batch?: number | null;
  versi_data: string;
  mode_draf: boolean;
  jumlah: Record<Status, number>;
  ringkasan: string;
  disclaimer: string;
  validasi: { tingkat: "ok" | "peringatan" | "galat"; pesan: string }[];
  item: ItemHasil[];
  pasangan: Pasangan[];
  prioritas_uji: string[];
};

export type Rekaman = {
  id: string;
  nama: string;
  bentuk_sediaan: string;
  versi: number;
  dibuat_pada: string;
  jumlah: Record<Status, number>;
  formula: FormulaMasuk;
  hasil?: HasilSkrining;
};

export const BENTUK_SEDIAAN = [
  { nilai: "tablet", label: "Tablet nonsteril" },
  { nilai: "kapsul", label: "Kapsul" },
  { nilai: "semipadat", label: "Semipadat (krim, salep)" },
  { nilai: "cair", label: "Cair oral" },
];

export function labelSediaan(nilai: string) {
  return BENTUK_SEDIAAN.find((b) => b.nilai === nilai)?.label ?? nilai;
}

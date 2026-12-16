export type Status = "merah" | "kuning" | "hijau" | "abu";

export type BahanRingkas = {
  kode: string;
  nama: string;
  jenis: "zat_aktif" | "eksipien";
  kategori: string;
  sinonim: string[];
  ada_struktur: boolean;
  /** Penanda titik kritis halal (hanya eksipien). Bukan sertifikasi halal. */
  halal_status?: StatusHalal | null;
};

export type StatusHalal = "titik_kritis" | "perlu_cek" | "risiko_rendah" | "belum_dinilai";

export type AlternatifHalal = { kode: string; nama: string; status: StatusHalal; label: string };

export type ItemHalal = {
  kode: string | null;
  nama: string;
  kategori: string | null;
  status: StatusHalal;
  label: string;
  arti: string;
  catatan: string | null;
  saran: string;
  draf: boolean;
  alternatif: AlternatifHalal[];
};

export type PenandaHalal = {
  jumlah: Record<StatusHalal, number>;
  ringkasan: string;
  item: ItemHalal[];
  draf: boolean;
  catatan: string;
  catatan_draf: string;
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
  /** Sifat zat aktif untuk saran metode pembuatan tablet. Opsional. */
  proses?: SifatProses | null;
};

export type Pilihan3 = "ya" | "tidak" | "tidak_tahu";
export type SifatProses = {
  tahan_panas: Pilihan3;
  tahan_lembap: Pilihan3;
  sifat_alir: "baik" | "cukup" | "buruk" | "tidak_tahu";
};

export type MetodeProduksi = "kempa_langsung" | "granulasi_basah" | "granulasi_kering";

export type BahanLangkah = {
  nama: string;
  peran: string;
  persen: number | null;
  mg_satuan: number | null;
  g_batch: number | null;
  catatan: string | null;
};

/** `rincian` menyebut bahan, jumlah, wadah, dan alat secara langsung. */
/** Sub-poin langkah. Tanpa judul = sub-langkah (a, b, c); dengan judul = satu uji (alat, sampel, syarat). */
export type PoinLangkah = {
  judul: string | null;
  teks: string;
  alat: string | null;
  sampel: string | null;
  syarat: string | null;
  daftar?: string[] | null;
};
/** `poin` tidak ada pada hasil lama; bila ada, tampilkan poin sebagai pengganti paragraf `rincian`. */
export type LangkahProduksi = { judul: string; rincian: string; poin?: PoinLangkah[]; bahan: BahanLangkah[]; sumber: string };
export type AlatProduksi = { nama: string; fungsi: string; tahap: string };

export type RencanaProduksi =
  | { tersedia: false; pesan: string }
  | {
      tersedia: true;
      sifat: SifatProses;
      saran: { metode: MetodeProduksi; label: string; alasan: string[] };
      rencana: Record<MetodeProduksi, { label: string; langkah: LangkahProduksi[]; alat: AlatProduksi[]; peringatan: string[] }>;
      ada_jumlah: boolean;
      ada_batch: boolean;
      catatan: string;
      sumber: string[];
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
  halal_status?: StatusHalal;
  halal_label?: string;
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
  /** Tidak ada pada hasil lama (sebelum fitur halal). */
  halal?: PenandaHalal;
  /** Tidak ada pada hasil lama (sebelum fitur rencana produksi). */
  produksi?: RencanaProduksi;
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

/** Nama fungsi eksipien untuk ditampilkan. Nilai lama "Pelicin" (sebelum migrasi 0005) ditampilkan sebagai "Lubricant", talk sebagai "Glidan". */
export function labelKategori(kategori: string | null | undefined, kode?: string | null): string {
  if (!kategori) return "";
  if (kategori.toLowerCase() !== "pelicin") return kategori;
  return kode === "talk" ? "Glidan" : "Lubricant";
}

import type { SifatProses } from "@/lib/tipe";

/** Formula untuk skenario demo (lihat dokumen rekomendasi stack, bagian Skenario demo). */
export const CONTOH_DEMO: {
  nama: string;
  bentuk_sediaan: string;
  bobot_satuan_mg: number;
  jumlah_batch: number;
  /** Sifat zat aktif untuk rencana produksi (opsional). */
  proses?: SifatProses;
  item: { bahan: string | null; nama: string; persen: number; jenis: "zat_aktif" | "eksipien" }[];
}[] = [
  {
    nama: "Tablet amlodipin 5 mg",
    bentuk_sediaan: "tablet",
    bobot_satuan_mg: 140, // 5 % = 7 mg amlodipin besilat, setara ±5 mg amlodipin
    jumlah_batch: 10000,
    item: [
      { bahan: "amlodipin_besilat", nama: "Amlodipin besilat", persen: 5, jenis: "zat_aktif" },
      { bahan: "laktosa_monohidrat", nama: "Laktosa monohidrat", persen: 60, jenis: "eksipien" },
      { bahan: "mcc", nama: "Selulosa mikrokristalin (MCC)", persen: 30, jenis: "eksipien" },
      { bahan: "natrium_amilum_glikolat", nama: "Natrium amilum glikolat", persen: 4, jenis: "eksipien" },
      { bahan: "magnesium_stearat", nama: "Magnesium stearat", persen: 1, jenis: "eksipien" },
    ],
  },
  {
    nama: "Tablet asetosal 80 mg",
    bentuk_sediaan: "tablet",
    bobot_satuan_mg: 200, // 40 % = 80 mg asetosal
    jumlah_batch: 10000,
    // Asetosal terhidrolisis di udara lembap (Farmakope Indonesia), jadi tidak tahan lembap.
    proses: { tahan_panas: "tidak_tahu", tahan_lembap: "tidak", sifat_alir: "tidak_tahu" },
    item: [
      { bahan: "asetosal", nama: "Asetosal (asam asetilsalisilat)", persen: 40, jenis: "zat_aktif" },
      { bahan: "laktosa_monohidrat", nama: "Laktosa monohidrat", persen: 32, jenis: "eksipien" },
      { bahan: "povidon", nama: "Povidon (PVP K30)", persen: 3, jenis: "eksipien" },
      { bahan: "amilum_jagung", nama: "Amilum jagung", persen: 18.9, jenis: "eksipien" },
      { bahan: "talk", nama: "Talk", persen: 5, jenis: "eksipien" },
      { bahan: "magnesium_stearat", nama: "Magnesium stearat", persen: 1, jenis: "eksipien" },
      { bahan: null, nama: "Pewarna X", persen: 0.1, jenis: "eksipien" },
    ],
  },
];

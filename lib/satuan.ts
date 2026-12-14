/** Satuan bobot per bentuk sediaan dan perhitungan bobot bahan per satuan dan per batch. */

export type InfoSatuan = {
  satuan: string; // nama satu satuan sediaan, mis. "tablet"
  unitInput: "mg" | "g"; // satuan isian bobot satu satuan sediaan
  labelBobot: string;
};

const SATUAN: Record<string, InfoSatuan> = {
  tablet: { satuan: "tablet", unitInput: "mg", labelBobot: "Bobot 1 tablet" },
  kapsul: { satuan: "kapsul", unitInput: "mg", labelBobot: "Bobot isi 1 kapsul" },
  semipadat: { satuan: "kemasan", unitInput: "g", labelBobot: "Bobot 1 kemasan (tube/pot)" },
  cair: { satuan: "botol", unitInput: "g", labelBobot: "Bobot isi 1 botol" },
};

export function infoSatuan(bentuk: string): InfoSatuan {
  return SATUAN[bentuk] ?? SATUAN.tablet;
}

const angkaId = (n: number, maks = 2) => n.toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: maks });

/** Format bobot dalam mg dengan satuan yang paling mudah dibaca (mg, g, atau kg). */
export function fmtBobot(mg: number): string {
  const abs = Math.abs(mg);
  if (abs >= 1_000_000) return `${angkaId(mg / 1_000_000, 3)} kg`;
  if (abs >= 1_000) return `${angkaId(mg / 1_000, 2)} g`;
  return `${angkaId(mg, abs < 1 ? 3 : 2)} mg`;
}

export function fmtJumlah(n: number) {
  return angkaId(n, 0);
}

/** Bobot bahan (mg) dalam satu satuan sediaan, atau null bila data belum lengkap. */
export function bobotPerSatuan(persen: number | null | undefined, bobotSatuanMg: number | null | undefined) {
  if (persen == null || !bobotSatuanMg) return null;
  return (persen / 100) * bobotSatuanMg;
}

/** Bobot bahan (mg) untuk satu batch, atau null bila data belum lengkap. */
export function bobotPerBatch(persen: number | null | undefined, bobotSatuanMg: number | null | undefined, jumlahBatch: number | null | undefined) {
  const s = bobotPerSatuan(persen, bobotSatuanMg);
  return s == null || !jumlahBatch ? null : s * jumlahBatch;
}

/** Ringkasan ukuran sediaan, mis. "200 mg per tablet · 10.000 tablet per batch", atau null bila kosong. */
export function teksUkuran(bentuk: string, bobotSatuanMg?: number | null, jumlahBatch?: number | null): string | null {
  const { satuan } = infoSatuan(bentuk);
  const bagian: string[] = [];
  if (bobotSatuanMg) bagian.push(`${fmtBobot(bobotSatuanMg)} per ${satuan}`);
  if (jumlahBatch) bagian.push(`${fmtJumlah(jumlahBatch)} ${satuan} per batch${bobotSatuanMg ? ` (${fmtBobot(bobotSatuanMg * jumlahBatch)})` : ""}`);
  return bagian.length ? bagian.join(" · ") : null;
}

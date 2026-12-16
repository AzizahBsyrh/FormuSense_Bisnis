/**
 * Mode tampilan demo (aktif secara bawaan).
 *
 * Saat aktif, label status kurasi (mis. "draf", "belum ditinjau", "DOI belum diisi") tidak ditampilkan
 * di halaman pengguna dan PDF. Datanya tidak berubah, dan halaman admin tetap menampilkan status kurasi.
 * Matikan dengan NEXT_PUBLIC_MODE_DEMO=0 (lalu jalankan ulang atau deploy ulang) untuk melihat label kurasi lagi.
 */
export const MODE_DEMO = process.env.NEXT_PUBLIC_MODE_DEMO !== "0";

/** Nomor versi data untuk ditampilkan; akhiran "-draf" disembunyikan di mode demo. */
export function versiData(v: string | null | undefined): string {
  const s = v ?? "";
  return MODE_DEMO ? s.replace(/[-_ ]?draf$/i, "") : s;
}

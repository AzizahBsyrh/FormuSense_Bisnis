import { MODE_DEMO } from "@/lib/demo";

export const metadata = { title: "Kebijakan privasi" };

export default function Privasi() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-7">
      <article className="flex flex-col gap-4 rounded-2xl border bg-card p-8 leading-relaxed">
        <h1 className="text-2xl font-bold">Kebijakan privasi</h1>
        {!MODE_DEMO && <p className="text-sm text-muted-foreground">Draf untuk prototipe. Perlu ditinjau tim sebelum peluncuran.</p>}
        <h2 className="text-lg font-semibold">Data yang kami simpan</h2>
        <p>Nama, email, formula yang Anda masukkan beserta konsentrasinya, hasil skrining, dan catatan kapan formula dibuka atau diunduh.</p>
        <h2 className="text-lg font-semibold">Siapa yang dapat melihat formula Anda</h2>
        <p>
          Formula hanya dapat dibaca oleh Anda, atau oleh anggota organisasi yang sama bila akun Anda tergabung dalam organisasi.
          Pembatasan ini diterapkan di database (Row Level Security), bukan hanya di tampilan.
        </p>
        <h2 className="text-lg font-semibold">Pemakaian untuk melatih model</h2>
        <p>Formula Anda tidak dipakai untuk melatih model tanpa izin. Izin ini nonaktif secara bawaan dan dapat diubah kapan saja di halaman Akun.</p>
        <h2 className="text-lg font-semibold">Keamanan</h2>
        <p>Koneksi selalu melalui HTTPS dan data tersimpan terenkripsi oleh penyedia database.</p>
        <h2 className="text-lg font-semibold">Hak Anda</h2>
        <p>
          Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, Anda dapat meminta salinan data, memperbaikinya, atau
          menghapus akun beserta seluruh formula melalui halaman Akun.
        </p>
      </article>
    </main>
  );
}

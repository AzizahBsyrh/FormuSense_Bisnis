# FormuSense

Platform skrining kompatibilitas zat aktif–eksipien berbasis bukti untuk formulasi sediaan farmasi (prototipe tablet nonsteril).

- **Frontend**: Next.js 16 (App Router, TypeScript), Tailwind CSS 4, komponen shadcn/ui, gaya “Klinis Terang”.
- **Backend**: FastAPI + RDKit di `api/`, dijalankan sebagai fungsi Python di proyek Vercel yang sama.
- **Database dan login**: Supabase (Postgres, Auth, Row Level Security).
- **Laporan PDF**: `@react-pdf/renderer`, dibuat di browser.

Tanpa Supabase, aplikasi tetap bisa dijalankan di **mode lokal**: basis bukti dibaca dari `api/data/seed.json` dan riwayat disimpan di browser. Mode ini cocok untuk mengembangkan tampilan dan latihan demo.

## Menjalankan di laptop

Butuh Node.js 22, Python 3.12, dan Git.

```bash
npm install
python -m venv .venv
# Windows: .venv\Scripts\activate   macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
npm run dev
```

Buka http://localhost:3000. Perintah `npm run dev` menjalankan Next.js (port 3000) dan FastAPI (port 8000) bersamaan; permintaan ke `/api/py/*` diteruskan ke FastAPI. Dokumentasi API ada di http://localhost:8000/api/py/docs.

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm run test:py` | Tes mesin skrining, aturan status, dan frasa terlarang (pytest) |
| `npm run lint` | Pemeriksaan kode frontend |
| `npm run build` | Build produksi Next.js |
| `npm run seed` | Membuat ulang `api/data/seed.json` dan `supabase/seed.sql` dari `scripts/data_bahan.py` |

## Menyiapkan Supabase

1. Buat proyek baru di supabase.com (region Singapura paling dekat).
2. Buka **SQL Editor**, jalankan berurutan semua file di `supabase/migrations/` (0001 sampai 0004), lalu isi `supabase/seed.sql`.
3. Di **Authentication → URL Configuration**, isi *Site URL* dengan alamat Vercel (atau `http://localhost:3000` saat pengembangan).
4. Salin `.env.example` menjadi `.env.local`, lalu isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_URL`, dan `SUPABASE_ANON_KEY` dari **Project Settings → API**.
5. Daftar akun lewat aplikasi, lalu jadikan admin lewat SQL Editor:
   ```sql
   update profil set peran = 'admin' where email = 'email-anda@contoh.com';
   ```
   Peran lain: `kurator` (mengisi data), `peninjau` (menyetujui data), `pengguna` (bawaan).

Aplikasi tidak memakai *service role key*. FastAPI membaca basis bukti dengan token pengguna, jadi RLS selalu berlaku.

## Deploy ke Vercel

1. Import repo GitHub di vercel.com. Framework terdeteksi sebagai Next.js; file `api/index.py` otomatis menjadi fungsi Python (dependensi dari `requirements.txt`).
2. Isi Environment Variables yang sama seperti `.env.local`.
3. Setelah deploy, buka `https://<alamat>/api/py/kesehatan`. Jawaban `{"status":"ok","mode":"supabase",...}` berarti backend dan Supabase tersambung.
4. Sebelum presentasi, buka aplikasi dan jalankan satu skrining agar fungsi Python “hangat”, dan pastikan proyek Supabase tidak sedang dijeda.

## Struktur folder

```
app/           halaman Next.js (beranda, masuk/daftar, formula baru, hasil, riwayat, admin, akun, privasi)
components/    komponen UI (shadcn/ui di components/ui), PDF laporan, sesi login
lib/           klien Supabase, panggilan API, penyimpanan riwayat, tipe data
api/           FastAPI: index.py (rute), formusense/ (mesin skrining, gugus reaktif, teks), data/seed.json
supabase/      migrasi SQL (tabel + RLS) dan seed.sql
scripts/       data_bahan.py (draf daftar bahan & interaksi) dan buat_seed.py
tests/         pytest
proxy.ts       memperbarui sesi Supabase dan mengarahkan pengunjung yang belum masuk
```

## Aturan status

Setiap pasangan bahan dinilai berurutan; aturan pertama yang cocok yang dipakai. Hanya entri basis bukti berstatus “ditinjau” atau “tervalidasi” yang dihitung (mode draf juga menghitung entri “belum ditinjau” dan menandainya).

| Urutan | Kondisi | Status |
| --- | --- | --- |
| 1 | Bahan atau bentuk sediaan di luar cakupan | Abu-abu |
| 2 | Sumber bukti saling bertentangan | Kuning (semua sumber ditampilkan) |
| 3 | Uji eksperimen langsung atau Handbook menyatakan inkompatibel | Merah |
| 4 | Bukti dari studi pendukung atau sumber sekunder | Kuning, “bukti terbatas” |
| 5 | Tidak ada bukti, tetapi RDKit menemukan gugus reaktif yang cocok dengan sifat reaktif eksipien | Kuning, “bukti terbatas, hasil deteksi gugus reaktif” |
| 6 | Tidak ada temuan | Hijau, “bukan berarti terbukti aman” |

Logika ada di `api/formusense/skrining.py`, pola SMARTS di `api/formusense/gugus.py`, dan semua kalimat penjelasan di `api/formusense/teks.py`. Frasa seperti “dijamin aman” atau “siap diproduksi” dicek otomatis oleh `tests/test_frasa_terlarang.py`.

## Rencana produksi (tablet)

Modul `api/formusense/produksi.py` menambahkan bagian **Rencana produksi** di halaman hasil dan PDF:

- **Saran metode** (kempa langsung, granulasi basah, granulasi kering) dari pohon keputusan: proporsi zat aktif, sifat alir, serta ketahanan zat aktif terhadap panas dan lembap. Sifat ini diisi pengguna di langkah Zat aktif (boleh "Belum tahu").
- **Urutan masuk bahan** per metode: pengenceran geometris (jumlah terkecil dulu), penghancur dibagi intra- dan ekstragranular, glidan di fase luar, pelincir paling akhir dengan waktu campur singkat. Jumlah per tablet dan per batch dihitung bila bobot dan batch diisi.
- **Daftar alat** per tahap, mengikuti metode yang dipilih. Pengguna bisa melihat rencana metode lain.

Rujukan: Modul FTSO Buku 1 (Subbab 3.2, Subbab 3.3, Topik 1) dan Buku 2 (Subbab 6.2, Subbab 6.3) Prodi Farmasi UII, serta Handbook of Pharmaceutical Excipients. Hasilnya berlabel "saran umum, bukan SOP". Tes: `tests/test_produksi.py`.

## Status data awal

`scripts/data_bahan.py` berisi **draf** 30 zat aktif, 25 eksipien, 32 sifat reaktif eksipien, dan 43 entri interaksi. Semua entri berstatus *belum ditinjau* dan perlu diperiksa kurator:

- Empat entri dari literatur (amlodipin–laktosa, asetosal–Mg stearat dua sumber, ibuprofen–MgO) mencantumkan judul artikel, tetapi DOI dan kondisi uji belum diisi.
- Entri tingkat “sekunder” diturunkan dari pernyataan kelas senyawa di Handbook of Pharmaceutical Excipients; nomor halaman belum diisi.
- SMILES zat aktif ditulis manual; cocokkan dengan PubChem lewat halaman admin.

Data kurasi berikutnya diisi lewat halaman **Kurasi data** di aplikasi (tersimpan di Supabase, bukan di repo). Target sebelum demo: sekitar 100 pasangan tertinjau.

## Skenario demo

Di halaman **Formula baru** ada tombol “Isi contoh”:

1. **Tablet amlodipin 5 mg**: merah pada amlodipin–laktosa (reaksi Maillard) dengan saran pengganti manitol; kuning pada amlodipin–Mg stearat (deteksi gugus ester).
2. **Tablet asetosal 80 mg**: merah pada asetosal–Mg stearat (hidrolisis), abu-abu untuk “Pewarna X” yang tidak ada di database.

Di Supabase, ubah status entri menjadi “ditinjau” lewat halaman admin agar warna yang sama muncul (atau set `FORMUSENSE_SERTAKAN_DRAF=1` sementara).

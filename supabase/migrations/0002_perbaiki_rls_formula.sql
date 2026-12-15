-- Perbaikan untuk database yang sudah menjalankan 0001 versi awal.
-- Galat yang diperbaiki: "new row violates row-level security policy for table formula" saat menyimpan.
-- Penyebab: kebijakan baca memakai fungsi boleh_lihat_formula() yang membaca tabel formula lagi,
-- sehingga baris yang baru di-insert belum terlihat saat aplikasi meminta id-nya kembali (returning).
drop policy if exists "formula: lihat" on formula;
create policy "formula: lihat" on formula for select to authenticated
  using (pemilik = auth.uid() or (organisasi_id is not null and organisasi_id = public.organisasi_saya()));

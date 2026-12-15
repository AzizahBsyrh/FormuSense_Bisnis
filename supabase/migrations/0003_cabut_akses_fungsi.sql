-- 0003: cabut akses fungsi SECURITY DEFINER yang tidak perlu dipanggil lewat RPC.
-- Fungsi trigger tetap jalan sebagai trigger (hak EXECUTE hanya dicek saat trigger dibuat).

-- Fungsi trigger: tidak ada peran klien yang perlu memanggilnya langsung.
revoke execute on function public.buat_profil() from public, anon, authenticated;
revoke execute on function public.jaga_peran() from public, anon, authenticated;
revoke execute on function public.jaga_tinjauan() from public, anon, authenticated;

-- Fungsi pembantu RLS: dipakai kebijakan untuk peran authenticated, jadi anon dicabut saja.
revoke execute on function public.peran_saya() from public, anon;
revoke execute on function public.organisasi_saya() from public, anon;
revoke execute on function public.boleh_lihat_formula(uuid) from public, anon;
revoke execute on function public.pemilik_formula(uuid) from public, anon;
grant execute on function public.peran_saya() to authenticated;
grant execute on function public.organisasi_saya() to authenticated;
grant execute on function public.boleh_lihat_formula(uuid) to authenticated;
grant execute on function public.pemilik_formula(uuid) to authenticated;

-- hapus_akun_saya: hanya untuk pengguna yang masuk (sudah begitu), dipertegas.
revoke execute on function public.hapus_akun_saya() from public, anon;
grant execute on function public.hapus_akun_saya() to authenticated;

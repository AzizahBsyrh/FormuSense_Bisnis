-- 0005: istilah fungsi "Pelicin" diganti "Lubricant" dan "Glidan" (permintaan tim, 16 Des 2026).
-- Talk dipakai terutama sebagai glidan/antiadheren, jadi masuk "Glidan" bersama koloidal silikon dioksida.
-- Aplikasi tetap membaca nilai lama "Pelicin" (sebagai lubricant), jadi migrasi ini aman diterapkan kapan saja.

update bahan set kategori = 'Glidan' where kode = 'talk' and kategori = 'Pelicin';
update bahan set kategori = 'Lubricant' where kategori = 'Pelicin';

update interaksi
set mekanisme = replace(mekanisme, 'pelicin', 'lubricant'),
    kondisi_uji = replace(kondisi_uji, 'pelicin', 'lubricant')
where mekanisme ilike '%pelicin%' or kondisi_uji ilike '%pelicin%';

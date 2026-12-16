-- 0004: penanda titik kritis halal eksipien.
-- Ini penanda untuk membantu memilih bahan dan menanyakan sertifikat ke pemasok, BUKAN sertifikasi halal.
-- Semua nilai awal berstatus draf (halal_tinjauan = belum_ditinjau) sampai diverifikasi tim
-- dengan rujukan LPPOM MUI / BPJPH.

alter table bahan
  add column if not exists halal_status text not null default 'belum_dinilai'
    check (halal_status in ('titik_kritis', 'perlu_cek', 'risiko_rendah', 'belum_dinilai')),
  add column if not exists halal_catatan text,
  add column if not exists halal_tinjauan text not null default 'belum_ditinjau'
    check (halal_tinjauan in ('belum_ditinjau', 'ditinjau', 'tervalidasi')),
  add column if not exists halal_peninjau uuid references auth.users (id),
  add column if not exists halal_ditinjau_pada timestamptz;

-- Kurator boleh mengisi status dan catatan halal, tetapi perubahan isi selalu mengembalikan
-- tinjauan ke "belum_ditinjau". Hanya peninjau/admin yang boleh menandai sudah ditinjau,
-- dan bukan untuk isian yang ia ubah sendiri pada saat yang sama.
create or replace function public.jaga_halal() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.halal_tinjauan := 'belum_ditinjau';
    new.halal_peninjau := null;
    new.halal_ditinjau_pada := null;
    return new;
  end if;
  if new.halal_status is distinct from old.halal_status or new.halal_catatan is distinct from old.halal_catatan then
    new.halal_tinjauan := 'belum_ditinjau';
    new.halal_peninjau := null;
    new.halal_ditinjau_pada := null;
  elsif new.halal_tinjauan is distinct from old.halal_tinjauan then
    if public.peran_saya() not in ('peninjau', 'admin') then
      raise exception 'Hanya peninjau yang boleh mengubah status tinjauan halal';
    end if;
    new.halal_peninjau := auth.uid();
    new.halal_ditinjau_pada := now();
  end if;
  return new;
end;
$$;

drop trigger if exists jaga_halal_bahan on bahan;
create trigger jaga_halal_bahan before insert or update on bahan
  for each row when (auth.uid() is not null) execute function public.jaga_halal();

revoke execute on function public.jaga_halal() from public, anon, authenticated;

-- Data awal (draf). Pembaruan hanya mengenai bahan yang belum pernah dinilai.

update bahan set halal_status = 'titik_kritis', halal_catatan = 'Dibuat dari whey susu sapi. Titik kritisnya enzim (rennet) dan bahan penolong pada pembuatan keju dan pemurnian laktosa.' where kode = 'laktosa_monohidrat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Dari selulosa tumbuhan (kayu atau kapas).' where kode = 'mcc' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Umumnya dari hidrogenasi gula nabati.' where kode = 'manitol' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'perlu_cek', halal_catatan = 'Umumnya mineral atau sintetis, tetapi ada yang dibuat dari tulang hewan. Pastikan sumbernya.' where kode = 'dikalsium_fosfat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Mineral.' where kode = 'kalsium_karbonat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Pati dari jagung.' where kode = 'amilum_jagung' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Pati tumbuhan yang dimasak dan dikeringkan.' where kode = 'pati_pregelatinasi' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'perlu_cek', halal_catatan = 'Gula nabati, tetapi sebagian proses pemurnian memakai arang tulang (bone char). Tanyakan proses pemurniannya.' where kode = 'sukrosa' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Polimer sintetis.' where kode = 'povidon' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Turunan selulosa tumbuhan.' where kode = 'hpmc' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'titik_kritis', halal_catatan = 'Dibuat dari kulit atau tulang hewan (sapi, babi) atau ikan. Gunakan hanya gelatin bersertifikat halal dari pemasoknya.' where kode = 'gelatin' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Getah pohon akasia.' where kode = 'gom_arab' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Turunan pati tumbuhan.' where kode = 'natrium_amilum_glikolat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Turunan selulosa tumbuhan.' where kode = 'kroskarmelosa_na' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Polimer sintetis.' where kode = 'krospovidon' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'titik_kritis', halal_catatan = 'Asam stearat penyusunnya bisa berasal dari lemak hewani (tallow) atau minyak nabati, tergantung pemasok.' where kode = 'magnesium_stearat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'titik_kritis', halal_catatan = 'Bisa berasal dari lemak hewani (tallow) atau minyak nabati (sawit, kelapa), tergantung pemasok.' where kode = 'asam_stearat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Mineral.' where kode = 'talk' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'perlu_cek', halal_catatan = 'Gugus stearilnya berasal dari alkohol lemak. Umumnya nabati atau sintetis, tetapi sumbernya perlu dipastikan ke pemasok.' where kode = 'natrium_stearil_fumarat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Mineral sintetis.' where kode = 'silikon_dioksida_koloidal' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Polimer sintetis dari etilen oksida.' where kode = 'peg_6000' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'perlu_cek', halal_catatan = 'Alkohol laurat umumnya dari minyak kelapa/sawit atau petrokimia. Pastikan bukan dari lemak hewani.' where kode = 'natrium_lauril_sulfat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'perlu_cek', halal_catatan = 'Dibuat lewat fermentasi. Titik kritisnya media dan bahan penolong fermentasi.' where kode = 'asam_sitrat' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'perlu_cek', halal_catatan = 'Asam amino penyusunnya dibuat lewat fermentasi. Titik kritisnya media fermentasi.' where kode = 'aspartam' and halal_status = 'belum_dinilai';
update bahan set halal_status = 'risiko_rendah', halal_catatan = 'Mineral.' where kode = 'magnesium_oksida' and halal_status = 'belum_dinilai';
insert into bahan (kode, nama, jenis, kategori, smiles, halal_status, halal_catatan) values ('gliserin', 'Gliserin', 'eksipien', 'Pemlastis', 'OCC(O)CO', 'titik_kritis', 'Bisa hasil samping pengolahan lemak hewani atau minyak nabati, atau dibuat secara sintetis.') on conflict (kode) do nothing;
insert into sinonim (bahan_id, nama) select id, 'Glycerin' from bahan where kode = 'gliserin' on conflict do nothing;
insert into sinonim (bahan_id, nama) select id, 'Glycerol' from bahan where kode = 'gliserin' on conflict do nothing;
insert into sinonim (bahan_id, nama) select id, 'Gliserol' from bahan where kode = 'gliserin' on conflict do nothing;
insert into bahan (kode, nama, jenis, kategori, smiles, halal_status, halal_catatan) values ('polisorbat_80', 'Polisorbat 80', 'eksipien', 'Pembasah', null, 'titik_kritis', 'Asam oleat penyusunnya bisa berasal dari lemak hewani atau minyak nabati.') on conflict (kode) do nothing;
insert into sinonim (bahan_id, nama) select id, 'Polysorbate 80' from bahan where kode = 'polisorbat_80' on conflict do nothing;
insert into sinonim (bahan_id, nama) select id, 'Tween 80' from bahan where kode = 'polisorbat_80' on conflict do nothing;
insert into sifat_reaktif_eksipien (eksipien_id, gugus_kode, jenis_reaksi, keterangan, sumber_id) select e.id, 'tiol', 'Oksidasi oleh peroksida', 'Polisorbat dapat mengandung peroksida dari autooksidasi.', null from bahan e where e.kode = 'polisorbat_80' on conflict do nothing;
insert into sifat_reaktif_eksipien (eksipien_id, gugus_kode, jenis_reaksi, keterangan, sumber_id) select e.id, 'enediol', 'Oksidasi oleh peroksida', 'Polisorbat dapat mengandung peroksida dari autooksidasi.', null from bahan e where e.kode = 'polisorbat_80' on conflict do nothing;

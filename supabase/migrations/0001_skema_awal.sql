-- FormuSense: skema awal, RLS, dan fungsi peran.
-- Jalankan di Supabase SQL Editor (atau `supabase db push`), lalu jalankan supabase/seed.sql.

create extension if not exists pgcrypto;

-- ---------- Pengguna, organisasi, peran ----------
create table organisasi (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  dibuat_pada timestamptz not null default now()
);

create table profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text,
  email text,
  peran text not null default 'pengguna' check (peran in ('pengguna', 'kurator', 'peninjau', 'admin')),
  organisasi_id uuid references organisasi (id) on delete set null,
  izin_latih boolean not null default false,
  dibuat_pada timestamptz not null default now()
);

create or replace function public.peran_saya() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select peran from profil where id = auth.uid()), 'pengguna');
$$;

create or replace function public.organisasi_saya() returns uuid
language sql stable security definer set search_path = public as $$
  select organisasi_id from profil where id = auth.uid();
$$;

-- Profil dibuat otomatis saat pengguna mendaftar.
create or replace function public.buat_profil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profil (id, nama, email) values (new.id, new.raw_user_meta_data ->> 'nama', new.email);
  return new;
end;
$$;

create trigger saat_pengguna_baru after insert on auth.users
  for each row execute function public.buat_profil();

-- Pengguna biasa tidak boleh menaikkan perannya sendiri.
create or replace function public.jaga_peran() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.peran is distinct from old.peran or new.organisasi_id is distinct from old.organisasi_id)
     and auth.uid() is not null and public.peran_saya() <> 'admin' then
    raise exception 'Hanya admin yang boleh mengubah peran atau organisasi';
  end if;
  return new;
end;
$$;

create trigger jaga_peran_profil before update on profil
  for each row execute function public.jaga_peran();

-- ---------- Basis bukti ----------
create table versi_data (
  nomor text primary key,
  catatan text,
  dirilis_pada timestamptz not null default now(),
  dirilis_oleh uuid references auth.users (id)
);

create table bahan (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique check (kode ~ '^[a-z0-9_]+$'),
  nama text not null,
  jenis text not null check (jenis in ('zat_aktif', 'eksipien')),
  kategori text,
  cas text,
  cid_pubchem bigint,
  smiles text,
  dibuat_oleh uuid references auth.users (id),
  dibuat_pada timestamptz not null default now()
);

create table sinonim (
  id bigint generated always as identity primary key,
  bahan_id uuid not null references bahan (id) on delete cascade,
  nama text not null,
  unique (bahan_id, nama)
);

create table gugus_reaktif (
  kode text primary key,
  nama text not null,
  smarts text not null,
  deskripsi text
);

create table sumber (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  jenis text not null check (jenis in ('buku', 'jurnal', 'lainnya')),
  rujukan text not null,
  tahun int,
  doi text,
  halaman text,
  lisensi text,
  catatan text,
  dibuat_oleh uuid references auth.users (id),
  dibuat_pada timestamptz not null default now(),
  -- DOI wajib untuk jurnal setelah diverifikasi; buku wajib rujukan halaman (dicek di form admin)
  check (jenis <> 'jurnal' or doi is null or doi ~* '^10\.\d{4,9}/\S+$')
);

create table sifat_reaktif_eksipien (
  id bigint generated always as identity primary key,
  eksipien_id uuid not null references bahan (id) on delete cascade,
  gugus_kode text not null references gugus_reaktif (kode),
  jenis_reaksi text not null,
  keterangan text,
  sumber_id uuid references sumber (id),
  unique (eksipien_id, gugus_kode)
);

create table interaksi (
  id uuid primary key default gen_random_uuid(),
  bahan_a uuid not null references bahan (id) on delete cascade, -- biasanya zat aktif
  bahan_b uuid not null references bahan (id) on delete cascade, -- biasanya eksipien
  jenis text not null default 'kimia' check (jenis in ('kimia', 'fisik')),
  tingkat_bukti text not null check (tingkat_bukti in ('eksperimen_langsung', 'handbook', 'studi_pendukung', 'sekunder')),
  hasil text not null default 'risiko' check (hasil in ('risiko', 'tidak_ada_interaksi')),
  mekanisme text,
  dampak text,
  kondisi_uji text,
  sumber_id uuid not null references sumber (id),
  status_tinjauan text not null default 'belum_ditinjau'
    check (status_tinjauan in ('belum_ditinjau', 'ditinjau', 'tervalidasi', 'ditolak')),
  catatan text,
  versi_data text references versi_data (nomor),
  dibuat_oleh uuid references auth.users (id),
  dibuat_pada timestamptz not null default now(),
  peninjau uuid references auth.users (id),
  ditinjau_pada timestamptz,
  check (bahan_a <> bahan_b)
);
create index on interaksi (bahan_a, bahan_b);

-- Entri baru selalu mulai sebagai belum_ditinjau; hanya peninjau/admin yang mengubah status.
create or replace function public.jaga_tinjauan() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.status_tinjauan := 'belum_ditinjau';
    new.dibuat_oleh := auth.uid();
    new.peninjau := null;
    new.ditinjau_pada := null;
  elsif new.status_tinjauan is distinct from old.status_tinjauan then
    if public.peran_saya() not in ('peninjau', 'admin') then
      raise exception 'Hanya peninjau yang boleh mengubah status tinjauan';
    end if;
    if new.status_tinjauan in ('ditinjau', 'tervalidasi') and old.dibuat_oleh = auth.uid() and public.peran_saya() <> 'admin' then
      raise exception 'Entri tidak boleh ditinjau oleh pembuatnya sendiri';
    end if;
    new.peninjau := auth.uid();
    new.ditinjau_pada := now();
  end if;
  return new;
end;
$$;

-- Seed SQL berjalan tanpa auth.uid(); pemicu hanya aktif untuk permintaan dari aplikasi.
create trigger jaga_tinjauan_interaksi before insert or update on interaksi
  for each row when (auth.uid() is not null) execute function public.jaga_tinjauan();

-- ---------- Formula privat ----------
create table formula (
  id uuid primary key default gen_random_uuid(),
  pemilik uuid not null default auth.uid() references auth.users (id) on delete cascade,
  organisasi_id uuid references organisasi (id) default public.organisasi_saya(),
  nama text not null,
  bentuk_sediaan text not null,
  versi int not null default 1,
  izin_latih boolean not null default false,
  dibuat_pada timestamptz not null default now()
);

create table formula_item (
  id bigint generated always as identity primary key,
  formula_id uuid not null references formula (id) on delete cascade,
  bahan_id uuid references bahan (id),
  nama text not null,
  persen numeric(6, 3),
  urutan int not null default 0
);

create table hasil_skrining (
  id bigint generated always as identity primary key,
  formula_id uuid not null references formula (id) on delete cascade,
  bahan_a text not null,
  bahan_b text not null,
  status text not null check (status in ('merah', 'kuning', 'hijau', 'abu')),
  asal text not null,
  alasan text,
  versi_data text
);

-- Respons lengkap mesin skrining (untuk membuka ulang hasil dan membuat PDF).
create table hasil_lengkap (
  formula_id uuid primary key references formula (id) on delete cascade,
  data jsonb not null,
  dibuat_pada timestamptz not null default now()
);

create table log_akses (
  id bigint generated always as identity primary key,
  pengguna uuid not null default auth.uid() references auth.users (id) on delete cascade,
  formula_id uuid references formula (id) on delete set null,
  aksi text not null check (aksi in ('buat', 'buka', 'unduh_pdf', 'hapus')),
  waktu timestamptz not null default now()
);

-- ---------- Row Level Security ----------
alter table organisasi enable row level security;
alter table profil enable row level security;
alter table versi_data enable row level security;
alter table bahan enable row level security;
alter table sinonim enable row level security;
alter table gugus_reaktif enable row level security;
alter table sumber enable row level security;
alter table sifat_reaktif_eksipien enable row level security;
alter table interaksi enable row level security;
alter table formula enable row level security;
alter table formula_item enable row level security;
alter table hasil_skrining enable row level security;
alter table hasil_lengkap enable row level security;
alter table log_akses enable row level security;

-- Profil
create policy "profil: baca sendiri atau admin" on profil for select to authenticated
  using (id = auth.uid() or public.peran_saya() = 'admin');
create policy "profil: ubah sendiri atau admin" on profil for update to authenticated
  using (id = auth.uid() or public.peran_saya() = 'admin');
create policy "organisasi: baca milik sendiri" on organisasi for select to authenticated
  using (id = public.organisasi_saya() or public.peran_saya() = 'admin');
create policy "organisasi: admin kelola" on organisasi for all to authenticated
  using (public.peran_saya() = 'admin') with check (public.peran_saya() = 'admin');

-- Basis bukti: semua pengguna masuk boleh membaca; kurator/peninjau/admin menulis.
create policy "baca" on versi_data for select to authenticated using (true);
create policy "baca" on bahan for select to authenticated using (true);
create policy "baca" on sinonim for select to authenticated using (true);
create policy "baca" on gugus_reaktif for select to authenticated using (true);
create policy "baca" on sumber for select to authenticated using (true);
create policy "baca" on sifat_reaktif_eksipien for select to authenticated using (true);
create policy "baca" on interaksi for select to authenticated using (true);

create policy "kurator tulis" on bahan for all to authenticated
  using (public.peran_saya() in ('kurator', 'peninjau', 'admin')) with check (public.peran_saya() in ('kurator', 'peninjau', 'admin'));
create policy "kurator tulis" on sinonim for all to authenticated
  using (public.peran_saya() in ('kurator', 'peninjau', 'admin')) with check (public.peran_saya() in ('kurator', 'peninjau', 'admin'));
create policy "kurator tulis" on sumber for all to authenticated
  using (public.peran_saya() in ('kurator', 'peninjau', 'admin')) with check (public.peran_saya() in ('kurator', 'peninjau', 'admin'));
create policy "kurator tulis" on sifat_reaktif_eksipien for all to authenticated
  using (public.peran_saya() in ('kurator', 'peninjau', 'admin')) with check (public.peran_saya() in ('kurator', 'peninjau', 'admin'));
create policy "kurator tulis" on interaksi for all to authenticated
  using (public.peran_saya() in ('kurator', 'peninjau', 'admin')) with check (public.peran_saya() in ('kurator', 'peninjau', 'admin'));
create policy "admin tulis" on gugus_reaktif for all to authenticated
  using (public.peran_saya() = 'admin') with check (public.peran_saya() = 'admin');
create policy "admin rilis" on versi_data for insert to authenticated
  with check (public.peran_saya() = 'admin');

-- Formula: pemilik, atau anggota organisasi yang sama.
create or replace function public.boleh_lihat_formula(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from formula f
    where f.id = fid
      and (f.pemilik = auth.uid() or (f.organisasi_id is not null and f.organisasi_id = public.organisasi_saya()))
  );
$$;

create or replace function public.pemilik_formula(fid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from formula f where f.id = fid and f.pemilik = auth.uid());
$$;

-- Kebijakan baca formula ditulis langsung (tanpa boleh_lihat_formula) agar insert ... returning
-- bisa melihat baris yang baru dibuat.
create policy "formula: lihat" on formula for select to authenticated
  using (pemilik = auth.uid() or (organisasi_id is not null and organisasi_id = public.organisasi_saya()));
create policy "formula: buat" on formula for insert to authenticated with check (pemilik = auth.uid());
create policy "formula: ubah" on formula for update to authenticated using (pemilik = auth.uid()) with check (pemilik = auth.uid());
create policy "formula: hapus" on formula for delete to authenticated using (pemilik = auth.uid());

create policy "item: lihat" on formula_item for select to authenticated using (public.boleh_lihat_formula(formula_id));
create policy "item: tulis" on formula_item for all to authenticated
  using (public.pemilik_formula(formula_id)) with check (public.pemilik_formula(formula_id));
create policy "hasil: lihat" on hasil_skrining for select to authenticated using (public.boleh_lihat_formula(formula_id));
create policy "hasil: tulis" on hasil_skrining for all to authenticated
  using (public.pemilik_formula(formula_id)) with check (public.pemilik_formula(formula_id));
create policy "lengkap: lihat" on hasil_lengkap for select to authenticated using (public.boleh_lihat_formula(formula_id));
create policy "lengkap: tulis" on hasil_lengkap for all to authenticated
  using (public.pemilik_formula(formula_id)) with check (public.pemilik_formula(formula_id));

create policy "log: tulis sendiri" on log_akses for insert to authenticated with check (pengguna = auth.uid());
create policy "log: baca sendiri atau admin" on log_akses for select to authenticated
  using (pengguna = auth.uid() or public.peran_saya() = 'admin');

-- Hapus akun sendiri (dipanggil dari halaman Akun).
create or replace function public.hapus_akun_saya() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.hapus_akun_saya() from public, anon;
grant execute on function public.hapus_akun_saya() to authenticated;

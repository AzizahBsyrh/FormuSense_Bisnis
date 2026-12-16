"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Bahan = { id: string; kode: string; nama: string; jenis: string; kategori: string | null; smiles: string | null; cid_pubchem: number | null };
type Sumber = { id: string; kode: string; jenis: string; rujukan: string; tahun: number | null; doi: string | null; halaman: string | null };

const TINGKAT = [
  ["eksperimen_langsung", "Uji eksperimen langsung"],
  ["handbook", "Pernyataan inkompatibilitas di Handbook"],
  ["studi_pendukung", "Studi pendukung"],
  ["sekunder", "Sumber sekunder / pernyataan kelas senyawa"],
] as const;

const STATUS = [
  ["belum_ditinjau", "Belum ditinjau"],
  ["ditinjau", "Ditinjau"],
  ["tervalidasi", "Tervalidasi"],
  ["ditolak", "Ditolak"],
] as const;

const pilihKelas = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm";

function useData<T>(muat: () => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const [data, setData] = useState<T[]>([]);
  const [galat, setGalat] = useState<string | null>(null);
  const [putaran, setPutaran] = useState(0);
  useEffect(() => {
    let aktif = true;
    Promise.resolve(muat()).then((r) => {
      if (!aktif) return;
      if (r.error) setGalat(r.error.message);
      else setData(r.data ?? []);
    });
    return () => {
      aktif = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [putaran]);
  const segarkan = useCallback(() => setPutaran((n) => n + 1), []);
  return { data, galat, segarkan };
}

const ambilBahan = () => supabase().from("bahan").select("id, kode, nama, jenis, kategori, smiles, cid_pubchem").order("nama");
const ambilSumber = () => supabase().from("sumber").select("id, kode, jenis, rujukan, tahun, doi, halaman").order("dibuat_pada", { ascending: false });

function Kartu({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[14px] border bg-card p-6">
      <h2 className="text-lg font-semibold">{judul}</h2>
      {children}
    </section>
  );
}

function Kolom({ label, id, children, petunjuk }: { label: string; id: string; children: React.ReactNode; petunjuk?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {petunjuk && <span className="text-xs text-muted-foreground">{petunjuk}</span>}
    </div>
  );
}

function Pesan({ galat, info }: { galat?: string | null; info?: string | null }) {
  if (galat) return <p role="alert" className="text-sm text-destructive">{galat}</p>;
  if (info) return <p role="status" className="text-sm text-hijau">{info}</p>;
  return null;
}

// ---------- Antrean tinjauan ----------
type BarisInteraksi = {
  id: string;
  tingkat_bukti: string;
  hasil: string;
  mekanisme: string | null;
  kondisi_uji: string | null;
  status_tinjauan: string;
  catatan: string | null;
  a: { nama: string } | null;
  b: { nama: string } | null;
  sumber: { rujukan: string; doi: string | null } | null;
};

export function Antrean({ bolehTinjau }: { bolehTinjau: boolean }) {
  const [filter, setFilter] = useState("belum_ditinjau");
  const [data, setData] = useState<BarisInteraksi[]>([]);
  const [galat, setGalat] = useState<string | null>(null);

  const [putaran, setPutaran] = useState(0);
  const muat = useCallback(() => setPutaran((n) => n + 1), []);

  useEffect(() => {
    let aktif = true;
    supabase()
      .from("interaksi")
      .select(
        "id, tingkat_bukti, hasil, mekanisme, kondisi_uji, status_tinjauan, catatan, a:bahan!interaksi_bahan_a_fkey(nama), b:bahan!interaksi_bahan_b_fkey(nama), sumber(rujukan, doi)",
      )
      .eq("status_tinjauan", filter)
      .order("dibuat_pada", { ascending: true })
      .then(({ data, error }) => {
        if (!aktif) return;
        if (error) setGalat(error.message);
        else setData((data ?? []) as unknown as BarisInteraksi[]);
      });
    return () => {
      aktif = false;
    };
  }, [filter, putaran]);

  async function ubahStatus(id: string, status: string) {
    setGalat(null);
    const { error } = await supabase().from("interaksi").update({ status_tinjauan: status }).eq("id", id);
    if (error) setGalat(error.message);
    muat();
  }

  return (
    <Kartu judul="Antrean tinjauan">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Saring status">
        {STATUS.map(([v, l]) => (
          <Button key={v} size="sm" variant={filter === v ? "default" : "outline"} onClick={() => setFilter(v)}>
            {l}
          </Button>
        ))}
      </div>
      <Pesan galat={galat} />
      <p className="text-sm text-muted-foreground">{data.length} entri</p>
      <ul className="flex flex-col gap-3">
        {data.map((r) => (
          <li key={r.id} className="flex flex-col gap-1 rounded-lg border p-4 text-sm">
            <div className="font-semibold">
              {r.a?.nama} × {r.b?.nama}{" "}
              <span className={cn("ml-1 rounded-full px-2 py-0.5 text-xs", r.hasil === "risiko" ? "bg-merah/10 text-merah" : "bg-hijau/10 text-hijau")}>
                {r.hasil === "risiko" ? "risiko" : "tidak ada interaksi"}
              </span>
            </div>
            <div>{r.mekanisme}</div>
            <div className="text-muted-foreground">
              {TINGKAT.find(([v]) => v === r.tingkat_bukti)?.[1]} · {r.kondisi_uji}
            </div>
            <div className="text-muted-foreground">
              Sumber: {r.sumber?.rujukan} {r.sumber?.doi ? `· DOI ${r.sumber.doi}` : "· DOI belum diisi"}
            </div>
            {r.catatan && <div className="text-xs text-[#8A5A00]">{r.catatan}</div>}
            {bolehTinjau && (
              <div className="mt-2 flex flex-wrap gap-2">
                {STATUS.filter(([v]) => v !== r.status_tinjauan).map(([v, l]) => (
                  <Button key={v} size="sm" variant={v === "ditolak" ? "ghost" : "outline"} onClick={() => ubahStatus(r.id, v)}>
                    Tandai {l.toLowerCase()}
                  </Button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

// ---------- Tambah interaksi ----------
export function FormInteraksi() {
  const bahan = useData<Bahan>(ambilBahan);
  const sumber = useData<Sumber>(ambilSumber);
  const kosong = { bahan_a: "", bahan_b: "", jenis: "kimia", tingkat_bukti: "eksperimen_langsung", hasil: "risiko", mekanisme: "", dampak: "", kondisi_uji: "", sumber_id: "", catatan: "" };
  const [f, setF] = useState(kosong);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const ubah = (k: keyof typeof kosong) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setInfo(null);
    if (f.bahan_a === f.bahan_b) return setGalat("Pilih dua bahan yang berbeda.");
    if (!f.mekanisme.trim() || !f.kondisi_uji.trim()) return setGalat("Mekanisme dan kondisi uji wajib diisi.");
    const { error } = await supabase().from("interaksi").insert({ ...f, catatan: f.catatan || null, dampak: f.dampak || null });
    if (error) return setGalat(error.message);
    setInfo("Tersimpan sebagai “belum ditinjau”. Minta peninjau lain memeriksanya.");
    setF(kosong);
  }

  const za = bahan.data.filter((b) => b.jenis === "zat_aktif");
  const eks = bahan.data.filter((b) => b.jenis === "eksipien");

  return (
    <Kartu judul="Tambah interaksi">
      <form onSubmit={kirim} className="grid gap-4 sm:grid-cols-2">
        <Kolom label="Zat aktif" id="ia">
          <select id="ia" required className={pilihKelas} value={f.bahan_a} onChange={ubah("bahan_a")}>
            <option value="">Pilih…</option>
            {za.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
          </select>
        </Kolom>
        <Kolom label="Eksipien" id="ib">
          <select id="ib" required className={pilihKelas} value={f.bahan_b} onChange={ubah("bahan_b")}>
            <option value="">Pilih…</option>
            {eks.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
          </select>
        </Kolom>
        <Kolom label="Hasil" id="ih">
          <select id="ih" className={pilihKelas} value={f.hasil} onChange={ubah("hasil")}>
            <option value="risiko">Ada risiko interaksi</option>
            <option value="tidak_ada_interaksi">Tidak ada interaksi bermakna</option>
          </select>
        </Kolom>
        <Kolom label="Tingkat bukti" id="it">
          <select id="it" className={pilihKelas} value={f.tingkat_bukti} onChange={ubah("tingkat_bukti")}>
            {TINGKAT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </Kolom>
        <Kolom label="Jenis interaksi" id="ij">
          <select id="ij" className={pilihKelas} value={f.jenis} onChange={ubah("jenis")}>
            <option value="kimia">Kimia</option>
            <option value="fisik">Fisik</option>
          </select>
        </Kolom>
        <Kolom label="Sumber" id="is" petunjuk="Belum ada? Tambahkan dulu di tab Sumber.">
          <select id="is" required className={pilihKelas} value={f.sumber_id} onChange={ubah("sumber_id")}>
            <option value="">Pilih…</option>
            {sumber.data.map((s) => <option key={s.id} value={s.id}>{s.rujukan.slice(0, 110)}</option>)}
          </select>
        </Kolom>
        <Kolom label="Mekanisme" id="im"><Input id="im" value={f.mekanisme} onChange={ubah("mekanisme")} placeholder="mis. Reaksi Maillard pada gugus amina primer" /></Kolom>
        <Kolom label="Kondisi uji" id="ik"><Input id="ik" value={f.kondisi_uji} onChange={ubah("kondisi_uji")} placeholder="mis. Campuran biner 1:1, 40 °C/75% RH, 4 minggu, HPLC" /></Kolom>
        <Kolom label="Dampak" id="id"><Textarea id="id" value={f.dampak} onChange={ubah("dampak")} /></Kolom>
        <Kolom label="Catatan kurator" id="ic"><Textarea id="ic" value={f.catatan} onChange={ubah("catatan")} /></Kolom>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Pesan galat={galat ?? bahan.galat ?? sumber.galat} info={info} />
          <Button type="submit" className="self-start">Simpan interaksi</Button>
        </div>
      </form>
    </Kartu>
  );
}

// ---------- Bahan ----------
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export function FormBahan() {
  const bahan = useData<Bahan>(ambilBahan);
  const kosong = { nama: "", jenis: "zat_aktif", kategori: "", cas: "", smiles: "", cid_pubchem: "", sinonim: "", nama_pubchem: "", halal_status: "belum_dinilai", halal_catatan: "" };
  const [f, setF] = useState(kosong);
  const [analisis, setAnalisis] = useState<{ gugus: string[]; svg: string } | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const ubah = (k: keyof typeof kosong) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function dariPubchem() {
    setGalat(null);
    try {
      const r = await api.pubchem(f.nama_pubchem || f.nama);
      setF((x) => ({ ...x, smiles: r.smiles ?? "", cid_pubchem: String(r.cid ?? "") }));
      setInfo(`PubChem: CID ${r.cid}, ${r.rumus}. Gugus terdeteksi: ${r.gugus.join(", ") || "tidak ada"}.`);
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  async function cekSmiles() {
    setGalat(null);
    try {
      setAnalisis(await api.analisisSmiles(f.smiles));
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setInfo(null);
    const sb = supabase();
    const { data, error } = await sb
      .from("bahan")
      .insert({
        kode: slug(f.nama),
        nama: f.nama.trim(),
        jenis: f.jenis,
        kategori: f.kategori || null,
        cas: f.cas || null,
        smiles: f.smiles || null,
        cid_pubchem: f.cid_pubchem ? Number(f.cid_pubchem) : null,
        ...(f.jenis === "eksipien" ? { halal_status: f.halal_status, halal_catatan: f.halal_catatan.trim() || null } : {}),
      })
      .select("id")
      .single();
    if (error) return setGalat(error.message);
    const sin = f.sinonim.split(",").map((s) => s.trim()).filter(Boolean);
    if (sin.length) await sb.from("sinonim").insert(sin.map((nama) => ({ bahan_id: data.id, nama })));
    setInfo(`${f.nama} ditambahkan.`);
    setF(kosong);
    setAnalisis(null);
    bahan.segarkan();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <Kartu judul="Tambah bahan">
        <form onSubmit={kirim} className="flex flex-col gap-4">
          <Kolom label="Nama baku (Indonesia)" id="bn"><Input id="bn" required value={f.nama} onChange={ubah("nama")} /></Kolom>
          <div className="grid gap-4 sm:grid-cols-2">
            <Kolom label="Jenis" id="bj">
              <select id="bj" className={pilihKelas} value={f.jenis} onChange={ubah("jenis")}>
                <option value="zat_aktif">Zat aktif</option>
                <option value="eksipien">Eksipien</option>
              </select>
            </Kolom>
            <Kolom label={f.jenis === "zat_aktif" ? "Kelas terapi" : "Kategori fungsi"} id="bk" petunjuk={f.jenis === "eksipien" ? "Dipakai untuk saran alternatif, mis. Pengisi" : undefined}>
              <Input id="bk" value={f.kategori} onChange={ubah("kategori")} />
            </Kolom>
          </div>
          {f.jenis === "eksipien" && <IsianHalal status={f.halal_status} catatan={f.halal_catatan} onStatus={ubah("halal_status")} onCatatan={ubah("halal_catatan")} awalan="bh" />}
          <Kolom label="Sinonim (pisahkan dengan koma)" id="bs"><Input id="bs" value={f.sinonim} onChange={ubah("sinonim")} placeholder="nama Inggris, nama dagang" /></Kolom>
          <div className="grid gap-4 sm:grid-cols-2">
            <Kolom label="Nomor CAS" id="bc"><Input id="bc" value={f.cas} onChange={ubah("cas")} /></Kolom>
            <Kolom label="Nama untuk PubChem (Inggris)" id="bp"><Input id="bp" value={f.nama_pubchem} onChange={ubah("nama_pubchem")} placeholder="mis. amlodipine" /></Kolom>
          </div>
          <Button type="button" variant="outline" className="self-start" onClick={dariPubchem}>Ambil SMILES dari PubChem</Button>
          <Kolom label="SMILES" id="bsm" petunjuk="Kosongkan untuk polimer atau campuran (mis. MCC, povidon)."><Input id="bsm" value={f.smiles} onChange={ubah("smiles")} className="font-mono text-xs" /></Kolom>
          {f.smiles && <Button type="button" variant="outline" className="self-start" onClick={cekSmiles}>Cek SMILES dan gugus reaktif</Button>}
          {analisis && (
            <div className="rounded-lg border p-3 text-sm">
              <div>Gugus terdeteksi: {analisis.gugus.join(", ") || "tidak ada"}</div>
              <div className="flex justify-center bg-white" dangerouslySetInnerHTML={{ __html: analisis.svg }} />
            </div>
          )}
          <Pesan galat={galat ?? bahan.galat} info={info} />
          <Button type="submit" className="self-start">Simpan bahan</Button>
        </form>
      </Kartu>
      <Kartu judul={`Bahan di basis data (${bahan.data.length})`}>
        <ul className="max-h-[640px] divide-y overflow-auto text-sm">
          {bahan.data.map((b) => (
            <li key={b.id} className="flex justify-between gap-3 py-2">
              <span>{b.nama}</span>
              <span className="text-xs text-muted-foreground">
                {b.jenis === "zat_aktif" ? "Zat aktif" : "Eksipien"} · {b.kategori} {b.smiles ? "· SMILES" : ""}
              </span>
            </li>
          ))}
        </ul>
      </Kartu>
    </div>
  );
}

// ---------- Titik kritis halal ----------
const STATUS_HALAL = [
  ["titik_kritis", "Titik kritis halal (sumber bisa hewani)"],
  ["perlu_cek", "Perlu cek sumber/proses"],
  ["risiko_rendah", "Umumnya nabati/sintetis/mineral"],
  ["belum_dinilai", "Belum dinilai"],
] as const;

const TINJAUAN_HALAL = [
  ["belum_ditinjau", "Belum ditinjau"],
  ["ditinjau", "Ditinjau"],
  ["tervalidasi", "Tervalidasi"],
] as const;

function IsianHalal({
  status,
  catatan,
  onStatus,
  onCatatan,
  awalan,
}: {
  status: string;
  catatan: string;
  onStatus: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onCatatan: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  awalan: string;
}) {
  return (
    <div className="grid gap-4 rounded-lg border border-[#B5DED4] bg-[#E1F3EF]/40 p-3">
      <Kolom label="Penanda halal" id={`${awalan}-s`} petunjuk="Penanda titik kritis, bukan sertifikasi. Jangan menulis klaim halal pasti.">
        <select id={`${awalan}-s`} className={pilihKelas} value={status} onChange={onStatus}>
          {STATUS_HALAL.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
      </Kolom>
      <Kolom label="Catatan sumber bahan" id={`${awalan}-c`} petunjuk="Mis. asal bahan (hewani/nabati/sintetis) dan titik kritis prosesnya.">
        <Textarea id={`${awalan}-c`} value={catatan} onChange={onCatatan} rows={2} />
      </Kolom>
    </div>
  );
}

type BarisHalal = {
  id: string;
  nama: string;
  kategori: string | null;
  halal_status: string;
  halal_catatan: string | null;
  halal_tinjauan: string;
};

export function HalalEksipien({ bolehTinjau }: { bolehTinjau: boolean }) {
  const data = useData<BarisHalal>(() =>
    supabase().from("bahan").select("id, nama, kategori, halal_status, halal_catatan, halal_tinjauan").eq("jenis", "eksipien").order("nama"),
  );
  const [saring, setSaring] = useState<string>("semua");
  const [sunting, setSunting] = useState<{ id: string; halal_status: string; halal_catatan: string } | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function simpan() {
    if (!sunting) return;
    setGalat(null);
    setInfo(null);
    const { error } = await supabase()
      .from("bahan")
      .update({ halal_status: sunting.halal_status, halal_catatan: sunting.halal_catatan.trim() || null })
      .eq("id", sunting.id);
    if (error) return setGalat(error.message);
    setInfo("Penanda halal disimpan dan kembali berstatus belum ditinjau.");
    setSunting(null);
    data.segarkan();
  }

  async function tinjau(id: string, halal_tinjauan: string) {
    setGalat(null);
    setInfo(null);
    const { error } = await supabase().from("bahan").update({ halal_tinjauan }).eq("id", id);
    if (error) return setGalat(error.message);
    data.segarkan();
  }

  const tampil = data.data.filter((b) => saring === "semua" || b.halal_status === saring || (saring === "draf" && b.halal_tinjauan === "belum_ditinjau"));
  const label = (v: string) => STATUS_HALAL.find(([k]) => k === v)?.[1] ?? v;

  return (
    <Kartu judul={`Titik kritis halal eksipien (${data.data.length})`}>
      <p className="text-sm text-muted-foreground">
        Isi penanda untuk setiap eksipien berdasarkan rujukan LPPOM MUI atau BPJPH. Penanda ini membantu pengguna menanyakan sertifikat halal ke
        pemasok dan memilih alternatif; bukan pernyataan bahwa suatu bahan halal. Setiap perubahan isi kembali ke status “belum ditinjau”.
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Saring penanda halal">
        {[["semua", "Semua"], ["draf", "Belum ditinjau"], ...STATUS_HALAL.map(([v, l]) => [v, l.split(" (")[0]])].map(([v, l]) => (
          <Button key={v} size="sm" variant={saring === v ? "default" : "outline"} onClick={() => setSaring(v)}>
            {l}
          </Button>
        ))}
      </div>
      <Pesan galat={galat ?? data.galat} info={info} />
      <ul className="flex flex-col gap-3">
        {tampil.map((b) => (
          <li key={b.id} className="flex flex-col gap-2 rounded-lg border p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {b.nama} <span className="font-normal text-muted-foreground">· {b.kategori}</span>
              </span>
              <span className="flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">{label(b.halal_status).split(" (")[0]}</span>
                <span className={cn("rounded-full px-2 py-0.5", b.halal_tinjauan === "belum_ditinjau" ? "bg-kuning/30 text-[#6B4E00]" : "bg-hijau/10 text-hijau")}>
                  {TINJAUAN_HALAL.find(([k]) => k === b.halal_tinjauan)?.[1]}
                </span>
              </span>
            </div>
            {sunting?.id === b.id ? (
              <div className="flex flex-col gap-3">
                <IsianHalal
                  awalan={`h-${b.id}`}
                  status={sunting.halal_status}
                  catatan={sunting.halal_catatan}
                  onStatus={(e) => setSunting({ ...sunting, halal_status: e.target.value })}
                  onCatatan={(e) => setSunting({ ...sunting, halal_catatan: e.target.value })}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={simpan}>Simpan</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSunting(null)}>Batal</Button>
                </div>
              </div>
            ) : (
              <>
                {b.halal_catatan && <p className="text-muted-foreground">{b.halal_catatan}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSunting({ id: b.id, halal_status: b.halal_status, halal_catatan: b.halal_catatan ?? "" })}>
                    Ubah penanda
                  </Button>
                  {bolehTinjau &&
                    TINJAUAN_HALAL.filter(([v]) => v !== b.halal_tinjauan).map(([v, l]) => (
                      <Button key={v} size="sm" variant="ghost" onClick={() => tinjau(b.id, v)}>
                        Tandai {l.toLowerCase()}
                      </Button>
                    ))}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

// ---------- Sumber ----------
export function FormSumber() {
  const sumber = useData<Sumber>(ambilSumber);
  const kosong = { jenis: "jurnal", rujukan: "", tahun: "", doi: "", halaman: "", lisensi: "", catatan: "" };
  const [f, setF] = useState(kosong);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const ubah = (k: keyof typeof kosong) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setInfo(null);
    const doi = f.doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//, "");
    if (f.jenis === "jurnal" && !/^10\.\d{4,9}\/\S+$/.test(doi)) return setGalat("DOI wajib diisi untuk artikel jurnal, formatnya 10.xxxx/....");
    if (f.jenis === "buku" && !f.halaman.trim()) return setGalat("Halaman wajib diisi untuk rujukan buku.");
    const { error } = await supabase().from("sumber").insert({
      kode: `src_${Date.now().toString(36)}`,
      jenis: f.jenis,
      rujukan: f.rujukan.trim(),
      tahun: f.tahun ? Number(f.tahun) : null,
      doi: doi || null,
      halaman: f.halaman || null,
      lisensi: f.lisensi || null,
      catatan: f.catatan || null,
    });
    if (error) return setGalat(error.message);
    setInfo("Sumber disimpan.");
    setF(kosong);
    sumber.segarkan();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
      <Kartu judul="Tambah sumber">
        <form onSubmit={kirim} className="flex flex-col gap-4">
          <Kolom label="Jenis" id="sj">
            <select id="sj" className={pilihKelas} value={f.jenis} onChange={ubah("jenis")}>
              <option value="jurnal">Artikel jurnal</option>
              <option value="buku">Buku (mis. Handbook)</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </Kolom>
          <Kolom label="Rujukan lengkap" id="sr" petunjuk="Penulis, judul, nama jurnal/buku, volume, halaman.">
            <Textarea id="sr" required value={f.rujukan} onChange={ubah("rujukan")} />
          </Kolom>
          <div className="grid gap-4 sm:grid-cols-3">
            <Kolom label="Tahun" id="st"><Input id="st" inputMode="numeric" value={f.tahun} onChange={ubah("tahun")} /></Kolom>
            <Kolom label="DOI" id="sd"><Input id="sd" value={f.doi} onChange={ubah("doi")} placeholder="10.xxxx/..." /></Kolom>
            <Kolom label="Halaman" id="sh"><Input id="sh" value={f.halaman} onChange={ubah("halaman")} /></Kolom>
          </div>
          <Kolom label="Lisensi data" id="sl"><Input id="sl" value={f.lisensi} onChange={ubah("lisensi")} placeholder="mis. dikutip, bukan disalin" /></Kolom>
          <Pesan galat={galat ?? sumber.galat} info={info} />
          <Button type="submit" className="self-start">Simpan sumber</Button>
        </form>
      </Kartu>
      <Kartu judul={`Sumber (${sumber.data.length})`}>
        <ul className="max-h-[640px] divide-y overflow-auto text-sm">
          {sumber.data.map((s) => (
            <li key={s.id} className="py-2">
              <div>{s.rujukan}</div>
              <div className="text-xs text-muted-foreground">
                {s.jenis} · {s.tahun ?? "tahun ?"} · {s.doi ? `DOI ${s.doi}` : s.jenis === "jurnal" ? "DOI belum diisi" : s.halaman ? `hlm. ${s.halaman}` : "halaman belum diisi"}
              </div>
            </li>
          ))}
        </ul>
      </Kartu>
    </div>
  );
}

// ---------- Versi data ----------
export function VersiData() {
  const versi = useData<{ nomor: string; catatan: string | null; dirilis_pada: string }>(() =>
    supabase().from("versi_data").select("nomor, catatan, dirilis_pada").order("dirilis_pada", { ascending: false }),
  );
  const [nomor, setNomor] = useState("");
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  async function rilis(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase().from("versi_data").insert({ nomor, catatan });
    if (error) return setGalat(error.message);
    setNomor("");
    setCatatan("");
    versi.segarkan();
  }

  return (
    <Kartu judul="Versi data">
      <p className="text-sm text-muted-foreground">Setiap hasil skrining mencatat versi data terbaru saat dijalankan. Rilis versi baru setelah sekelompok entri selesai ditinjau.</p>
      <form onSubmit={rilis} className="grid gap-4 sm:grid-cols-[200px_1fr_auto] sm:items-end">
        <Kolom label="Nomor versi" id="vn"><Input id="vn" required value={nomor} onChange={(e) => setNomor(e.target.value)} placeholder="0.2.0" /></Kolom>
        <Kolom label="Catatan perubahan" id="vc"><Input id="vc" value={catatan} onChange={(e) => setCatatan(e.target.value)} /></Kolom>
        <Button type="submit">Rilis versi</Button>
      </form>
      <Pesan galat={galat ?? versi.galat} />
      <ul className="divide-y text-sm">
        {versi.data.map((v) => (
          <li key={v.nomor} className="flex justify-between py-2">
            <span><b>{v.nomor}</b> {v.catatan}</span>
            <span className="text-muted-foreground">{new Date(v.dirilis_pada).toLocaleDateString("id-ID")}</span>
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

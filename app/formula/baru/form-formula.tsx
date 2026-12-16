"use client";

import { ArrowLeft, ArrowRight, Beaker, Box, Scale, CircleAlert, CircleCheck, Droplets, FlaskConical, Info, Layers, Pill, Plus, Sparkles, Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Langkah } from "@/components/langkah";
import { LencanaHalal } from "@/components/halal";
import { PemilihBahan } from "@/components/pemilih-bahan";
import { api } from "@/lib/api";
import { CONTOH_DEMO } from "@/lib/contoh";
import { cekKadarFormula, isiKadar, kadarLazim, SUMBER_KADAR, teksKadarLazim } from "@/lib/kadar-lazim";
import { cekKelengkapan } from "@/lib/kelengkapan";
import { KartuKelengkapan } from "@/components/kelengkapan";
import { KadarLazim } from "@/components/kadar";
import { ambil, simpan } from "@/lib/penyimpanan";
import { labelKategori, type BahanRingkas, type FormulaMasuk, type SifatProses } from "@/lib/tipe";
import { bobotPerBatch, bobotPerSatuan, fmtBobot, fmtJumlah, infoSatuan } from "@/lib/satuan";
import { cn } from "@/lib/utils";
import { MODE_DEMO } from "@/lib/demo";

type Jenis = "zat_aktif" | "eksipien";
type Baris = { kunci: number; bahan: string | null; nama: string; persen: string; jenis: Jenis; mg?: string };
type ModeIsi = "persen" | "mg";

let urut = 0;
const baru = (jenis: Jenis, bahan: string | null = null, nama = "", persen = ""): Baris => ({ kunci: ++urut, bahan, nama, persen, jenis });
const angka = (s: string) => {
  const n = parseFloat(s.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};
const teksAngka = (n: number | null | undefined, maks = 4) =>
  n == null ? "" : n.toLocaleString("id-ID", { useGrouping: false, maximumFractionDigits: maks });
const fmt = (n: number) => n.toLocaleString("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const LANGKAH = [
  { judul: "Informasi formula", ket: "Nama dan bentuk sediaan" },
  { judul: "Zat aktif", ket: "Bahan berkhasiat" },
  { judul: "Eksipien", ket: "Bahan tambahan" },
  { judul: "Periksa", ket: "Lalu jalankan skrining" },
];

const SEDIAAN = [
  { nilai: "tablet", label: "Tablet nonsteril", ikon: Pill, cakupan: true },
  { nilai: "kapsul", label: "Kapsul", ikon: Box, cakupan: false },
  { nilai: "semipadat", label: "Krim / salep", ikon: Layers, cakupan: false },
  { nilai: "cair", label: "Cair oral", ikon: Droplets, cakupan: false },
];

/** Eksipien yang sering dipakai, ditampilkan sebagai tombol cepat per fungsi. */
const EKSIPIEN_UMUM: Record<string, string[]> = {
  Pengisi: ["laktosa_monohidrat", "mcc", "manitol", "dikalsium_fosfat"],
  Pengikat: ["povidon", "hpmc", "pati_pregelatinasi"],
  Penghancur: ["natrium_amilum_glikolat", "kroskarmelosa_na", "krospovidon"],
  "Lubricant/Glidan": ["magnesium_stearat", "talk", "natrium_stearil_fumarat"],
};

export function FormFormula() {
  const router = useRouter();
  const params = useSearchParams();
  const [daftar, setDaftar] = useState<BahanRingkas[]>([]);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [langkah, setLangkah] = useState(0);
  const [nama, setNama] = useState("");
  const [bentuk, setBentuk] = useState("tablet");
  const [baris, setBaris] = useState<Baris[]>([baru("zat_aktif")]);
  const [bobot, setBobot] = useState(""); // bobot 1 satuan sediaan, dalam satuan isian (mg atau g)
  const [batch, setBatch] = useState("");
  const [mode, setMode] = useState<ModeIsi>("persen");
  const [proses, setProses] = useState(false);
  const [sifat, setSifat] = useState<SifatProses>(SIFAT_AWAL);
  const [galat, setGalat] = useState<string | null>(null);
  const [pesanIsi, setPesanIsi] = useState<string[] | null>(null);
  const [pesanTambah, setPesanTambah] = useState<string | null>(null);

  useEffect(() => {
    api.bahan().then((r) => setDaftar(r.bahan)).catch((e: Error) => setGalatMuat(e.message));
  }, []);

  useEffect(() => {
    const dari = params.get("dari");
    if (!dari) return;
    ambil(dari).then((r) => {
      if (!r) return;
      setNama(r.formula.nama);
      setBentuk(r.formula.bentuk_sediaan);
      const u = infoSatuan(r.formula.bentuk_sediaan).unitInput;
      setBobot(teksAngka(r.formula.bobot_satuan_mg == null ? null : u === "g" ? r.formula.bobot_satuan_mg / 1000 : r.formula.bobot_satuan_mg));
      setBatch(r.formula.jumlah_batch == null ? "" : String(r.formula.jumlah_batch));
      setSifat(r.formula.proses ?? SIFAT_AWAL);
      setBaris(
        r.formula.item.map((i, idx) =>
          baru(r.hasil?.item[idx]?.jenis === "zat_aktif" ? "zat_aktif" : "eksipien", i.bahan, i.nama, i.persen == null ? "" : String(i.persen).replace(".", ",")),
        ),
      );
      setLangkah(3);
    });
  }, [params]);

  const peta = useMemo(() => new Map(daftar.map((b) => [b.kode, b])), [daftar]);
  const terisi = baris.filter((b) => b.nama.trim());
  const zat = baris.filter((b) => b.jenis === "zat_aktif");
  const eks = baris.filter((b) => b.jenis === "eksipien");
  const total = terisi.reduce((s, b) => s + (angka(b.persen) ?? 0), 0);
  const zatOk = zat.some((b) => b.nama.trim());
  const satuan = infoSatuan(bentuk);
  const bobotIsi = angka(bobot);
  const bobotMg = bobotIsi && bobotIsi > 0 ? (satuan.unitInput === "g" ? bobotIsi * 1000 : bobotIsi) : null;
  const jumlahBatch = (() => {
    const n = parseInt(batch.replace(/[.\s]/g, ""), 10);
    return Number.isFinite(n) && n > 0 ? n : null;
  })();
  const modeAktif: ModeIsi = bobotMg ? mode : "persen";

  /** Hapus teks mg sementara agar tampilan mg dihitung ulang dari persen. */
  function lepasMg() {
    setBaris((bs) => bs.map((b) => (b.mg === undefined ? b : { ...b, mg: undefined })));
  }
  function gantiMode(m: ModeIsi) {
    lepasMg();
    setMode(m);
  }

  /** Isian jumlah per baris: di mode mg, persen dihitung dari mg dan bobot satuan. */
  function ubahJumlah(kunci: number, teks: string) {
    if (modeAktif === "persen") return ubah(kunci, { persen: teks, mg: undefined });
    const mg = angka(teks);
    ubah(kunci, { mg: teks, persen: mg == null || !bobotMg ? "" : teksAngka((mg / bobotMg) * 100) });
  }
  function nilaiJumlah(b: Baris) {
    if (modeAktif === "persen") return b.persen;
    if (b.mg !== undefined) return b.mg;
    return teksAngka(bobotPerSatuan(angka(b.persen), bobotMg), 3);
  }
  const eksOk = eks.some((b) => b.nama.trim());

  /** Isi kadar eksipien otomatis: kadar lazim untuk kolom kosong (bila isiSaran), lalu pengisi mengambil sisa hingga 100 %. */
  function isiOtomatis(isiSaran: boolean) {
    const h = isiKadar(
      baris.map((b) => ({ kunci: b.kunci, jenis: b.jenis, bahan: b.bahan, nama: b.nama, persen: angka(b.persen) })),
      isiSaran,
    );
    setBaris((bs) => bs.map((b) => (h.persen.has(b.kunci) ? { ...b, persen: teksAngka(h.persen.get(b.kunci)!), mg: undefined } : b)));
    setPesanIsi(h.pesan);
  }

  function ubah(kunci: number, perubahan: Partial<Baris>) {
    setBaris((bs) => bs.map((b) => (b.kunci === kunci ? { ...b, ...perubahan } : b)));
  }
  function tambah(jenis: Jenis, kode: string | null = null) {
    const b = kode ? peta.get(kode) : undefined;
    setBaris((bs) => {
      const kosong = bs.find((x) => x.jenis === jenis && !x.nama.trim());
      if (kosong && b) return bs.map((x) => (x === kosong ? { ...x, bahan: b.kode, nama: b.nama } : x));
      return [...bs, baru(jenis, b?.kode ?? null, b?.nama ?? "")];
    });
  }
  function isiContoh(i: number) {
    const c = CONTOH_DEMO[i];
    setNama(c.nama);
    setBentuk(c.bentuk_sediaan);
    setBobot(String(c.bobot_satuan_mg));
    setBatch(String(c.jumlah_batch));
    setSifat(c.proses ?? SIFAT_AWAL);
    setBaris(c.item.map((it) => baru(it.jenis, it.bahan, it.nama, String(it.persen).replace(".", ","))));
    setLangkah(3);
  }

  async function jalankan() {
    setGalat(null);
    if (terisi.length < 2) return setGalat("Isi minimal satu zat aktif dan satu eksipien.");
    const formula: FormulaMasuk = {
      nama: nama.trim() || "Formula tanpa nama",
      bentuk_sediaan: bentuk,
      bobot_satuan_mg: bobotMg,
      jumlah_batch: jumlahBatch,
      proses: bentuk === "tablet" ? sifat : null,
      // zat aktif selalu di urutan pertama agar matriks mudah dibaca
      item: [...terisi.filter((b) => b.jenis === "zat_aktif"), ...terisi.filter((b) => b.jenis === "eksipien")].map((b) => ({
        bahan: b.bahan,
        nama: b.nama.trim(),
        persen: angka(b.persen),
      })),
    };
    setProses(true);
    try {
      const hasil = await api.skrining(formula);
      const id = await simpan(formula, hasil);
      router.push(`/hasil/${id}`);
    } catch (e) {
      setGalat((e as Error).message);
      setProses(false);
    }
  }

  const bolehLanjut = [true, zatOk, eksOk, true][langkah];
  const periksa = [...zat, ...eks].filter((b) => b.nama.trim());
  const cekPeriksa = cekKadarFormula(periksa.map((b) => ({ jenis: b.jenis, kode: b.bahan, persen: angka(b.persen) })));
  const kelengkapan =
    bentuk === "tablet"
      ? cekKelengkapan(periksa.map((b) => ({ jenis: b.jenis, kode: b.bahan, nama: b.nama, kategori: b.bahan ? peta.get(b.bahan)?.kategori : null, persen: angka(b.persen) })))
      : null;

  /** Tambah eksipien dari cek kelengkapan: isi kadar lazimnya, lalu pengisi mengambil sisa agar total tetap 100 %. */
  function tambahDariCek(kode: string) {
    const b = peta.get(kode);
    if (!b) return;
    const saran = kadarLazim(kode)?.saran;
    const daftarBaru = [...baris, baru("eksipien", b.kode, b.nama, saran == null ? "" : teksAngka(saran))];
    const h = isiKadar(
      daftarBaru.map((x) => ({ kunci: x.kunci, jenis: x.jenis, bahan: x.bahan, nama: x.nama, persen: angka(x.persen) })),
      false,
    );
    setBaris(daftarBaru.map((x) => (h.persen.has(x.kunci) ? { ...x, persen: teksAngka(h.persen.get(x.kunci)!), mg: undefined } : x)));
    const pengisi = h.pesan.find((p) => p.startsWith("Pengisi mengambil sisa"));
    setPesanTambah(`${b.nama.split(" (")[0]} ditambahkan${saran == null ? "" : ` ${teksAngka(saran)} % (kadar lazim)`}.${pengisi ? ` ${pengisi}` : " Sesuaikan jumlahnya bila perlu."}`);
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-7">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Skrining formula baru</h1>
        <p className="text-muted-foreground">Isi formula langkah demi langkah. Sistem akan memeriksa setiap pasangan bahan terhadap basis bukti.</p>
      </div>

      <div className="rounded-2xl border bg-card px-4 py-3">
        <Langkah daftar={LANGKAH} aktif={langkah} onPilih={setLangkah} bolehKe={(i) => i <= 1 || (i === 2 && zatOk) || (i === 3 && zatOk && eksOk)} />
      </div>

      {galatMuat && (
        <p role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          <CircleAlert className="size-4" /> Daftar bahan gagal dimuat ({galatMuat}). Pastikan server FastAPI berjalan dengan <code>npm run dev</code>.
        </p>
      )}

      <div className="flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-6 rounded-2xl border bg-card p-6 sm:p-8">
          {langkah === 0 && (
            <>
              <Judul ikon={FlaskConical} judul="Informasi formula" ket="Beri nama agar mudah ditemukan di riwayat, lalu pilih bentuk sediaan." />
              <div className="flex flex-col gap-2">
                <Label htmlFor="nama-formula">Nama formula</Label>
                <Input id="nama-formula" value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Contoh: Tablet amlodipin 5 mg" className="h-12 text-base" />
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-medium">Bentuk sediaan</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SEDIAAN.map((s) => (
                    <label
                      key={s.nilai}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border-2 p-4 transition-colors has-focus-visible:ring-4 has-focus-visible:ring-primary/20",
                        bentuk === s.nilai ? "border-primary bg-secondary/60" : "border-border hover:border-primary/40",
                      )}
                    >
                      <input type="radio" name="bentuk" value={s.nilai} checked={bentuk === s.nilai} onChange={() => setBentuk(s.nilai)} className="sr-only" />
                      <span className={cn("flex size-10 items-center justify-center rounded-lg", bentuk === s.nilai ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        <s.ikon className="size-5" />
                      </span>
                      <span className="flex flex-col">
                        <span className="font-semibold">{s.label}</span>
                        <span className={cn("text-xs", s.cakupan ? "text-hijau" : "text-muted-foreground")}>
                          {s.cakupan ? "Didukung basis data" : "Belum didukung, hasil akan abu-abu"}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-1 flex items-center gap-2 text-sm font-medium">
                  <Scale className="size-4 text-primary" /> Bobot dan ukuran batch <span className="font-normal text-muted-foreground">(opsional)</span>
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="bobot-satuan">{satuan.labelBobot}</Label>
                    <div className="relative">
                      <Input
                        id="bobot-satuan"
                        inputMode="decimal"
                        value={bobot}
                        onChange={(e) => {
                          setBobot(e.target.value);
                          lepasMg();
                        }}
                        placeholder={satuan.unitInput === "mg" ? "Contoh: 200" : "Contoh: 15"}
                        className="h-12 pr-12 text-right text-base tabular-nums"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{satuan.unitInput}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="jumlah-batch">Jumlah per batch</Label>
                    <div className="relative">
                      <Input
                        id="jumlah-batch"
                        inputMode="numeric"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        placeholder="Contoh: 10000"
                        className="h-12 pr-20 text-right text-base tabular-nums"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{satuan.satuan}</span>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {bobotMg && jumlahBatch
                    ? `Bobot total satu batch: ${fmtBobot(bobotMg * jumlahBatch)} (${fmtJumlah(jumlahBatch)} ${satuan.satuan} × ${fmtBobot(bobotMg)}).`
                    : `Isi agar sistem menghitung bobot tiap bahan per ${satuan.satuan} dan per batch. Skrining tetap bisa dijalankan tanpa isian ini.`}
                </p>
              </fieldset>
              <div className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles className="size-4 text-primary" /> Baru pertama kali? Coba formula contoh
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CONTOH_DEMO.map((c, i) => (
                    <button
                      key={c.nama}
                      type="button"
                      onClick={() => isiContoh(i)}
                      className="flex flex-col items-start gap-1 rounded-lg border bg-card p-3 text-left hover:border-primary hover:shadow-sm"
                    >
                      <span className="font-semibold text-primary">{c.nama}</span>
                      <span className="text-xs text-muted-foreground">{c.item.map((x) => x.nama.split(" (")[0]).join(", ")}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {langkah === 1 && (
            <>
              <Judul
                ikon={Pill}
                judul="Zat aktif"
                ket="Zat aktif adalah bahan berkhasiat obat, misalnya amlodipin atau parasetamol. Sebagian besar formula hanya punya satu."
              />
              <DaftarBaris
                jenis="zat_aktif"
                baris={zat}
                daftar={daftar}
                peta={peta}
                ubah={ubah}
                hapus={(k) => setBaris((bs) => bs.filter((x) => x.kunci !== k))}
                mode={modeAktif}
                setMode={gantiMode}
                bobotMg={bobotMg}
                jumlahBatch={jumlahBatch}
                satuan={satuan.satuan}
                nilaiJumlah={nilaiJumlah}
                ubahJumlah={ubahJumlah}
                keInfo={() => setLangkah(0)}
              />
              <Button variant="outline" className="self-start border-dashed border-primary/50 text-primary" onClick={() => tambah("zat_aktif")}>
                <Plus /> Tambah zat aktif lain
              </Button>
              {bentuk === "tablet" && <IsianSifat sifat={sifat} ubah={(x) => setSifat((s) => ({ ...s, ...x }))} />}
            </>
          )}

          {langkah === 2 && (
            <>
              <Judul
                ikon={Beaker}
                judul="Eksipien"
                ket="Eksipien adalah bahan tambahan tanpa khasiat obat, seperti pengisi, pengikat, penghancur, dan lubricant/glidan."
              />
              <DaftarBaris
                jenis="eksipien"
                baris={eks}
                daftar={daftar}
                peta={peta}
                ubah={ubah}
                hapus={(k) => setBaris((bs) => bs.filter((x) => x.kunci !== k))}
                mode={modeAktif}
                setMode={gantiMode}
                bobotMg={bobotMg}
                jumlahBatch={jumlahBatch}
                satuan={satuan.satuan}
                nilaiJumlah={nilaiJumlah}
                ubahJumlah={ubahJumlah}
                keInfo={() => setLangkah(0)}
                isiOtomatis={isiOtomatis}
                pesanIsi={pesanIsi}
              />
              <Button variant="outline" className="self-start border-dashed border-primary/50 text-primary" onClick={() => tambah("eksipien")}>
                <Plus /> Tambah eksipien
              </Button>
              <div className="flex flex-col gap-3 rounded-xl bg-muted/60 p-4">
                <p className="text-sm font-semibold">Tambah cepat eksipien yang umum dipakai</p>
                {Object.entries(EKSIPIEN_UMUM).map(([fungsi, kode]) => (
                  <div key={fungsi} className="flex flex-wrap items-center gap-2">
                    <span className="w-28 text-xs font-medium text-muted-foreground">{fungsi}</span>
                    {kode
                      .map((k) => peta.get(k))
                      .filter((b): b is BahanRingkas => Boolean(b))
                      .map((b) => {
                        const sudah = baris.some((x) => x.bahan === b.kode);
                        return (
                          <button
                            key={b.kode}
                            type="button"
                            disabled={sudah}
                            onClick={() => tambah("eksipien", b.kode)}
                            className="rounded-full border bg-card px-3 py-1 text-sm hover:border-primary hover:text-primary disabled:opacity-40"
                          >
                            {sudah ? "✓ " : "+ "}
                            {b.nama.split(" (")[0]}
                          </button>
                        );
                      })}
                  </div>
                ))}
              </div>
            </>
          )}

          {langkah === 3 && (
            <>
              <Judul ikon={CircleCheck} judul="Periksa formula" ket="Pastikan isi formula sudah benar sebelum menjalankan skrining." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Ringkas label="Nama formula" nilai={nama.trim() || "Formula tanpa nama"} onUbah={() => setLangkah(0)} />
                <Ringkas label="Bentuk sediaan" nilai={SEDIAAN.find((s) => s.nilai === bentuk)?.label ?? bentuk} onUbah={() => setLangkah(0)} />
                {bentuk === "tablet" && <Ringkas label="Sifat zat aktif" nilai={ringkasSifat(sifat)} onUbah={() => setLangkah(1)} />}
                <Ringkas label={satuan.labelBobot} nilai={bobotMg ? fmtBobot(bobotMg) : "Belum diisi"} onUbah={() => setLangkah(0)} />
                <Ringkas
                  label="Ukuran batch"
                  nilai={jumlahBatch ? `${fmtJumlah(jumlahBatch)} ${satuan.satuan}${bobotMg ? ` · ${fmtBobot(bobotMg * jumlahBatch)}` : ""}` : "Belum diisi"}
                  onUbah={() => setLangkah(0)}
                />
              </div>
              {kelengkapan && (
                <KartuKelengkapan
                  hasil={kelengkapan}
                  namaBahan={(k) => peta.get(k)?.nama.split(" (")[0]}
                  sudahAda={(k) => baris.some((x) => x.bahan === k)}
                  onTambah={tambahDariCek}
                  className={kelengkapan.jumlahPerhatian ? "border-[#F3E2AE] bg-[#FFFBF0]" : "bg-card"}
                />
              )}
              {pesanTambah && (
                <p role="status" className="rounded-lg bg-secondary/60 px-3 py-2 text-sm text-secondary-foreground">
                  {pesanTambah}
                </p>
              )}
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/70 text-left text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-semibold">Bahan</th>
                      <th scope="col" className="px-4 py-2.5 font-semibold">Peran</th>
                      <th scope="col" className="px-4 py-2.5 text-right font-semibold">%</th>
                      {bentuk === "tablet" && <th scope="col" className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">Kadar lazim</th>}
                      {bobotMg && <th scope="col" className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">Per {satuan.satuan}</th>}
                      {bobotMg && jumlahBatch && <th scope="col" className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">Per batch</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {periksa.map((b, idx) => (
                      <tr key={b.kunci} className="border-t">
                        <td className="px-4 py-2.5">
                          <span className="font-medium">{b.nama}</span>
                          {!b.bahan && <span className="ml-2 rounded-full bg-abu/50 px-2 py-0.5 text-xs">tidak ada di basis data</span>}
                        </td>
                        <td className="px-4 py-2.5">
                          <Peran jenis={b.jenis} fungsi={b.bahan ? labelKategori(peta.get(b.bahan)?.kategori, b.bahan) : undefined} />
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{angka(b.persen) == null ? "–" : `${fmt(angka(b.persen)!)} %`}</td>
                        {bentuk === "tablet" && (
                          <td className="px-4 py-2.5 text-right">
                            <KadarLazim cek={cekPeriksa[idx]} />
                          </td>
                        )}
                        {bobotMg && <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{teksBobot(bobotPerSatuan(angka(b.persen), bobotMg))}</td>}
                        {bobotMg && jumlahBatch && (
                          <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{teksBobot(bobotPerBatch(angka(b.persen), bobotMg, jumlahBatch))}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t bg-muted/40 font-semibold">
                      <td className="px-4 py-2.5" colSpan={2}>Total</td>
                      <td className={cn("px-4 py-2.5 text-right whitespace-nowrap tabular-nums", Math.abs(total - 100) <= 0.5 ? "text-hijau" : "text-[#8A5A00]")}>{fmt(total)} %</td>
                      {bentuk === "tablet" && <td />}
                      {bobotMg && <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{teksBobot(bobotPerSatuan(total, bobotMg))}</td>}
                      {bobotMg && jumlahBatch && <td className="px-4 py-2.5 text-right whitespace-nowrap tabular-nums">{teksBobot(bobotPerBatch(total, bobotMg, jumlahBatch))}</td>}
                    </tr>
                  </tfoot>
                </table>
              </div>
              {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            {langkah > 0 ? (
              <Button variant="ghost" size="lg" onClick={() => setLangkah(langkah - 1)}>
                <ArrowLeft /> Kembali
              </Button>
            ) : (
              <span />
            )}
            {langkah < 3 ? (
              <div className="flex items-center gap-3">
                {!bolehLanjut && <span className="text-sm text-muted-foreground">{langkah === 1 ? "Isi minimal satu zat aktif" : "Isi minimal satu eksipien"}</span>}
                <Button size="lg" className="h-12 px-6 text-base" disabled={!bolehLanjut} onClick={() => setLangkah(langkah + 1)}>
                  Lanjut <ArrowRight />
                </Button>
              </div>
            ) : (
              <Button size="lg" className="h-12 px-8 text-base font-semibold" onClick={jalankan} disabled={proses}>
                {proses ? "Menjalankan skrining…" : "Jalankan skrining"} {!proses && <ArrowRight />}
              </Button>
            )}
          </div>
        </section>

        <Samping baris={terisi} peta={peta} total={total} bentuk={bentuk} bobotMg={bobotMg} jumlahBatch={jumlahBatch} satuan={satuan.satuan} />
      </div>
    </main>
  );
}

const teksBobot = (mg: number | null) => (mg == null ? "–" : fmtBobot(mg));

const SIFAT_AWAL: SifatProses = { tahan_panas: "tidak_tahu", tahan_lembap: "tidak_tahu", sifat_alir: "tidak_tahu" };

const OPSI_SIFAT: { kunci: keyof SifatProses; judul: string; bantuan: string; opsi: { nilai: string; label: string }[] }[] = [
  {
    kunci: "tahan_panas",
    judul: "Tahan panas?",
    bantuan: "Misalnya stabil saat pengeringan granul di oven 50–60 °C.",
    opsi: [
      { nilai: "ya", label: "Ya" },
      { nilai: "tidak", label: "Tidak" },
      { nilai: "tidak_tahu", label: "Belum tahu" },
    ],
  },
  {
    kunci: "tahan_lembap",
    judul: "Tahan lembap?",
    bantuan: "Tidak terurai atau berubah saat terkena cairan pengikat atau air.",
    opsi: [
      { nilai: "ya", label: "Ya" },
      { nilai: "tidak", label: "Tidak" },
      { nilai: "tidak_tahu", label: "Belum tahu" },
    ],
  },
  {
    kunci: "sifat_alir",
    judul: "Sifat alir serbuk",
    bantuan: "Menurut USP bab 1174: baik bila Indeks Carr paling tinggi 15 (Rasio Hausner paling tinggi 1,18); cukup bila 16–20 (1,19–1,25); buruk bila lebih dari 20 (lebih dari 1,25).",
    opsi: [
      { nilai: "baik", label: "Baik" },
      { nilai: "cukup", label: "Cukup" },
      { nilai: "buruk", label: "Buruk" },
      { nilai: "tidak_tahu", label: "Belum diuji" },
    ],
  },
];

function ringkasSifat(s: SifatProses) {
  const t = (v: string, ya: string, tidak: string) => (v === "ya" ? ya : v === "tidak" ? tidak : null);
  const bagian = [
    t(s.tahan_panas, "tahan panas", "tidak tahan panas"),
    t(s.tahan_lembap, "tahan lembap", "tidak tahan lembap"),
    s.sifat_alir === "tidak_tahu" ? null : `sifat alir ${s.sifat_alir}`,
  ].filter(Boolean);
  return bagian.length ? bagian.join(", ") : "Belum diisi";
}

function IsianSifat({ sifat, ubah }: { sifat: SifatProses; ubah: (x: Partial<SifatProses>) => void }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <div>
        <p className="font-semibold">Sifat zat aktif untuk rencana produksi (opsional)</p>
        <p className="text-sm text-muted-foreground">
          Dipakai untuk menyarankan metode pembuatan tablet: kempa langsung, granulasi basah, atau granulasi kering. Pilih “Belum tahu” bila datanya belum ada.
        </p>
      </div>
      {OPSI_SIFAT.map((o) => (
        <fieldset key={o.kunci} className="flex flex-col gap-1.5">
          <legend className="text-sm font-medium">{o.judul}</legend>
          <div className="flex flex-wrap gap-2">
            {o.opsi.map((p) => {
              const aktif = sifat[o.kunci] === p.nilai;
              return (
                <button
                  key={p.nilai}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => ubah({ [o.kunci]: p.nilai } as Partial<SifatProses>)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm transition-colors",
                    aktif ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary hover:text-primary",
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{o.bantuan}</p>
        </fieldset>
      ))}
    </div>
  );
}

function Judul({ ikon: Ikon, judul, ket }: { ikon: React.ElementType; judul: string; ket: string }) {
  return (
    <div className="flex gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
        <Ikon className="size-6" />
      </span>
      <div>
        <h2 className="text-xl font-bold">{judul}</h2>
        <p className="text-muted-foreground">{ket}</p>
      </div>
    </div>
  );
}

function Peran({ jenis, fungsi }: { jenis: Jenis; fungsi?: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", jenis === "zat_aktif" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
        {jenis === "zat_aktif" ? "Zat aktif" : "Eksipien"}
      </span>
      {fungsi && <span className="text-xs text-muted-foreground">{fungsi}</span>}
    </span>
  );
}

function Ringkas({ label, nilai, onUbah }: { label: string; nilai: string; onUbah: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border p-4">
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-semibold">{nilai}</div>
      </div>
      <Button variant="ghost" size="sm" className="text-primary" onClick={onUbah}>
        Ubah
      </Button>
    </div>
  );
}

function DaftarBaris({
  jenis,
  baris,
  daftar,
  peta,
  ubah,
  hapus,
  mode,
  setMode,
  bobotMg,
  jumlahBatch,
  satuan,
  nilaiJumlah,
  ubahJumlah,
  keInfo,
  isiOtomatis,
  pesanIsi,
}: {
  jenis: Jenis;
  baris: Baris[];
  daftar: BahanRingkas[];
  peta: Map<string, BahanRingkas>;
  ubah: (k: number, p: Partial<Baris>) => void;
  hapus: (k: number) => void;
  mode: ModeIsi;
  setMode: (m: ModeIsi) => void;
  bobotMg: number | null;
  jumlahBatch: number | null;
  satuan: string;
  nilaiJumlah: (b: Baris) => string;
  ubahJumlah: (k: number, teks: string) => void;
  keInfo: () => void;
  isiOtomatis?: (isiSaran: boolean) => void;
  pesanIsi?: string[] | null;
}) {
  const label = jenis === "zat_aktif" ? "Zat aktif" : "Eksipien";
  const unit = mode === "mg" ? "mg" : "%";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-3">
        <div className="text-sm">
          <span className="font-medium">Isi jumlah dalam</span>
          {!bobotMg && (
            <span className="ml-2 text-xs text-muted-foreground">
              Untuk mengisi dalam mg,{" "}
              <button type="button" onClick={keInfo} className="font-medium text-primary underline-offset-2 hover:underline">
                isi bobot 1 {satuan} dulu
              </button>
              .
            </span>
          )}
        </div>
        <div role="radiogroup" aria-label="Satuan isian jumlah" className="inline-flex rounded-lg border bg-card p-1 text-sm">
          {(["persen", "mg"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              disabled={m === "mg" && !bobotMg}
              onClick={() => setMode(m)}
              className={cn(
                "rounded-md px-3 py-1.5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m === "persen" ? "% b/b" : `mg per ${satuan}`}
            </button>
          ))}
        </div>
      </div>
      {isiOtomatis && (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-secondary/40 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={() => isiOtomatis(true)} disabled={!baris.some((b) => b.nama.trim())}>
              <Sparkles /> Isi kadar lazim
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => isiOtomatis(false)} disabled={!baris.some((b) => b.nama.trim())}>
              <Scale /> Pengisi ambil sisa
            </Button>
            <span className="text-xs font-medium text-[#8A5A00]">Saran awal, sesuaikan dengan formula.</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Kolom yang masih kosong diisi kadar lazim per fungsi{MODE_DEMO ? "" : " (draf, menunggu verifikasi tim)"}, kolom yang sudah terisi tidak diubah. Pengisi lalu mengambil sisa agar total
            100 %; bila ada lebih dari satu pengisi, sisanya dibagi menurut perbandingan (mis. laktosa : MCC = 2 : 1).
          </p>
          {pesanIsi && pesanIsi.length > 0 && (
            <ul role="status" className="flex flex-col gap-0.5 border-t border-primary/15 pt-2 text-xs text-secondary-foreground">
              {pesanIsi.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-muted-foreground">Acuan: {SUMBER_KADAR}</p>
        </div>
      )}
      <div className="hidden grid-cols-[1fr_150px_40px] gap-3 px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:grid">
        <span>Nama {label.toLowerCase()}</span>
        <span>{mode === "mg" ? `Jumlah (mg/${satuan})` : "Jumlah (% b/b)"}</span>
        <span />
      </div>
      {baris.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Belum ada {label.toLowerCase()}.</p>}
      {baris.map((b, i) => {
        const info = b.bahan ? peta.get(b.bahan) : undefined;
        return (
          <div key={b.kunci} className="flex flex-col gap-2 rounded-xl border bg-card p-3 sm:p-4">
            <div className="grid grid-cols-[1fr_auto] items-start gap-3 sm:grid-cols-[1fr_150px_40px]">
              <div className="col-span-2 sm:col-span-1">
                <PemilihBahan daftar={daftar} jenis={jenis} nama={b.nama} kode={b.bahan} label={`${label} ${i + 1}`} onPilih={(kode, n) => ubah(b.kunci, { bahan: kode, nama: n })} />
              </div>
              <div className="relative">
                <Input
                  aria-label={`Jumlah ${b.nama || label} dalam ${mode === "mg" ? "mg" : "persen"}`}
                  inputMode="decimal"
                  value={nilaiJumlah(b)}
                  onChange={(e) => ubahJumlah(b.kunci, e.target.value)}
                  className="h-11 pr-11 text-right tabular-nums"
                  placeholder="0"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{unit}</span>
              </div>
              <Button variant="ghost" size="icon" className="size-11 text-muted-foreground hover:text-destructive" aria-label={`Hapus ${b.nama || "baris"}`} onClick={() => hapus(b.kunci)}>
                <Trash2 />
              </Button>
            </div>
            {bobotMg && angka(b.persen) != null && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 rounded-lg bg-secondary/50 px-3 py-1.5 text-xs tabular-nums text-secondary-foreground">
                {mode === "mg" ? <span>= {fmt(angka(b.persen)!)} % b/b</span> : <span>= {fmtBobot(bobotPerSatuan(angka(b.persen), bobotMg)!)} per {satuan}</span>}
                {jumlahBatch && (
                  <span>
                    {fmtBobot(bobotPerBatch(angka(b.persen), bobotMg, jumlahBatch)!)} per batch ({fmtJumlah(jumlahBatch)} {satuan})
                  </span>
                )}
              </div>
            )}
            {b.nama.trim() && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {info ? (
                  <>
                    <span className="inline-flex items-center gap-1 text-hijau">
                      <CircleCheck className="size-3.5" /> Ada di basis data
                    </span>
                    <span className="text-muted-foreground">· {jenis === "zat_aktif" ? "Kelas terapi" : "Fungsi"}: {labelKategori(info.kategori, info.kode)}</span>
                    {jenis === "eksipien" && teksKadarLazim(info.kode) && <span className="text-muted-foreground">· {teksKadarLazim(info.kode)}</span>}
                    {info.jenis !== jenis && (
                      <span className="text-[#8A5A00]">· tercatat sebagai {info.jenis === "zat_aktif" ? "zat aktif" : "eksipien"}</span>
                    )}
                    {info.jenis === "eksipien" && info.halal_status && (
                      <>
                        <LencanaHalal status={info.halal_status} />
                        {info.halal_status === "titik_kritis" && (
                          <span className="text-muted-foreground">Pastikan sertifikat halal pemasok. Alternatif nabati/sintetis muncul di hasil.</span>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#8A5A00]">
                    <Info className="size-3.5" /> Tidak ada di basis data. Pasangannya akan berstatus abu-abu (data belum memadai).
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
      <p className="text-xs text-muted-foreground">
        {mode === "mg"
          ? `Jumlah ditulis dalam mg per ${satuan}. Persennya dihitung dari bobot 1 ${satuan} (${fmtBobot(bobotMg ?? 0)}), dan jumlah seluruh bahan sebaiknya sama dengan bobot itu.`
          : `Jumlah ditulis sebagai persen berat terhadap bobot total 1 ${satuan}. Seluruh bahan sebaiknya berjumlah 100 %.`}
      </p>
    </div>
  );
}

const WARNA_BATANG = ["#1D5FD1", "#4C86E8", "#7FA8EF", "#9AB4D8", "#B7C6DB", "#CCD6E3", "#DCE2EA"];

function Samping({
  baris,
  peta,
  total,
  bentuk,
  bobotMg,
  jumlahBatch,
  satuan,
}: {
  baris: Baris[];
  peta: Map<string, BahanRingkas>;
  total: number;
  bentuk: string;
  bobotMg: number | null;
  jumlahBatch: number | null;
  satuan: string;
}) {
  const urut = [...baris].sort((a, b) => (a.jenis === b.jenis ? 0 : a.jenis === "zat_aktif" ? -1 : 1));
  const sisa = 100 - total;
  const dikenali = baris.filter((b) => b.bahan).length;
  const pas = Math.abs(sisa) <= 0.5;
  return (
    <aside className="sticky top-4 flex flex-[1_1_300px] flex-col gap-5 rounded-2xl border bg-card p-6" aria-live="polite">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold">Komposisi</h2>
        <span className={cn("text-sm font-semibold tabular-nums", pas ? "text-hijau" : "text-foreground")}>{fmt(total)} / 100 %</span>
      </div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted" role="img" aria-label={`Total komposisi ${fmt(total)} persen`}>
        {urut.map((b, i) => {
          const p = angka(b.persen) ?? 0;
          return p > 0 ? <span key={b.kunci} style={{ width: `${Math.min(p, 100)}%`, background: WARNA_BATANG[Math.min(i, WARNA_BATANG.length - 1)] }} title={`${b.nama}: ${fmt(p)} %`} /> : null;
        })}
      </div>
      <p className={cn("text-sm", pas ? "text-hijau" : "text-muted-foreground")}>
        {baris.length === 0 ? "Belum ada bahan." : pas ? "Total sudah 100 %." : sisa > 0 ? `Kurang ${fmt(sisa)} % lagi untuk mencapai 100 %.` : `Lebih ${fmt(-sisa)} % dari 100 %.`}
      </p>
      {urut.length > 0 && (
        <ul className="flex flex-col gap-2 text-sm">
          {urut.map((b, i) => (
            <li key={b.kunci} className="flex items-center gap-2">
              <span className="size-3 shrink-0 rounded-sm" style={{ background: WARNA_BATANG[Math.min(i, WARNA_BATANG.length - 1)] }} />
              <span className="min-w-0 flex-1 truncate">
                {b.nama}
                <span className="ml-1 text-xs text-muted-foreground">{b.jenis === "zat_aktif" ? "zat aktif" : b.bahan ? labelKategori(peta.get(b.bahan)?.kategori, b.bahan).toLowerCase() : "eksipien"}</span>
              </span>
              <span className="text-right tabular-nums text-muted-foreground">
                {angka(b.persen) == null ? "–" : `${fmt(angka(b.persen)!)} %`}
                {bobotMg && angka(b.persen) != null && <span className="block text-xs">{fmtBobot(bobotPerSatuan(angka(b.persen), bobotMg)!)}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {(bobotMg || jumlahBatch) && (
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-muted/60 p-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Bobot 1 {satuan}</dt>
            <dd className="font-semibold tabular-nums">{bobotMg ? fmtBobot(bobotMg) : "–"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Batch</dt>
            <dd className="font-semibold tabular-nums">
              {jumlahBatch ? `${fmtJumlah(jumlahBatch)} ${satuan}` : "–"}
              {bobotMg && jumlahBatch && <span className="block text-xs font-normal text-muted-foreground">{fmtBobot(bobotMg * jumlahBatch)}</span>}
            </dd>
          </div>
        </dl>
      )}
      <div className="flex flex-col gap-2 border-t pt-4 text-sm">
        <Cek ok={bentuk === "tablet"}>{bentuk === "tablet" ? "Bentuk sediaan didukung" : "Bentuk sediaan belum didukung"}</Cek>
        <Cek ok={baris.some((b) => b.jenis === "zat_aktif")}>{baris.some((b) => b.jenis === "zat_aktif") ? "Zat aktif sudah diisi" : "Zat aktif belum diisi"}</Cek>
        {baris.length > 0 && (
          <Cek ok={dikenali === baris.length}>
            {dikenali} dari {baris.length} bahan ada di basis data
          </Cek>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Formula Anda bersifat privat dan tidak dipakai melatih model tanpa izin.</p>
    </aside>
  );
}

function Cek({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("flex items-center gap-2", ok ? "text-hijau" : "text-[#8A5A00]")}>
      {ok ? <CircleCheck className="size-4" /> : <CircleAlert className="size-4" />}
      {children}
    </div>
  );
}

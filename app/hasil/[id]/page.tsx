"use client";

import { BookOpen, ChevronRight, CircleAlert, ClipboardCheck, Factory, FlaskConical, HelpCircle, Leaf, Lightbulb, ListChecks, Pencil, Replace, TestTube } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IKON, LABEL, LencanaStatus, WARNA } from "@/components/status";
import { LABEL_HALAL, LencanaHalal, URUTAN_HALAL } from "@/components/halal";
import { TombolPdf } from "@/components/tombol-pdf";
import { BagianProduksi } from "@/components/rencana-produksi";
import { api } from "@/lib/api";
import { cekKadarFormula } from "@/lib/kadar-lazim";
import { cekKelengkapan } from "@/lib/kelengkapan";
import { KartuKelengkapan } from "@/components/kelengkapan";
import { ambil } from "@/lib/penyimpanan";
import { labelKategori, labelSediaan, type ItemHalal, type Pasangan, type PenandaHalal, type Rekaman, type Status } from "@/lib/tipe";
import { bobotPerBatch, bobotPerSatuan, fmtBobot, infoSatuan, teksUkuran } from "@/lib/satuan";
import { cn } from "@/lib/utils";
import { MODE_DEMO, versiData } from "@/lib/demo";

const kunci = (a: string, b: string) => `${a}\u0000${b}`;
const pct = (n: number | null) => (n == null ? "–" : `${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })} %`);
const pendek = (s: string) => s.split(" (")[0];
const URUTAN: Status[] = ["merah", "kuning", "abu", "hijau"];
const PENJELASAN: Record<Status, string> = {
  merah: "Ada bukti kuat risiko interaksi. Pertimbangkan mengganti bahan.",
  kuning: "Bukti terbatas atau hanya dari gugus reaktif. Perlu ditinjau dan diuji.",
  abu: "Bahan atau bentuk sediaan belum ada di basis data.",
  hijau: "Tidak ditemukan indikasi risiko pada sumber yang tersedia.",
};

export default function HalamanHasil() {
  const { id } = useParams<{ id: string }>();
  const [rek, setRek] = useState<Rekaman | null | undefined>(undefined);
  const [galat, setGalat] = useState<string | null>(null);
  const [pilihan, setPilihan] = useState<Pasangan | null>(null);
  const [saring, setSaring] = useState<Status | null>(null);

  useEffect(() => {
    ambil(id).then(setRek).catch((e: Error) => setGalat(e.message));
  }, [id]);

  const hasil = rek?.hasil;
  const peta = useMemo(() => {
    const m = new Map<string, Pasangan>();
    hasil?.pasangan.forEach((p) => {
      m.set(kunci(p.a, p.b), p);
      m.set(kunci(p.b, p.a), p);
    });
    return m;
  }, [hasil]);

  if (galat) return <Pesan>Hasil gagal dimuat: {galat}</Pesan>;
  if (rek === undefined) return <Pesan>Memuat hasil…</Pesan>;
  if (!rek || !hasil) return <Pesan>Hasil tidak ditemukan, atau Anda tidak punya akses ke formula ini.</Pesan>;

  const item = hasil.item;
  const cekItem = rek.bentuk_sediaan === "tablet" ? cekKadarFormula(item) : null;
  const kelengkapan = rek.bentuk_sediaan === "tablet" ? cekKelengkapan(item) : null;
  const terpilih = pilihan ?? hasil.pasangan[0];
  const perhatian = hasil.pasangan.filter((p) => p.status !== "hijau");
  const tampil = saring ? hasil.pasangan.filter((p) => p.status === saring) : perhatian;
  const tanggal = new Date(rek.dibuat_pada).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  // hasil lama tanpa bobot tetap tampil seperti biasa
  const bobotMg = rek.formula.bobot_satuan_mg ?? hasil.bobot_satuan_mg ?? null;
  const jumlahBatch = rek.formula.jumlah_batch ?? hasil.jumlah_batch ?? null;
  const { satuan } = infoSatuan(rek.bentuk_sediaan);
  const ukuran = teksUkuran(rek.bentuk_sediaan, bobotMg, jumlahBatch);

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Hasil skrining · {tanggal} · versi data {versiData(hasil.versi_data)}
          </p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {rek.nama} <span className="text-lg font-medium text-muted-foreground">versi {rek.versi}</span>
          </h1>
          <p className="text-muted-foreground">
            {labelSediaan(rek.bentuk_sediaan)} · {item.length} bahan · {hasil.pasangan.length} pasangan diperiksa
          </p>
          {ukuran && <p className="text-sm text-muted-foreground">{ukuran}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="lg" className="border-primary text-primary">
            <Link href={`/formula/baru?dari=${rek.id}`}>
              <Pencil /> Ubah formula
            </Link>
          </Button>
          <TombolPdf rek={rek} ringkas />
        </div>
      </header>

      <section aria-label="Ringkasan status" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {URUTAN.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSaring(saring === s ? null : s)}
            aria-pressed={saring === s}
            className={cn(
              "flex flex-col gap-1 rounded-2xl border-2 bg-card p-4 text-left transition-shadow hover:shadow-md",
              saring === s ? "border-foreground/70" : "border-transparent",
            )}
          >
            <span className="flex items-center justify-between">
              <span className={cn("flex size-9 items-center justify-center rounded-full text-base font-bold", WARNA[s])} aria-hidden>
                {IKON[s]}
              </span>
              <span className="text-3xl font-bold tabular-nums">{hasil.jumlah[s]}</span>
            </span>
            <span className="font-semibold">{LABEL[s]}</span>
            <span className="text-xs leading-snug text-muted-foreground">{PENJELASAN[s]}</span>
          </button>
        ))}
      </section>

      <div className="flex flex-col gap-1 rounded-2xl border border-primary/20 bg-secondary/50 p-4">
        <p className="font-medium">{hasil.ringkasan}</p>
        {hasil.mode_draf && !MODE_DEMO && <p className="text-sm text-muted-foreground">Catatan: sebagian bukti masih draf yang belum ditinjau kurator dan diberi tanda “Draf”.</p>}
        {hasil.halal && (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Leaf className="size-4 text-[#0F5E50]" aria-hidden />
            <span>{hasil.halal.ringkasan}</span>
            <a href="#halal" className="font-medium text-primary hover:underline">
              Lihat titik kritis halal
            </a>
          </p>
        )}
        {kelengkapan && (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <ClipboardCheck className={cn("size-4", kelengkapan.jumlahPerhatian ? "text-[#8A5A00]" : "text-hijau")} aria-hidden />
            <span>{kelengkapan.ringkasan}</span>
            {kelengkapan.jumlahPerhatian > 0 && (
              <a href="#kelengkapan" className="font-medium text-primary hover:underline">
                Lihat rinciannya
              </a>
            )}
          </p>
        )}
        {hasil.produksi?.tersedia && (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Factory className="size-4 text-primary" aria-hidden />
            <span>Metode pembuatan yang disarankan: {hasil.produksi.saran.label}.</span>
            <a href="#produksi" className="font-medium text-primary hover:underline">
              Lihat rencana produksi
            </a>
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[3_1_560px] flex-col gap-6">
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <Tabs defaultValue="daftar">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold">Pasangan bahan</h2>
                <TabsList>
                  <TabsTrigger value="daftar">Daftar</TabsTrigger>
                  <TabsTrigger value="matriks">Matriks</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="daftar" className="mt-4 flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">
                  {saring ? `Menampilkan pasangan berstatus ${LABEL[saring].toLowerCase()}.` : "Menampilkan pasangan yang perlu perhatian, dari yang paling berisiko."}{" "}
                  Pilih satu pasangan untuk melihat bukti lengkapnya.
                </p>
                {tampil.length === 0 && (
                  <p className="rounded-xl bg-hijau/10 p-4 text-sm text-hijau">Tidak ada pasangan pada kelompok ini.</p>
                )}
                <ul className="flex flex-col gap-2">
                  {tampil.map((p) => (
                    <li key={kunci(p.a, p.b)}>
                      <button
                        type="button"
                        onClick={() => setPilihan(p)}
                        aria-pressed={terpilih === p}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-muted/60",
                          terpilih === p && "border-primary bg-secondary/40 ring-2 ring-primary/20",
                        )}
                      >
                        <LencanaStatus status={p.status} className="w-24 shrink-0 justify-center" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {pendek(p.a)} <span className="text-muted-foreground">×</span> {pendek(p.b)}
                          </span>
                          <span className="block truncate text-sm text-muted-foreground">{p.arti} · {p.asal_label}</span>
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
                {!saring && hasil.jumlah.hijau > 0 && (
                  <button type="button" className="self-start text-sm text-primary hover:underline" onClick={() => setSaring("hijau")}>
                    Lihat {hasil.jumlah.hijau} pasangan hijau
                  </button>
                )}
              </TabsContent>

              <TabsContent value="matriks" className="mt-4">
                <p className="mb-3 text-sm text-muted-foreground">Setiap sel adalah satu pasangan bahan. Klik sel untuk melihat buktinya.</p>
                <div className="overflow-x-auto">
                  <div className="flex flex-col gap-1.5" style={{ minWidth: 160 + (item.length - 1) * 96 }}>
                    <div className="grid gap-1.5 text-xs font-semibold text-muted-foreground" style={{ gridTemplateColumns: `160px repeat(${item.length - 1}, minmax(90px,1fr))` }}>
                      <div />
                      {item.slice(0, -1).map((c, i) => (
                        <div key={i} className="truncate px-0.5 py-1 text-center" title={c.nama}>
                          {pendek(c.nama)}
                        </div>
                      ))}
                    </div>
                    {item.slice(1).map((r, ri) => (
                      <div key={ri} className="grid gap-1.5" style={{ gridTemplateColumns: `160px repeat(${item.length - 1}, minmax(90px,1fr))` }}>
                        <div className="flex items-center truncate text-sm font-semibold" title={r.nama}>
                          {pendek(r.nama)}
                        </div>
                        {item.slice(0, -1).map((c, ci) => {
                          if (ci > ri) return <div key={ci} />;
                          const p = peta.get(kunci(c.nama, r.nama));
                          if (!p) return <div key={ci} />;
                          const aktif = terpilih === p;
                          return (
                            <button
                              key={ci}
                              type="button"
                              onClick={() => setPilihan(p)}
                              aria-pressed={aktif}
                              aria-label={`${c.nama} dengan ${r.nama}: ${p.label}`}
                              className={cn("h-12 rounded-lg text-sm font-semibold outline-offset-2", WARNA[p.status], aktif ? "outline-[3px] outline-[#0B1F44]" : "outline-0")}
                            >
                              <span aria-hidden>{IKON[p.status]} </span>
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <TestTube className="size-4 text-primary" /> Prioritas uji laboratorium
              </h2>
              {hasil.prioritas_uji.length === 0 ? (
                <p className="text-sm text-muted-foreground">Tidak ada pasangan yang perlu diprioritaskan. Uji kompatibilitas standar tetap disarankan.</p>
              ) : (
                <ol className="flex flex-col gap-2 text-sm">
                  {hasil.prioritas_uji.map((u, i) => (
                    <li key={u} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-primary">{i + 1}</span>
                      <span>{u}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
            <section className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <FlaskConical className="size-4 text-primary" /> Komposisi formula
              </h2>
              <ul className="text-sm">
                {item.map((it, i) => (
                  <li key={i} className="flex justify-between gap-2 border-b border-border/60 py-1.5 last:border-0">
                    <span>
                      {it.nama}
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        {it.jenis === "zat_aktif" ? "zat aktif" : it.kategori ? labelKategori(it.kategori, it.kode).toLowerCase() : "tidak dikenal"}
                      </span>
                      {it.halal_status && it.halal_status !== "risiko_rendah" && (
                        <span className="mt-0.5 block">
                          <LencanaHalal status={it.halal_status} />
                        </span>
                      )}
                    </span>
                    <span className="text-right tabular-nums text-muted-foreground">
                      {pct(it.persen)}
                      {bobotMg && it.persen != null && (
                        <span className="block text-xs">
                          {fmtBobot(bobotPerSatuan(it.persen, bobotMg)!)}/{satuan}
                          {jumlahBatch ? ` · ${fmtBobot(bobotPerBatch(it.persen, bobotMg, jumlahBatch)!)}/batch` : ""}
                        </span>
                      )}
                      {cekItem && cekItem[i].teks !== "–" && cekItem[i].teks !== "sisa" ? (
                        <span className="mt-0.5 block text-xs whitespace-nowrap" title={cekItem[i].ket}>
                          lazim {cekItem[i].teks}
                          {(cekItem[i].status === "rendah" || cekItem[i].status === "tinggi") && (
                            <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#FFF1D6] px-1.5 py-0.5 font-medium text-[#8A5A00]">
                              <CircleAlert className="size-3" /> {cekItem[i].status === "rendah" ? "di bawah" : "di atas"}
                            </span>
                          )}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {kelengkapan && (
            <div id="kelengkapan" className="scroll-mt-4">
              <KartuKelengkapan hasil={kelengkapan} className="rounded-2xl bg-card p-5" />
            </div>
          )}

          {hasil.halal && <BagianHalal halal={hasil.halal} />}

          {hasil.produksi ? (
            <BagianProduksi produksi={hasil.produksi} />
          ) : (
            rek.bentuk_sediaan === "tablet" && (
              <p className="rounded-2xl border bg-card p-5 text-sm text-muted-foreground">
                Rencana produksi belum ada untuk hasil ini karena dibuat sebelum fitur tersebut tersedia. Pilih “Ubah formula”, lalu jalankan skrining lagi.
              </p>
            )
          )}

          <p className="rounded-2xl border border-[#F3E2AE] bg-[#FFF7E0] p-4 text-sm leading-relaxed text-[#5C4300]">{hasil.disclaimer}</p>
        </div>

        <Detail p={terpilih} rek={rek} />
      </div>
    </main>
  );
}

function Detail({ p, rek }: { p: Pasangan; rek: Rekaman }) {
  const [gambar, setGambar] = useState<{ kode: string; svg: string | null } | null>(null);
  const kodeZat = [p.kode_a, p.kode_b].find((k) => k && rek.hasil?.item.find((i) => i.kode === k)?.jenis === "zat_aktif") ?? null;

  useEffect(() => {
    if (!kodeZat) return;
    api
      .strukturSvg(kodeZat)
      .then((svg) => setGambar({ kode: kodeZat, svg }))
      .catch(() => setGambar({ kode: kodeZat, svg: null }));
  }, [kodeZat]);
  const svg = gambar && gambar.kode === kodeZat ? gambar.svg : null;
  const halalPasangan = (rek.hasil?.halal?.item ?? []).filter(
    (h) => (h.status === "titik_kritis" || h.status === "perlu_cek") && (h.nama === p.a || h.nama === p.b),
  );

  return (
    <aside className="flex flex-[2_1_340px] flex-col overflow-hidden rounded-2xl border bg-card lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)]" aria-live="polite" aria-label="Detail pasangan">
      <div className={cn("flex shrink-0 flex-col gap-1 p-5", WARNA[p.status])}>
        <span className="text-xs font-semibold tracking-wide uppercase opacity-80">Detail pasangan</span>
        <span className="text-lg leading-snug font-bold">
          {pendek(p.a)} × {pendek(p.b)}
        </span>
        <span className="text-sm font-medium">
          {IKON[p.status]} {LABEL[p.status]}: {p.arti}
        </span>
      </div>
      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto overscroll-contain p-5 text-sm leading-relaxed">
        <Bagian ikon={Lightbulb} judul="Mengapa statusnya begini?">
          <p className="mb-1 text-xs text-muted-foreground">Asal hasil: {p.asal_label}</p>
          {p.alasan.map((a) => (
            <p key={a} className="mb-1.5">{a}</p>
          ))}
        </Bagian>
        <Bagian ikon={BookOpen} judul={`Sumber (${p.sumber.length})`}>
          {p.sumber.length === 0 ? (
            <p className="text-muted-foreground">Tidak ada sumber langsung untuk pasangan ini.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {p.sumber.map((s, i) => (
                <li key={i} className="rounded-lg border bg-muted/40 p-3">
                  <div>{s.rujukan ?? "Sumber belum dicatat"}</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                    <span className={cn("rounded-full px-2 py-0.5", s.hasil === "risiko" ? "bg-merah/10 text-merah" : "bg-hijau/10 text-hijau")}>
                      {s.hasil === "risiko" ? "Melaporkan risiko" : "Tidak ada interaksi"}
                    </span>
                    {s.doi ? (
                      <a className="rounded-full bg-secondary px-2 py-0.5 text-primary hover:underline" href={`https://doi.org/${s.doi}`} target="_blank" rel="noreferrer">
                        DOI {s.doi}
                      </a>
                    ) : MODE_DEMO ? null : (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">DOI belum diisi</span>
                    )}
                    {!MODE_DEMO && s.status_tinjauan === "belum_ditinjau" && <span className="rounded-full bg-kuning/30 px-2 py-0.5 text-[#6B4E00]">Draf, belum ditinjau</span>}
                  </div>
                  {s.kondisi_uji && <div className="mt-1 text-xs text-muted-foreground">Kondisi uji: {s.kondisi_uji}</div>}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted-foreground">Tingkat bukti: {p.tingkat_bukti_label}</p>
        </Bagian>
        {halalPasangan.length > 0 && (
          <Bagian ikon={Leaf} judul="Catatan halal">
            <ul className="flex flex-col gap-2">
              {halalPasangan.map((h) => (
                <li key={h.nama} className="rounded-lg border bg-muted/40 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{pendek(h.nama)}</span>
                    <LencanaHalal status={h.status} />
                  </div>
                  {h.catatan && <p className="mt-1 text-xs text-muted-foreground">{h.catatan}</p>}
                  {h.alternatif.length > 0 && (
                    <p className="mt-1 text-xs">Alternatif yang tetap kompatibel: {h.alternatif.map((a) => a.nama).join(", ")}</p>
                  )}
                </li>
              ))}
            </ul>
          </Bagian>
        )}
        <Bagian ikon={HelpCircle} judul="Yang belum diketahui">
          <p>{p.belum_diketahui}</p>
        </Bagian>
        {p.alternatif.length > 0 && (
          <Bagian ikon={Replace} judul="Eksipien pengganti yang bisa dipertimbangkan">
            <ul className="flex flex-wrap gap-2">
              {p.alternatif.map((x) => (
                <li key={x} className="rounded-full bg-hijau/10 px-3 py-1 text-hijau">{x}</li>
              ))}
            </ul>
          </Bagian>
        )}
        {p.uji.length > 0 && (
          <Bagian ikon={ListChecks} judul="Uji yang disarankan">
            <ul className="list-disc pl-5">
              {p.uji.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Bagian>
        )}
        {svg && (
          <Bagian ikon={FlaskConical} judul="Struktur zat aktif">
            <div className="flex justify-center rounded-lg border bg-white [&_svg]:h-auto [&_svg]:max-w-full" role="img" aria-label="Struktur kimia zat aktif" dangerouslySetInnerHTML={{ __html: svg }} />
          </Bagian>
        )}
      </div>
    </aside>
  );
}

function BagianHalal({ halal }: { halal: PenandaHalal }) {
  const perhatian = halal.item.filter((h) => h.status !== "risiko_rendah");
  const rendah = halal.item.filter((h) => h.status === "risiko_rendah");
  return (
    <section id="halal" className="flex scroll-mt-6 flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="judul-halal">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="judul-halal" className="flex items-center gap-2 text-lg font-semibold">
            <Leaf className="size-5 text-[#0F5E50]" /> Titik kritis halal eksipien
          </h2>
          <p className="text-sm text-muted-foreground">{halal.ringkasan}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {URUTAN_HALAL.filter((st) => halal.jumlah[st]).map((st) => (
            <span key={st} className="inline-flex items-center gap-1.5 text-xs">
              <LencanaHalal status={st} />
              <b className="tabular-nums">{halal.jumlah[st]}</b>
            </span>
          ))}
        </div>
      </div>

      {perhatian.length > 0 && (
        <ul className="flex flex-col gap-2">
          {perhatian.map((h) => (
            <KartuHalal key={h.kode ?? h.nama} h={h} />
          ))}
        </ul>
      )}

      {rendah.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">{LABEL_HALAL.risiko_rendah} (sertifikat pemasok tetap diperlukan)</p>
          <ul className="flex flex-wrap gap-2">
            {rendah.map((h) => (
              <li key={h.kode ?? h.nama} title={h.catatan ?? undefined} className="rounded-full border border-[#B5DED4] bg-[#E1F3EF] px-3 py-1 text-xs text-[#0F5E50]">
                {pendek(h.nama)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
        <p>{halal.catatan}</p>
        {halal.draf && !MODE_DEMO && <p className="mt-1 font-medium text-[#6B4E00]">{halal.catatan_draf}</p>}
      </div>
    </section>
  );
}

function KartuHalal({ h }: { h: ItemHalal }) {
  return (
    <li className="flex flex-col gap-1.5 rounded-xl border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{h.nama}</span>
        {h.kategori && <span className="text-xs text-muted-foreground">{labelKategori(h.kategori, h.kode).toLowerCase()}</span>}
        <LencanaHalal status={h.status} />
        {h.draf && !MODE_DEMO && <span className="rounded-full bg-kuning/30 px-2 py-0.5 text-xs text-[#6B4E00]">Draf, belum diverifikasi</span>}
      </div>
      {h.catatan && <p className="text-muted-foreground">{h.catatan}</p>}
      <p>{h.saran}</p>
      {h.alternatif.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted-foreground">Alternatif sefungsi yang tidak punya catatan risiko dengan zat aktif Anda:</span>
          {h.alternatif.map((a) => (
            <span key={a.kode} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground">
              {pendek(a.nama)}
              {a.status !== "risiko_rendah" && <span className="opacity-75">· {a.label.toLowerCase()}</span>}
            </span>
          ))}
        </div>
      )}
      {(h.status === "titik_kritis" || h.status === "perlu_cek") && h.alternatif.length === 0 && h.kode && (
        <p className="text-xs text-muted-foreground">Belum ada alternatif sefungsi di basis data. Gunakan bahan dari pemasok bersertifikat halal.</p>
      )}
    </li>
  );
}

function Bagian({ ikon: Ikon, judul, children }: { ikon: React.ElementType; judul: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        <Ikon className="size-4 text-primary" /> {judul}
      </h3>
      {children}
    </section>
  );
}

function Pesan({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <p className="rounded-2xl border bg-card p-6 text-center">{children}</p>
    </main>
  );
}


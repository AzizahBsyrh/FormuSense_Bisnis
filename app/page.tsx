import { ArrowRight, BookOpen, FileDown, FlaskConical, HandHeart, Leaf, ListChecks, Replace, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LencanaHalal } from "@/components/halal";
import { IKON, WARNA } from "@/components/status";
import type { Status } from "@/lib/tipe";
import { cn } from "@/lib/utils";
import { MODE_DEMO } from "@/lib/demo";

const WARNA_INFO: { s: Status; judul: string; isi: string }[] = [
  { s: "merah", judul: "Merah", isi: "Ada bukti kuat risiko interaksi, dari uji eksperimen atau Handbook." },
  { s: "kuning", judul: "Kuning", isi: "Bukti terbatas atau bertentangan. Perlu ditinjau dan diuji." },
  { s: "hijau", judul: "Hijau", isi: "Tidak ditemukan indikasi risiko pada sumber yang tersedia." },
  { s: "abu", judul: "Abu-abu", isi: "Bahan atau bentuk sediaan belum ada di basis data." },
];

const LANGKAH = [
  { ikon: FlaskConical, judul: "Isi formula", isi: "Pilih zat aktif dan eksipien, isi jumlahnya dalam persen." },
  { ikon: ListChecks, judul: "Baca hasilnya", isi: "Setiap pasangan bahan diberi warna, alasan, dan sumbernya." },
  { ikon: FileDown, judul: "Unduh laporan", isi: "Laporan PDF berisi temuan, titik kritis halal, saran pengganti, dan rencana uji." },
];

const HALAL = [
  {
    ikon: Leaf,
    judul: "Titik kritis halal ditandai",
    isi: "Eksipien yang sumbernya bisa hewani, seperti magnesium stearat, gelatin, laktosa, dan gliserin, diberi penanda agar Anda tahu bahan mana yang perlu sertifikat halal pemasok.",
  },
  {
    ikon: Replace,
    judul: "Alternatif yang tetap cocok",
    isi: "FormuSense menyarankan pengganti nabati atau sintetis yang sefungsi, dan sudah dicek tidak punya catatan risiko dengan zat aktif Anda.",
  },
  {
    ikon: HandHeart,
    judul: "Jujur soal batasan",
    isi: MODE_DEMO
      ? "Kami tidak menyatakan suatu bahan halal. Status halal ditetapkan lewat sertifikat halal BPJPH. Penanda kami hanya menunjukkan bahan mana yang perlu dicek sertifikat halal pemasoknya, dengan rujukan LPPOM MUI dan BPJPH."
      : "Kami tidak menyatakan suatu bahan halal. Status halal ditetapkan lewat sertifikat halal BPJPH. Data penanda kami masih draf dan diverifikasi dengan rujukan LPPOM MUI dan BPJPH.",
  },
];

const CONTOH: { s: Status; a: string; b: string; ket: string }[] = [
  { s: "merah", a: "Amlodipin", b: "Laktosa", ket: "Reaksi Maillard" },
  { s: "kuning", a: "Amlodipin", b: "Mg stearat", ket: "Gugus ester, bukti terbatas" },
  { s: "hijau", a: "Amlodipin", b: "MCC", ket: "Tidak ada indikasi risiko" },
];

export default function Beranda() {
  return (
    <main className="flex flex-col">
      <section className="border-b bg-gradient-to-b from-card to-background">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-7 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
              <ShieldCheck className="size-4" /> Berbasis bukti, bukan tebakan
            </span>
            <h1 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">
              Cek kecocokan zat aktif dan eksipien <span className="text-primary">sebelum ke laboratorium.</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Masukkan formula tablet Anda. FormuSense memeriksa setiap pasangan bahan terhadap Handbook of Pharmaceutical Excipients dan
              artikel jurnal, lalu menjelaskan risikonya dengan bahasa yang mudah dipahami.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link href="/formula/baru">
                  Mulai skrining <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <Link href="/daftar">Buat akun gratis</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-3xl border bg-card p-5 shadow-xl shadow-primary/5" aria-label="Contoh tampilan hasil skrining">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Contoh hasil</p>
                <p className="font-semibold">Tablet amlodipin 5 mg</p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">10 pasangan</span>
            </div>
            <div className="mb-4 grid grid-cols-4 gap-2 text-center">
              {(["merah", "kuning", "hijau", "abu"] as Status[]).map((s, i) => (
                <div key={s} className="rounded-xl bg-muted/60 p-2">
                  <span className={cn("mx-auto mb-1 flex size-7 items-center justify-center rounded-full text-sm font-bold", WARNA[s])}>{IKON[s]}</span>
                  <span className="text-xl font-bold">{[1, 1, 8, 0][i]}</span>
                </div>
              ))}
            </div>
            <ul className="flex flex-col gap-2">
              {CONTOH.map((c) => (
                <li key={c.b} className="flex items-center gap-3 rounded-xl border p-3">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold", WARNA[c.s])}>{IKON[c.s]}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">
                      {c.a} × {c.b}
                    </span>
                    <span className="block text-xs text-muted-foreground">{c.ket}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-14 sm:px-7" aria-labelledby="cara">
        <h2 id="cara" className="text-2xl font-bold">
          Tiga langkah sederhana
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {LANGKAH.map((l, i) => (
            <li key={l.judul} className="flex flex-col gap-3 rounded-2xl border bg-card p-6">
              <span className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <l.ikon className="size-5" />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">Langkah {i + 1}</span>
              </span>
              <h3 className="text-lg font-semibold">{l.judul}</h3>
              <p className="text-muted-foreground">{l.isi}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y bg-card" aria-labelledby="warna">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-14 sm:px-7">
          <div>
            <h2 id="warna" className="text-2xl font-bold">
              Arti empat warna
            </h2>
            <p className="text-muted-foreground">Setiap warna selalu disertai ikon dan kata, sehingga tetap terbaca saat dicetak hitam putih.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WARNA_INFO.map((w) => (
              <div key={w.s} className="flex flex-col gap-3 rounded-2xl border p-5">
                <span className={cn("flex size-10 items-center justify-center rounded-full text-lg font-bold", WARNA[w.s])}>{IKON[w.s]}</span>
                <h3 className="font-semibold">{w.judul}</h3>
                <p className="text-sm text-muted-foreground">{w.isi}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-14 sm:px-7" aria-labelledby="halal">
        <div className="flex flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#E1F3EF] px-3 py-1 text-sm font-medium text-[#0F5E50]">
            <Leaf className="size-4" /> Amanah dan jujur
          </span>
          <h2 id="halal" className="text-2xl font-bold">
            Komitmen halal dan kejujuran
          </h2>
          <p className="max-w-3xl text-muted-foreground">
            Obat yang halal dimulai dari bahan yang jelas asal-usulnya. FormuSense membantu formulator mengenali titik kritis halal sejak tahap
            rancangan formula, dan selalu menunjukkan dari mana sebuah temuan berasal.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {HALAL.map((h) => (
            <div key={h.judul} className="flex flex-col gap-3 rounded-2xl border bg-card p-6">
              <span className="flex size-11 items-center justify-center rounded-xl bg-[#E1F3EF] text-[#0F5E50]">
                <h.ikon className="size-5" />
              </span>
              <h3 className="text-lg font-semibold">{h.judul}</h3>
              <p className="text-muted-foreground">{h.isi}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Penanda yang dipakai:</span>
          <LencanaHalal status="titik_kritis" />
          <LencanaHalal status="perlu_cek" />
          <LencanaHalal status="risiko_rendah" />
          <LencanaHalal status="belum_dinilai" />
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-7" aria-labelledby="batasan">
        <div className="flex gap-4 rounded-2xl border border-[#F3E2AE] bg-[#FFF7E0] p-6 text-[#5C4300]">
          <BookOpen className="mt-1 size-5 shrink-0" />
          <div>
            <h2 id="batasan" className="mb-1 font-semibold">
              Perlu diingat
            </h2>
            <p className="text-sm leading-relaxed">
              Hasil skrining adalah dukungan keputusan awal, bukan bukti stabilitas atau jaminan keamanan. Prototipe ini mencakup tablet
              nonsteril, dan status hijau berarti tidak ditemukan indikasi risiko pada sumber yang tersedia, bukan berarti terbukti aman.
              Keputusan akhir tetap pada formulator dan hasil uji laboratorium. Penanda halal hanya menunjukkan titik kritis bahan, bukan
              pengganti sertifikat halal.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

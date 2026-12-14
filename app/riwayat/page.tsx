"use client";

import { ChevronRight, FlaskConical, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IKON, WARNA } from "@/components/status";
import { daftarRiwayat, hapus } from "@/lib/penyimpanan";
import { labelSediaan, type Rekaman, type Status } from "@/lib/tipe";
import { fmtBobot, fmtJumlah, infoSatuan } from "@/lib/satuan";
import { cn } from "@/lib/utils";

const tanggal = (s: string) => new Date(s).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function Riwayat() {
  const [data, setData] = useState<Rekaman[] | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [cari, setCari] = useState("");

  const muat = () => daftarRiwayat().then(setData).catch((e: Error) => setGalat(e.message));
  useEffect(() => {
    void muat();
  }, []);

  const tampil = (data ?? []).filter((r) => r.nama.toLowerCase().includes(cari.toLowerCase()));

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Riwayat formula</h1>
          <p className="text-muted-foreground">Semua formula yang pernah Anda skrining. Hanya Anda yang dapat melihatnya.</p>
        </div>
        <Button asChild size="lg" className="h-11">
          <Link href="/formula/baru">
            <Plus /> Formula baru
          </Link>
        </Button>
      </div>
      {galat && <p role="alert" className="text-destructive">{galat}</p>}
      {data && data.length > 0 && (
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Cari formula" placeholder="Cari nama formula" value={cari} onChange={(e) => setCari(e.target.value)} className="h-11 pl-9" />
        </div>
      )}
      {data === null && <p className="text-muted-foreground">Memuat…</p>}
      {data?.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed bg-card p-12 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
            <FlaskConical className="size-7" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Belum ada formula</h2>
            <p className="text-muted-foreground">Mulai skrining pertama Anda. Tersedia formula contoh untuk mencoba.</p>
          </div>
          <Button asChild size="lg">
            <Link href="/formula/baru">Mulai skrining</Link>
          </Button>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {tampil.map((r) => (
          <li key={r.id} className="group flex items-center gap-4 rounded-2xl border bg-card p-4 transition-shadow hover:shadow-md sm:p-5">
            <Link href={`/hasil/${r.id}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-3">
              <span className="min-w-0 flex-[1_1_240px]">
                <span className="block font-semibold group-hover:text-primary">
                  {r.nama} <span className="text-sm font-normal text-muted-foreground">versi {r.versi}</span>
                </span>
                <span className="block text-sm text-muted-foreground">
                  {labelSediaan(r.bentuk_sediaan)}
                  {r.formula.bobot_satuan_mg ? ` · ${fmtBobot(r.formula.bobot_satuan_mg)}` : ""}
                  {r.formula.jumlah_batch ? ` · ${fmtJumlah(r.formula.jumlah_batch)} ${infoSatuan(r.bentuk_sediaan).satuan}/batch` : ""} · {tanggal(r.dibuat_pada)}
                </span>
              </span>
              <span className="flex gap-1.5">
                {(["merah", "kuning", "abu", "hijau"] as Status[]).map((s) => (
                  <span
                    key={s}
                    className={cn("inline-flex min-w-11 items-center justify-center gap-1 rounded-full px-2 py-1 text-xs font-semibold", r.jumlah[s] ? WARNA[s] : "bg-muted text-muted-foreground/60")}
                    title={`${r.jumlah[s]} ${s}`}
                  >
                    <span aria-hidden>{IKON[s]}</span> {r.jumlah[s]}
                  </span>
                ))}
              </span>
              <ChevronRight className="hidden size-5 text-muted-foreground sm:block" />
            </Link>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Hapus ${r.nama} versi ${r.versi}`}
              className="text-muted-foreground hover:text-destructive"
              onClick={async () => {
                if (confirm(`Hapus ${r.nama} versi ${r.versi}?`)) {
                  await hapus(r.id);
                  void muat();
                }
              }}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
    </main>
  );
}

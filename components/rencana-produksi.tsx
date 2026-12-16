"use client";

import { BookOpen, CircleAlert, Factory, ListOrdered, Wrench } from "lucide-react";
import { useState } from "react";
import { fmtBobot } from "@/lib/satuan";
import type { MetodeProduksi, PoinLangkah, RencanaProduksi } from "@/lib/tipe";
import { cn } from "@/lib/utils";

const URUTAN_METODE: MetodeProduksi[] = ["kempa_langsung", "granulasi_basah", "granulasi_kering"];
const pct = (n: number | null) => (n == null ? "–" : `${n.toLocaleString("id-ID", { maximumFractionDigits: 2 })} %`);

/**
 * Rencana produksi tablet: saran metode, urutan masuk bahan, prosedur tiap langkah (bahan, wadah, alat), dan ringkasan alat.
 * Ini saran umum dari modul praktikum, bukan SOP. Pengguna bebas melihat rencana metode lain.
 */
export function BagianProduksi({ produksi }: { produksi: RencanaProduksi }) {
  const [metode, setMetode] = useState<MetodeProduksi | null>(null);

  if (!produksi.tersedia) {
    return (
      <section id="produksi" className="flex scroll-mt-6 flex-col gap-2 rounded-2xl border bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Factory className="size-5 text-primary" /> Rencana produksi
        </h2>
        <p className="text-sm text-muted-foreground">{produksi.pesan}</p>
      </section>
    );
  }

  const aktif = metode ?? produksi.saran.metode;
  const r = produksi.rencana[aktif];
  const tahap = [...new Set(r.alat.map((a) => a.tahap))];

  return (
    <section id="produksi" className="flex scroll-mt-6 flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="judul-produksi">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="judul-produksi" className="flex items-center gap-2 text-lg font-semibold">
            <Factory className="size-5 text-primary" /> Rencana produksi
          </h2>
          <p className="text-sm text-muted-foreground">Saran metode pembuatan, prosedur tiap langkah beserta alatnya, dan urutan masuk bahan.</p>
        </div>
        <span className="rounded-full border border-[#F0DDA0] bg-[#FFF4D6] px-3 py-1 text-xs font-semibold text-[#6B4E00]">Saran umum, bukan SOP</span>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-secondary/50 p-4">
        <p className="font-semibold">
          Metode yang disarankan: <span className="text-primary">{produksi.saran.label}</span>
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {produksi.saran.alasan.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Lihat rencana untuk metode:</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih metode">
          {URUTAN_METODE.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={aktif === m}
              onClick={() => setMetode(m)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                aktif === m ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary hover:text-primary",
              )}
            >
              {produksi.rencana[m].label}
              {m === produksi.saran.metode && <span className="ml-1.5 text-xs opacity-80">(disarankan)</span>}
            </button>
          ))}
        </div>
      </div>

      {r.peringatan.length > 0 && (
        <ul className="flex flex-col gap-1.5 rounded-xl border border-[#F3E2AE] bg-[#FFF7E0] p-4 text-sm text-[#5C4300]">
          {r.peringatan.map((p) => (
            <li key={p} className="flex gap-2">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{p}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <ListOrdered className="size-4 text-primary" /> Prosedur dan urutan masuk bahan
        </h3>
        {!produksi.ada_jumlah && (
          <p className="text-sm text-muted-foreground">Isi bobot 1 tablet (dan jumlah per batch) di formula agar jumlah tiap bahan per tablet dan per batch ikut dihitung.</p>
        )}
        <ol className="flex flex-col gap-3">
          {r.langkah.map((l, i) => (
            <li key={l.judul} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-primary">{i + 1}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="font-medium">{l.judul}</p>
                {l.poin && l.poin.length > 0 ? <IsiPoin poin={l.poin} /> : <p className="text-sm leading-relaxed">{l.rincian}</p>}
                {l.bahan.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                        <tr>
                          <th scope="col" className="px-3 py-1.5 font-semibold">Urutan masuk</th>
                          <th scope="col" className="px-3 py-1.5 text-right font-semibold">% b/b</th>
                          {produksi.ada_jumlah && <th scope="col" className="px-3 py-1.5 text-right font-semibold">Per tablet</th>}
                          {produksi.ada_batch && <th scope="col" className="px-3 py-1.5 text-right font-semibold">Per batch</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {l.bahan.map((b, j) => (
                          <tr key={`${b.nama}-${j}`} className="border-t">
                            <td className="px-3 py-1.5">
                              {j + 1}. {b.nama} <span className="text-xs text-muted-foreground">({b.peran})</span>
                              {b.catatan && <span className="block text-xs text-muted-foreground">{b.catatan}</span>}
                            </td>
                            <td className="px-3 py-1.5 text-right tabular-nums whitespace-nowrap">{pct(b.persen)}</td>
                            {produksi.ada_jumlah && (
                              <td className="px-3 py-1.5 text-right tabular-nums whitespace-nowrap">{b.mg_satuan == null ? "–" : fmtBobot(b.mg_satuan)}</td>
                            )}
                            {produksi.ada_batch && (
                              <td className="px-3 py-1.5 text-right tabular-nums whitespace-nowrap">{b.g_batch == null ? "–" : fmtBobot(b.g_batch * 1000)}</td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="text-xs text-muted-foreground">Rujukan: {l.sumber}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Wrench className="size-4 text-primary" /> Ringkasan semua alat
        </h3>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-1.5 font-semibold">Tahap</th>
                <th scope="col" className="px-3 py-1.5 font-semibold">Alat</th>
                <th scope="col" className="px-3 py-1.5 font-semibold">Fungsi</th>
              </tr>
            </thead>
            <tbody>
              {tahap.flatMap((t) =>
                r.alat
                  .filter((a) => a.tahap === t)
                  .map((a, j) => (
                    <tr key={a.nama} className="border-t align-top">
                      <td className="px-3 py-1.5 text-muted-foreground">{j === 0 ? t : ""}</td>
                      <td className="px-3 py-1.5 font-medium">{a.nama}</td>
                      <td className="px-3 py-1.5">{a.fungsi}</td>
                    </tr>
                  )),
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 rounded-xl bg-muted/60 p-4 text-sm">
        <p>{produksi.catatan}</p>
        <p className="mt-1 flex items-center gap-1.5 font-medium">
          <BookOpen className="size-4" aria-hidden /> Rujukan
        </p>
        <ul className="flex list-disc flex-col gap-0.5 pl-5 text-muted-foreground">
          {produksi.sumber.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Sub-langkah (a, b, c) atau daftar uji berjudul dengan alat, sampel, dan syarat yang dipisah agar mudah dipindai. */
function IsiPoin({ poin }: { poin: PoinLangkah[] }) {
  const berjudul = poin.some((p) => p.judul);
  if (!berjudul) {
    // Satu sub-langkah saja: tanpa huruf a.
    const tunggal = poin.length === 1;
    return (
      <ol className={cn("flex flex-col gap-1.5 text-sm leading-relaxed marker:text-muted-foreground", tunggal ? "list-none" : "list-[lower-alpha] pl-5")}>
        {poin.map((p, i) => (
          <li key={i} className={tunggal ? "" : "pl-1"}>
            {p.teks}
            {p.daftar && p.daftar.length > 0 && (
              <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5">
                {p.daftar.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {poin.map((p, i) => {
        const rinci = (
          [
            ["Alat", p.alat],
            ["Sampel", p.sampel],
            ["Syarat", p.syarat],
          ] as const
        ).filter(([, v]) => v);
        const catatan = rinci.length === 0;
        return (
          <div key={i} className={cn("flex flex-col gap-1.5 rounded-lg border p-3 text-sm", catatan ? "bg-muted/50" : "bg-card")}>
            {p.judul && <p className="font-semibold">{p.judul}</p>}
            <p className="leading-relaxed text-muted-foreground">{p.teks}</p>
            {rinci.length > 0 && (
              <dl className="mt-0.5 grid grid-cols-[4rem_1fr] gap-x-3 gap-y-1 border-t pt-2">
                {rinci.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        );
      })}
    </div>
  );
}

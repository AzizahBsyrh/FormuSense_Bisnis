import { CircleAlert, CircleCheck, CircleDashed, ClipboardCheck } from "lucide-react";
import type { HasilKelengkapan } from "@/lib/kelengkapan";
import { cn } from "@/lib/utils";
import { MODE_DEMO } from "@/lib/demo";

/** Kartu cek kelengkapan fungsi eksipien dan kadar di luar lazim. Tidak memblokir skrining. */
export function KartuKelengkapan({
  hasil,
  namaBahan,
  onTambah,
  sudahAda,
  className,
}: {
  hasil: HasilKelengkapan;
  /** Nama tampilan untuk kode eksipien saran; kode tanpa nama tidak ditampilkan sebagai tombol. */
  namaBahan?: (kode: string) => string | undefined;
  onTambah?: (kode: string) => void;
  sudahAda?: (kode: string) => boolean;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-3 rounded-xl border p-4", className)} aria-labelledby="judul-kelengkapan">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="judul-kelengkapan" className="flex items-center gap-2 font-semibold">
          <ClipboardCheck className="size-4 text-primary" /> Cek kelengkapan eksipien
        </h3>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            hasil.jumlahPerhatian ? "bg-[#FFF1D6] text-[#8A5A00]" : "bg-[#E1F3EF] text-[#0F5E50]",
          )}
        >
          {hasil.jumlahPerhatian ? `${hasil.jumlahPerhatian} perlu diperhatikan` : "Lengkap"}
        </span>
      </div>
      <ul className="flex flex-col divide-y text-sm">
        {hasil.fungsi.map((f) => {
          const Ikon = f.status === "ada" ? CircleCheck : f.status === "kurang" ? CircleAlert : CircleDashed;
          const tombol = onTambah && namaBahan ? f.saran.filter((k) => namaBahan(k) && !sudahAda?.(k)) : [];
          return (
            <li key={f.fungsi} className="flex gap-3 py-2">
              <Ikon className={cn("mt-0.5 size-4 shrink-0", f.status === "ada" ? "text-hijau" : f.status === "kurang" ? "text-[#8A5A00]" : "text-muted-foreground")} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p>
                  <span className="font-medium">{f.label}</span> <span className="text-muted-foreground">· {f.pesan}</span>
                </p>
                {tombol.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">Tambah:</span>
                    {tombol.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => onTambah!(k)}
                        className="rounded-full border bg-card px-3 py-0.5 text-xs hover:border-primary hover:text-primary"
                      >
                        + {namaBahan!(k)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
        {hasil.kadar.map((k) => (
          <li key={k.nama} className="flex gap-3 py-2">
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#8A5A00]" />
            <p>
              <span className="font-medium">Kadar</span> <span className="text-muted-foreground">· {k.pesan} Periksa lagi bila tidak disengaja.</span>
            </p>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Saran ini tidak menghentikan skrining. Acuan fungsi: Modul FTSO Buku 1 Subbab 3.2; kadar lazim: Handbook of Pharmaceutical Excipients{MODE_DEMO ? "" : " (draf, menunggu verifikasi tim)"}.
      </p>
    </section>
  );
}

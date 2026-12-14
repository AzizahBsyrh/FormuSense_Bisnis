import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Penunjuk langkah (stepper). `aktif` dihitung dari 0. */
export function Langkah({
  daftar,
  aktif,
  onPilih,
  bolehKe,
}: {
  daftar: { judul: string; ket?: string }[];
  aktif: number;
  onPilih?: (i: number) => void;
  bolehKe?: (i: number) => boolean;
}) {
  return (
    <ol className="flex w-full items-start gap-2" aria-label="Langkah">
      {daftar.map((l, i) => {
        const selesai = i < aktif;
        const kini = i === aktif;
        const bisa = onPilih && (bolehKe ? bolehKe(i) : true);
        const isi = (
          <>
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors",
                selesai && "border-primary bg-primary text-primary-foreground",
                kini && "border-primary bg-card text-primary ring-4 ring-primary/15",
                !selesai && !kini && "border-border bg-card text-muted-foreground",
              )}
            >
              {selesai ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="hidden min-w-0 text-left sm:block">
              <span className={cn("block truncate text-sm font-semibold", kini ? "text-foreground" : "text-muted-foreground")}>{l.judul}</span>
              {l.ket && <span className="block truncate text-xs text-muted-foreground">{l.ket}</span>}
            </span>
          </>
        );
        return (
          <li key={l.judul} className="flex min-w-0 flex-1 items-center gap-2">
            {bisa ? (
              <button type="button" onClick={() => onPilih!(i)} aria-current={kini ? "step" : undefined} className="flex min-w-0 items-center gap-2.5 rounded-lg p-1 hover:bg-muted">
                {isi}
              </button>
            ) : (
              <div aria-current={kini ? "step" : undefined} className="flex min-w-0 items-center gap-2.5 p-1">
                {isi}
              </div>
            )}
            {i < daftar.length - 1 && <span aria-hidden className={cn("h-0.5 min-w-4 flex-1 rounded", selesai ? "bg-primary" : "bg-border")} />}
          </li>
        );
      })}
    </ol>
  );
}

import { CircleAlert } from "lucide-react";
import type { CekKadar } from "@/lib/kadar-lazim";

/** Kadar lazim satu bahan, dengan tanda bila kadarnya di luar rentang. */
export function KadarLazim({ cek }: { cek: CekKadar }) {
  return (
    <span className="inline-flex flex-col items-end gap-0.5" title={cek.ket}>
      <span className="whitespace-nowrap tabular-nums text-muted-foreground">{cek.teks}</span>
      {(cek.status === "rendah" || cek.status === "tinggi") && (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1D6] px-2 py-0.5 text-xs font-medium whitespace-nowrap text-[#8A5A00]">
          <CircleAlert className="size-3" /> {cek.status === "rendah" ? "di bawah lazim" : "di atas lazim"}
        </span>
      )}
      <span className="sr-only">{cek.ket}</span>
    </span>
  );
}

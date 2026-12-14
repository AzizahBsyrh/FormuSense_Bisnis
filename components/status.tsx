import { cn } from "@/lib/utils";
import type { Status } from "@/lib/tipe";

export const WARNA: Record<Status, string> = {
  merah: "bg-merah text-merah-fg",
  kuning: "bg-kuning text-kuning-fg",
  hijau: "bg-hijau text-hijau-fg",
  abu: "bg-abu text-abu-fg",
};

export const LABEL: Record<Status, string> = { merah: "Merah", kuning: "Kuning", hijau: "Hijau", abu: "Abu-abu" };
export const IKON: Record<Status, string> = { merah: "!", kuning: "?", hijau: "✓", abu: "–" };
export const ARTI: Record<Status, string> = {
  merah: "Bukti risiko relevan",
  kuning: "Bukti terbatas, perlu ditinjau",
  hijau: "Tidak ditemukan indikasi risiko",
  abu: "Data tidak memadai",
};

export function LencanaStatus({ status, className, teks }: { status: Status; className?: string; teks?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-sm font-semibold", WARNA[status], className)}>
      <span aria-hidden>{IKON[status]}</span>
      {teks ?? LABEL[status]}
    </span>
  );
}

export function Legenda() {
  const titik: Record<Status, string> = { merah: "text-merah", kuning: "text-[#D9A400]", hijau: "text-hijau", abu: "text-[#9AA3AE]" };
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#3B4756]">
      {(Object.keys(LABEL) as Status[]).map((s) => (
        <span key={s}>
          <b className={titik[s]} aria-hidden>
            ■
          </b>{" "}
          {LABEL[s]}: {ARTI[s].toLowerCase()}
        </span>
      ))}
    </div>
  );
}

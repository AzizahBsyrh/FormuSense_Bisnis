import { cn } from "@/lib/utils";
import type { StatusHalal } from "@/lib/tipe";

/**
 * Penanda titik kritis halal. Ini hanya penanda untuk memilih bahan dan menanyakan
 * sertifikat ke pemasok, bukan sertifikasi halal. Warnanya sengaja berbeda dari
 * warna status kompatibilitas (merah/kuning/hijau/abu) agar tidak tertukar.
 */
export const LABEL_HALAL: Record<StatusHalal, string> = {
  titik_kritis: "Titik kritis halal",
  perlu_cek: "Perlu cek sumber/proses",
  risiko_rendah: "Umumnya nabati/sintetis",
  belum_dinilai: "Halal belum dinilai",
};

export const ARTI_HALAL: Record<StatusHalal, string> = {
  titik_kritis: "Sumbernya bisa hewani. Perlu sertifikat halal pemasok.",
  perlu_cek: "Umumnya nabati atau sintetis, tetapi sumber atau bahan penolong proses tertentu perlu dicek.",
  risiko_rendah: "Umumnya bersumber nabati, sintetis, atau mineral.",
  belum_dinilai: "Status halal bahan ini belum dinilai di basis data FormuSense.",
};

export const WARNA_HALAL: Record<StatusHalal, string> = {
  titik_kritis: "bg-[#FCE8D8] text-[#8A3B00] border-[#F2C3A0]",
  perlu_cek: "bg-[#FFF4D6] text-[#6B4E00] border-[#F0DDA0]",
  risiko_rendah: "bg-[#E1F3EF] text-[#0F5E50] border-[#B5DED4]",
  belum_dinilai: "bg-muted text-muted-foreground border-border",
};

export const IKON_HALAL: Record<StatusHalal, string> = {
  titik_kritis: "!",
  perlu_cek: "?",
  risiko_rendah: "○",
  belum_dinilai: "–",
};

export const URUTAN_HALAL: StatusHalal[] = ["titik_kritis", "perlu_cek", "belum_dinilai", "risiko_rendah"];

export function LencanaHalal({ status, className, ringkas }: { status: StatusHalal; className?: string; ringkas?: boolean }) {
  return (
    <span
      title={ARTI_HALAL[status]}
      className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", WARNA_HALAL[status], className)}
    >
      <span aria-hidden>{IKON_HALAL[status]}</span>
      {ringkas && status === "titik_kritis" ? "Titik kritis" : LABEL_HALAL[status]}
    </span>
  );
}

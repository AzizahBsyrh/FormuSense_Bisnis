"use client";

import { useId, useMemo, useState } from "react";
import { LencanaHalal } from "@/components/halal";
import { Input } from "@/components/ui/input";
import { labelKategori, type BahanRingkas } from "@/lib/tipe";
import { cn } from "@/lib/utils";

function cocok(b: BahanRingkas, q: string) {
  const t = q.toLowerCase();
  return b.nama.toLowerCase().includes(t) || b.sinonim.some((s) => s.toLowerCase().includes(t));
}

/** Kolom pencarian bahan (nama baku atau sinonim). Teks bebas tetap diterima sebagai bahan tak dikenal. */
export function PemilihBahan({
  daftar,
  jenis,
  nama,
  kode,
  onPilih,
  label,
}: {
  daftar: BahanRingkas[];
  jenis: "zat_aktif" | "eksipien";
  nama: string;
  kode: string | null;
  onPilih: (kode: string | null, nama: string) => void;
  label: string;
}) {
  const id = useId();
  const [buka, setBuka] = useState(false);
  const [sorot, setSorot] = useState(0);
  const saran = useMemo(() => {
    const sejenis = daftar.filter((b) => b.jenis === jenis);
    const lain = daftar.filter((b) => b.jenis !== jenis);
    const q = nama.trim();
    const urut = [...sejenis, ...lain];
    return (q ? urut.filter((b) => cocok(b, q)) : sejenis).slice(0, 8);
  }, [daftar, jenis, nama]);

  function pilih(b: BahanRingkas) {
    onPilih(b.kode, b.nama);
    setBuka(false);
  }

  function ketik(teks: string) {
    const persis = daftar.find(
      (b) => b.nama.toLowerCase() === teks.trim().toLowerCase() || b.sinonim.some((s) => s.toLowerCase() === teks.trim().toLowerCase()),
    );
    onPilih(persis?.kode ?? null, teks);
    setBuka(true);
    setSorot(0);
  }

  return (
    <div className="relative">
      <Input
        role="combobox"
        aria-label={label}
        aria-expanded={buka && saran.length > 0}
        aria-controls={`${id}-daftar`}
        aria-autocomplete="list"
        aria-activedescendant={buka && saran[sorot] ? `${id}-${sorot}` : undefined}
        value={nama}
        placeholder={jenis === "zat_aktif" ? "Cari zat aktif, mis. amlodipin" : "Cari eksipien, mis. laktosa"}
        className={cn("h-11", nama && !kode && "border-[#E0B64A]", kode && "border-hijau/50")}
        onChange={(e) => ketik(e.target.value)}
        onFocus={() => setBuka(true)}
        onBlur={() => setTimeout(() => setBuka(false), 150)}
        onKeyDown={(e) => {
          if (!buka || !saran.length) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setSorot((s) => (s + 1) % saran.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSorot((s) => (s - 1 + saran.length) % saran.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            pilih(saran[sorot]);
          } else if (e.key === "Escape") {
            setBuka(false);
          }
        }}
      />
      {buka && saran.length > 0 && (
        <ul id={`${id}-daftar`} role="listbox" className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border bg-popover p-1 shadow-lg">
          {saran.map((b, i) => (
            <li
              id={`${id}-${i}`}
              key={b.kode}
              role="option"
              aria-selected={i === sorot}
              onMouseDown={(e) => {
                e.preventDefault();
                pilih(b);
              }}
              onMouseEnter={() => setSorot(i)}
              className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm", i === sorot && "bg-accent")}
            >
              <span>{b.nama}</span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                {b.jenis === "eksipien" && b.halal_status && b.halal_status !== "risiko_rendah" && <LencanaHalal status={b.halal_status} ringkas />}
                <span>
                  {b.jenis === "zat_aktif" ? "Zat aktif" : "Eksipien"} · {labelKategori(b.kategori, b.kode)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

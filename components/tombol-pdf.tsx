"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { catatUnduh } from "@/lib/penyimpanan";
import type { Rekaman } from "@/lib/tipe";

/** Membuat PDF di browser dengan @react-pdf/renderer (dimuat hanya saat tombol ditekan). */
export function TombolPdf({ rek, ringkas }: { rek: Rekaman; ringkas?: boolean }) {
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function unduh() {
    setProses(true);
    setGalat(null);
    try {
      const [{ pdf }, { LaporanPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./laporan-pdf")]);
      const blob = await pdf(<LaporanPdf rek={rek} />).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FormuSense_${rek.nama.replace(/[^\w-]+/g, "_")}_v${rek.versi}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      void catatUnduh(rek.id);
    } catch (e) {
      setGalat((e as Error).message);
    } finally {
      setProses(false);
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <Button onClick={unduh} disabled={proses} size="lg" className={ringkas ? "" : "h-12 text-base font-semibold"}>
        <Download /> {proses ? "Menyiapkan PDF…" : "Unduh laporan PDF"}
      </Button>
      {galat && <p role="alert" className="text-sm text-destructive">PDF gagal dibuat: {galat}</p>}
    </div>
  );
}

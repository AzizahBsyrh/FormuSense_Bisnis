"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSesi } from "@/components/sesi";
import { supabaseAktif } from "@/lib/supabase";
import { Antrean, FormBahan, FormInteraksi, FormSumber, HalalEksipien, VersiData } from "./bagian";

export default function Admin() {
  const { siap, peran } = useSesi();

  if (!supabaseAktif) {
    return (
      <Kotak>
        Halaman kurasi aktif setelah Supabase dikonfigurasi. Di mode lokal, data draf ada di <code>scripts/data_bahan.py</code>.
      </Kotak>
    );
  }
  if (!siap) return <Kotak>Memuat…</Kotak>;
  if (peran === "pengguna") return <Kotak>Halaman ini khusus kurator, peninjau, dan admin.</Kotak>;

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-7 sm:px-7">
      <div>
        <h1 className="text-[22px] font-bold">Kurasi basis bukti</h1>
        <p className="text-sm text-muted-foreground">
          Entri baru selalu berstatus “belum ditinjau”. Mesin skrining hanya memakai entri “ditinjau” atau “tervalidasi”, dan entri
          tidak boleh ditinjau oleh pembuatnya sendiri.
        </p>
      </div>
      <Tabs defaultValue="antrean">
        <TabsList className="flex-wrap">
          <TabsTrigger value="antrean">Antrean tinjauan</TabsTrigger>
          <TabsTrigger value="interaksi">Tambah interaksi</TabsTrigger>
          <TabsTrigger value="bahan">Bahan</TabsTrigger>
          <TabsTrigger value="halal">Titik kritis halal</TabsTrigger>
          <TabsTrigger value="sumber">Sumber</TabsTrigger>
          {peran === "admin" && <TabsTrigger value="versi">Versi data</TabsTrigger>}
        </TabsList>
        <TabsContent value="antrean"><Antrean bolehTinjau={peran === "peninjau" || peran === "admin"} /></TabsContent>
        <TabsContent value="interaksi"><FormInteraksi /></TabsContent>
        <TabsContent value="bahan"><FormBahan /></TabsContent>
        <TabsContent value="halal"><HalalEksipien bolehTinjau={peran === "peninjau" || peran === "admin"} /></TabsContent>
        <TabsContent value="sumber"><FormSumber /></TabsContent>
        {peran === "admin" && <TabsContent value="versi"><VersiData /></TabsContent>}
      </Tabs>
    </main>
  );
}

function Kotak({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <p className="rounded-xl border bg-card p-6 text-center">{children}</p>
    </main>
  );
}

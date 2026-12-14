"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useSesi } from "@/components/sesi";
import { supabase, supabaseAktif } from "@/lib/supabase";

const NAMA_PERAN = { pengguna: "Pengguna", kurator: "Kurator", peninjau: "Peninjau", admin: "Admin" };

export default function Akun() {
  const { pengguna, nama, peran, izinLatih, muatUlang } = useSesi();
  const router = useRouter();
  const [pesan, setPesan] = useState<string | null>(null);

  if (!supabaseAktif) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12">
        <p className="rounded-xl border bg-card p-6">Halaman akun aktif setelah Supabase dikonfigurasi.</p>
      </main>
    );
  }

  async function ubahIzin() {
    const { error } = await supabase().from("profil").update({ izin_latih: !izinLatih }).eq("id", pengguna!.id);
    setPesan(error ? error.message : "Izin diperbarui.");
    await muatUlang();
  }

  async function hapusAkun() {
    const { error } = await supabase().rpc("hapus_akun_saya");
    if (error) return setPesan(error.message);
    await supabase().auth.signOut();
    router.push("/");
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-12">
      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-7">
        <h1 className="text-2xl font-bold">Akun</h1>
        <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
          <dt className="text-muted-foreground">Nama</dt>
          <dd>{nama}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd>{pengguna?.email}</dd>
          <dt className="text-muted-foreground">Peran</dt>
          <dd>{NAMA_PERAN[peran]}</dd>
        </dl>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-7">
        <h2 className="text-lg font-semibold">Izin melatih model</h2>
        <p className="text-sm text-muted-foreground">
          Saat ini: <b>{izinLatih ? "diizinkan" : "tidak diizinkan"}</b>. Formula tidak pernah dipakai melatih model tanpa izin ini.
        </p>
        <Button variant="outline" className="self-start" onClick={ubahIzin}>
          {izinLatih ? "Cabut izin" : "Berikan izin"}
        </Button>
        {pesan && <p role="status" className="text-sm">{pesan}</p>}
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-card p-7">
        <h2 className="text-lg font-semibold">Hapus akun</h2>
        <p className="text-sm text-muted-foreground">Akun dan seluruh formula Anda dihapus permanen.</p>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive" className="self-start">Hapus akun saya</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hapus akun secara permanen?</DialogTitle>
              <DialogDescription>Semua formula dan riwayat skrining akan ikut terhapus dan tidak bisa dikembalikan.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Batal</Button>
              </DialogClose>
              <Button variant="destructive" onClick={hapusAkun}>Ya, hapus</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </section>
    </main>
  );
}

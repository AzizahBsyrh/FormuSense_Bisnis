"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { supabase, supabaseAktif } from "@/lib/supabase";

/** Halaman tujuan setelah masuk: halaman yang diminta sebelumnya (hanya jalur di situs ini), selain itu beranda. */
function tujuanAman(lanjut: string | null): string {
  return lanjut && lanjut.startsWith("/") && !lanjut.startsWith("//") && !lanjut.startsWith("/\\") ? lanjut : "/";
}

export function FormAuth({ jenis }: { jenis: "masuk" | "daftar" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [nama, setNama] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [proses, setProses] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(null);
    setInfo(null);
    if (!supabaseAktif) {
      router.push("/formula/baru");
      return;
    }
    setProses(true);
    const sb = supabase();
    if (jenis === "masuk") {
      const { error } = await sb.auth.signInWithPassword({ email, password: sandi });
      if (error) {
        setProses(false);
        return setGalat("Email atau kata sandi salah.");
      }
      // Muat penuh halaman tujuan (bukan navigasi router): server langsung membaca cookie sesi
      // yang baru, dan perpindahan tidak bisa tertahan di halaman masuk. Tombol tetap
      // "Memproses…" sampai halaman tujuan terbuka.
      window.location.assign(tujuanAman(params.get("lanjut")));
    } else {
      const { data, error } = await sb.auth.signUp({
        email,
        password: sandi,
        options: { data: { nama }, emailRedirectTo: `${window.location.origin}/masuk` },
      });
      if (error) {
        setProses(false);
        return setGalat(error.message);
      }
      if (data.session) {
        window.location.assign("/formula/baru");
      } else {
        setProses(false);
        setInfo("Akun dibuat. Buka email Anda dan klik tautan konfirmasi, lalu masuk.");
      }
    }
  }

  return (
    <main className="mx-auto grid min-h-[80vh] max-w-6xl items-center gap-8 px-4 py-10 sm:px-7 lg:grid-cols-2">
      <section className="hidden flex-col gap-6 rounded-3xl bg-primary p-10 text-primary-foreground lg:flex">
        <h2 className="text-3xl leading-tight font-bold">{jenis === "masuk" ? "Selamat datang kembali." : "Mulai skrining formula pertama Anda."}</h2>
        <ul className="flex flex-col gap-4 text-[15px]">
          {[
            "Cek setiap pasangan zat aktif dan eksipien dalam hitungan detik",
            "Lihat alasan dan sumber bukti untuk setiap temuan",
            "Simpan formula secara privat dan unduh laporan PDF",
          ].map((t) => (
            <li key={t} className="flex gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm">✓</span>
              {t}
            </li>
          ))}
        </ul>
        <p className="text-sm text-white/75">Formula Anda hanya bisa dilihat oleh Anda dan tidak dipakai melatih model tanpa izin.</p>
      </section>
      <form onSubmit={kirim} className="mx-auto flex w-full max-w-[440px] flex-col gap-[18px] rounded-3xl border bg-card p-9 shadow-sm">
        <Logo className="text-[28px]" />
        <p className="text-[15px] leading-normal text-muted-foreground">
          {jenis === "masuk"
            ? "Skrining kompatibilitas eksipien berbasis bukti. Masuk untuk melihat formula dan riwayat Anda."
            : "Buat akun untuk menyimpan formula privat dan riwayat skrining Anda."}
        </p>
        {jenis === "daftar" && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="nama">Nama</Label>
            <Input id="nama" value={nama} onChange={(e) => setNama(e.target.value)} required={supabaseAktif} className="h-11" autoComplete="name" />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="nama@kampus.ac.id" value={email} onChange={(e) => setEmail(e.target.value)} required={supabaseAktif} className="h-11" autoComplete="email" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sandi">Kata sandi</Label>
          <Input
            id="sandi"
            type="password"
            minLength={8}
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            required={supabaseAktif}
            className="h-11"
            autoComplete={jenis === "masuk" ? "current-password" : "new-password"}
          />
          {jenis === "daftar" && <span className="text-xs text-muted-foreground">Minimal 8 karakter.</span>}
        </div>
        {galat && <p role="alert" className="text-sm text-destructive">{galat}</p>}
        {info && <p role="status" className="text-sm text-hijau">{info}</p>}
        <Button type="submit" disabled={proses} className="h-12 text-base font-semibold">
          {proses ? "Memproses…" : jenis === "masuk" ? "Masuk" : "Daftar"}
        </Button>
        {jenis === "masuk" ? (
          <p className="text-sm text-muted-foreground">
            Belum punya akun? <Link href="/daftar" className="text-primary hover:underline">Daftar gratis</Link>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Sudah punya akun? <Link href="/masuk" className="text-primary hover:underline">Masuk</Link>. Dengan mendaftar Anda menyetujui{" "}
            <Link href="/privasi" className="text-primary hover:underline">kebijakan privasi</Link>.
          </p>
        )}
      </form>
    </main>
  );
}

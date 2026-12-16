"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { useSesi } from "@/components/sesi";
import { supabase, supabaseAktif } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { MODE_DEMO } from "@/lib/demo";

const MENU = [
  { href: "/formula/baru", label: "Formula baru" },
  { href: "/riwayat", label: "Riwayat" },
];

export function Kepala() {
  const jalur = usePathname();
  const router = useRouter();
  const { pengguna, nama, peran, lokal } = useSesi();
  const masuk = lokal || Boolean(pengguna);
  const menu = [...MENU, ...(peran !== "pengguna" ? [{ href: "/admin", label: "Kurasi data" }] : [])];

  async function keluar() {
    if (supabaseAktif) await supabase().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-7 gap-y-3 border-b bg-card px-4 py-3 sm:px-7">
        <Logo />
        {masuk && (
          <nav aria-label="Menu utama" className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:ml-auto sm:w-auto">
            {menu.map((m) => {
              const aktif = jalur === m.href || jalur.startsWith(m.href + "/");
              return (
                <Link
                  key={m.href}
                  href={m.href}
                  aria-current={aktif ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 text-[15px] font-medium transition-colors",
                    aktif ? "bg-secondary text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {m.label}
                </Link>
              );
            })}
          </nav>
        )}
        <div className={cn("ml-auto flex items-center gap-3 text-sm text-muted-foreground", masuk && "sm:ml-0 sm:border-l sm:pl-5")}>
          {lokal ? (
            <span title={MODE_DEMO ? "Riwayat tersimpan di browser ini." : "Supabase belum dikonfigurasi: riwayat tersimpan di browser ini dan basis bukti memakai data draf."} className="rounded-full bg-muted px-3 py-1 text-xs">Mode lokal</span>
          ) : pengguna ? (
            <>
              <Link href="/akun" className="hover:text-foreground">
                {nama}
              </Link>
              <Button variant="outline" size="lg" onClick={keluar}>
                Keluar
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="lg">
                <Link href="/masuk">Masuk</Link>
              </Button>
              <Button asChild size="lg">
                <Link href="/daftar">Daftar</Link>
              </Button>
            </>
          )}
        </div>
      </header>
    </>
  );
}

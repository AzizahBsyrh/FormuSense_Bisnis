"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase, supabaseAktif } from "@/lib/supabase";

export type Peran = "pengguna" | "kurator" | "peninjau" | "admin";

type Sesi = {
  siap: boolean;
  pengguna: User | null;
  nama: string | null;
  peran: Peran;
  izinLatih: boolean;
  lokal: boolean;
  muatUlang: () => Promise<void>;
};

const KonteksSesi = createContext<Sesi | null>(null);

export function PenyediaSesi({ children }: { children: ReactNode }) {
  const [sesi, setSesi] = useState<Omit<Sesi, "muatUlang">>({
    siap: !supabaseAktif,
    pengguna: null,
    nama: null,
    peran: supabaseAktif ? "pengguna" : "admin",
    izinLatih: false,
    lokal: !supabaseAktif,
  });

  async function muat(user: User | null) {
    if (!user) {
      setSesi((s) => ({ ...s, siap: true, pengguna: null, nama: null, peran: "pengguna" }));
      return;
    }
    const { data } = await supabase().from("profil").select("nama, peran, izin_latih").eq("id", user.id).maybeSingle();
    setSesi((s) => ({
      ...s,
      siap: true,
      pengguna: user,
      nama: data?.nama ?? user.email ?? null,
      peran: (data?.peran as Peran) ?? "pengguna",
      izinLatih: data?.izin_latih ?? false,
    }));
  }

  useEffect(() => {
    if (!supabaseAktif) return;
    const sb = supabase();
    sb.auth.getUser().then(({ data }) => muat(data.user));
    const { data } = sb.auth.onAuthStateChange((_e, s) => {
      void muat(s?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const muatUlang = async () => {
    if (!supabaseAktif) return;
    const { data } = await supabase().auth.getUser();
    await muat(data.user);
  };

  return <KonteksSesi value={{ ...sesi, muatUlang }}>{children}</KonteksSesi>;
}

export function useSesi() {
  const s = useContext(KonteksSesi);
  if (!s) throw new Error("useSesi harus dipakai di dalam PenyediaSesi");
  return s;
}

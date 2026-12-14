import { tokenSaatIni } from "./supabase";
import type { BahanRingkas, FormulaMasuk, HasilSkrining } from "./tipe";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "";

async function panggil<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await tokenSaatIni();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");
  const r = await fetch(`${BASE}/api/py${path}`, { ...init, headers });
  if (!r.ok) {
    let pesan = `Server mengembalikan galat ${r.status}`;
    try {
      const j = await r.json();
      if (typeof j.detail === "string") pesan = j.detail;
    } catch {}
    throw new Error(pesan);
  }
  return r.json() as Promise<T>;
}

export const api = {
  bahan: () => panggil<{ versi_data: string; bahan: BahanRingkas[] }>("/bahan"),
  skrining: (f: FormulaMasuk) => panggil<HasilSkrining>("/skrining", { method: "POST", body: JSON.stringify(f) }),
  pubchem: (nama: string) =>
    panggil<{ cid: number; smiles: string; rumus: string; iupac: string; gugus: string[] }>(`/pubchem?nama=${encodeURIComponent(nama)}`),
  analisisSmiles: (smiles: string) =>
    panggil<{ gugus: string[]; svg: string }>("/analisis-smiles", { method: "POST", body: JSON.stringify({ smiles }) }),
  async strukturSvg(kode: string): Promise<string | null> {
    const token = await tokenSaatIni();
    const r = await fetch(`${BASE}/api/py/struktur/${encodeURIComponent(kode)}.svg`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return r.ok ? r.text() : null;
  },
};

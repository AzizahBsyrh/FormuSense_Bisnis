import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** true bila Supabase dikonfigurasi. Tanpa Supabase, aplikasi berjalan di mode lokal (data di browser). */
export const supabaseAktif = Boolean(url && anon);

let klien: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!supabaseAktif) throw new Error("Supabase belum dikonfigurasi");
  if (!klien) klien = createBrowserClient(url!, anon!);
  return klien;
}

export async function tokenSaatIni(): Promise<string | null> {
  if (!supabaseAktif) return null;
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token ?? null;
}

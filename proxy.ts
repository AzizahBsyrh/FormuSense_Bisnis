import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const TERLINDUNG = ["/formula", "/hasil", "/riwayat", "/admin", "/akun"];

/**
 * Memperbarui sesi Supabase di cookie dan mengarahkan pengunjung yang belum masuk
 * ke halaman masuk. Pemeriksaan sebenarnya tetap dilakukan oleh RLS di database.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.next(); // mode lokal

  let response = NextResponse.next({ request });
  const sb = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (daftar) => {
        daftar.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        daftar.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await sb.auth.getUser();
  const jalur = request.nextUrl.pathname;
  if (!data.user && TERLINDUNG.some((p) => jalur === p || jalur.startsWith(p + "/"))) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/masuk";
    tujuan.searchParams.set("lanjut", jalur);
    return NextResponse.redirect(tujuan);
  }
  // Yang sudah masuk tidak perlu melihat halaman masuk/daftar lagi.
  if (data.user && (jalur === "/masuk" || jalur === "/daftar")) {
    const tujuan = request.nextUrl.clone();
    tujuan.pathname = "/";
    tujuan.search = "";
    return NextResponse.redirect(tujuan);
  }
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};

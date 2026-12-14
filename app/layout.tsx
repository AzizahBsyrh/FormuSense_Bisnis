import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Kepala } from "@/components/kepala";
import { PenyediaSesi } from "@/components/sesi";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: { default: "FormuSense", template: "%s · FormuSense" },
  description: "Skrining kompatibilitas eksipien berbasis bukti untuk formulasi sediaan farmasi.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen font-sans">
        <PenyediaSesi>
          <Kepala />
          {children}
          <footer className="mx-auto max-w-6xl px-7 py-10 text-[13px] text-muted-foreground">
            FormuSense · prototipe tim UII ·{" "}
            <a href="/privasi" className="text-primary hover:underline">
              Kebijakan privasi
            </a>
          </footer>
        </PenyediaSesi>
      </body>
    </html>
  );
}

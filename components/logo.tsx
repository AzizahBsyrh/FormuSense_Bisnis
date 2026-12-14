import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("text-2xl font-bold tracking-tight text-foreground", className)} aria-label="FormuSense, beranda">
      <span className="text-primary">Formu</span>Sense
    </Link>
  );
}

import { Suspense } from "react";
import { FormFormula } from "./form-formula";

export const metadata = { title: "Formula baru" };

export default function Halaman() {
  return (
    <Suspense fallback={<p className="p-10 text-center text-muted-foreground">Memuat…</p>}>
      <FormFormula />
    </Suspense>
  );
}

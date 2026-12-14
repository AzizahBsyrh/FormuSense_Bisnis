import { Suspense } from "react";
import { FormAuth } from "@/components/form-auth";

export const metadata = { title: "Daftar" };

export default function Daftar() {
  return (
    <Suspense>
      <FormAuth jenis="daftar" />
    </Suspense>
  );
}

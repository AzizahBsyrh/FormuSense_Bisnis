import { Suspense } from "react";
import { FormAuth } from "@/components/form-auth";

export const metadata = { title: "Masuk" };

export default function Masuk() {
  return (
    <Suspense>
      <FormAuth jenis="masuk" />
    </Suspense>
  );
}

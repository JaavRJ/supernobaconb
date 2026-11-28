import { Suspense } from "react";
import { LiteraturaAdmin } from "@/components/admin/literatura/LiteraturaAdmin";

export default function AdminLiteraturaPage() {
  return (
    <Suspense>
      <LiteraturaAdmin />
    </Suspense>
  );
}

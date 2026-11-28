import { Suspense } from "react";
import { ProcesoAdmin } from "@/components/admin/proceso/ProcesoAdmin";

export default function AdminProcesoPage() {
  return (
    <Suspense>
      <ProcesoAdmin />
    </Suspense>
  );
}

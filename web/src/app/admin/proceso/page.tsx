import { Suspense } from "react";
import { ProcesoAdmin } from "@/components/admin/proceso/ProcesoAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export default function AdminProcesoPage() {
  return (
    <Suspense>
      <ProcesoAdmin />
    </Suspense>
  );
}

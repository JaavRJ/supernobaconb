import { Suspense } from "react";
import { LiteraturaAdmin } from "@/components/admin/literatura/LiteraturaAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export default function AdminLiteraturaPage() {
  return (
    <Suspense>
      <LiteraturaAdmin />
    </Suspense>
  );
}

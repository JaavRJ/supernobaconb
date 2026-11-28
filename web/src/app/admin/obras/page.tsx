import { ObrasAdmin } from "@/components/admin/obras/ObrasAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export default function AdminObrasPage() {
  return <ObrasAdmin />;
}

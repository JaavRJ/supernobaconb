import type { Metadata } from "next";
import { FotosAdmin } from "@/components/admin/fotos/FotosAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export const metadata: Metadata = { title: "Fotos y tienda · Admin" };

export default function AdminFotosPage() {
  return <FotosAdmin />;
}

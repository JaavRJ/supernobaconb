import type { Metadata } from "next";
import { SobreMiAdmin } from "@/components/admin/sobre-mi/SobreMiAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export const metadata: Metadata = { title: "Sobre mí y redes · Admin" };

export default function AdminSobreMiPage() {
  return <SobreMiAdmin />;
}

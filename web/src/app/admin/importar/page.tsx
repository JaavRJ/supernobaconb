import type { Metadata } from "next";
import { Importar } from "@/components/admin/importar/Importar";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export const metadata: Metadata = { title: "Importar · Admin" };

export default function AdminImportarPage() {
  return <Importar />;
}

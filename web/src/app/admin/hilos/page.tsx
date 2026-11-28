import type { Metadata } from "next";
import { HilosAdmin } from "@/components/admin/hilos/HilosAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export const metadata: Metadata = { title: "Hilos y nebulosa · Admin" };

export default function AdminHilosPage() {
  return <HilosAdmin />;
}

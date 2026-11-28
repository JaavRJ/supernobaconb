import type { Metadata } from "next";
import { Newsletter } from "@/components/admin/newsletter/Newsletter";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export const metadata: Metadata = { title: "Newsletter · Admin" };

export default function AdminNewsletterPage() {
  return <Newsletter />;
}

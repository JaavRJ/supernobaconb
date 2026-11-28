import type { Metadata } from "next";
import { FotosAdmin } from "@/components/admin/fotos/FotosAdmin";

export const metadata: Metadata = { title: "Fotos y tienda · Admin" };

export default function AdminFotosPage() {
  return <FotosAdmin />;
}

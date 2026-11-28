import type { Metadata } from "next";
import { SobreMiAdmin } from "@/components/admin/sobre-mi/SobreMiAdmin";

export const metadata: Metadata = { title: "Sobre mí y redes · Admin" };

export default function AdminSobreMiPage() {
  return <SobreMiAdmin />;
}

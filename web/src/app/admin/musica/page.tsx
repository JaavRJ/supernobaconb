import { Suspense } from "react";
import { MusicaAdmin } from "@/components/admin/musica/MusicaAdmin";

// Zona privada del lado del cliente: fuera de la validación de navegación instantánea
export const instant = false;

export default function AdminMusicaPage() {
  return (
    <Suspense>
      <MusicaAdmin />
    </Suspense>
  );
}

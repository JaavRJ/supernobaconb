import { Suspense } from "react";
import { MusicaAdmin } from "@/components/admin/musica/MusicaAdmin";

export default function AdminMusicaPage() {
  return (
    <Suspense>
      <MusicaAdmin />
    </Suspense>
  );
}

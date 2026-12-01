import { Suspense } from "react";
import { Radio } from "@/components/frecuencias/Radio";
import styles from "./page.module.css";

export const metadata = {
  title: "frecuencias",
  // Contenido oculto: no se lista ni se indexa
  robots: { index: false, follow: false },
};

/** NOBA 40.6 FM: el radio del libro nuevo. La página es estática; el estado se pide desde el cliente */
export default function FrecuenciasPage() {
  return (
    <div className={styles.page}>
      <Suspense fallback={<p className={styles.loading}>Buscando la estación…</p>}>
        <Radio />
      </Suspense>
    </div>
  );
}

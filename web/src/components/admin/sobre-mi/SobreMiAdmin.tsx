"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { AboutTab } from "./AboutTab";
import { ContactTab } from "./ContactTab";
import { useSiteAbout } from "./useSiteAbout";
import styles from "./SobreMi.module.css";

const TABS = [
  { id: "sobre-mi", label: "Sobre mí" },
  { id: "redes", label: "Redes y contacto" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Admin del texto de Sobre mí, la bio del kit y las redes (documento `site/about`). */
export function SobreMiAdmin() {
  const [tab, setTab] = useState<TabId>("sobre-mi");
  const site = useSiteAbout();

  const siteTab = (children: (data: NonNullable<typeof site.data>) => React.ReactNode) => {
    if (site.loading) return <p className={styles.note}>Cargando…</p>;
    if (site.error) return <p className={styles.alert}>{site.error}</p>;
    return (
      <>
        {!site.exists ? (
          <p className={styles.notice} role="note">
            Todavía no hay datos en Firestore: se muestra el texto actual del sitio. Al guardar queda en Firestore (puedes importar todo desde{" "}
            <Link href="/admin/importar">Importar</Link>).
          </p>
        ) : null}
        {children(site.data ?? {})}
      </>
    );
  };

  return (
    <AdminPage title="Sobre mí y redes" description="El texto de Sobre mí, la biografía del kit de prensa y las redes del sitio.">
      <div className={styles.tabs} role="tablist" aria-label="Secciones">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`sobremi-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`sobremi-panel-${t.id}`}
            className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Siguen montadas para no perder lo escrito al cambiar de pestaña */}
      <div role="tabpanel" id="sobremi-panel-sobre-mi" aria-labelledby="sobremi-tab-sobre-mi" hidden={tab !== "sobre-mi"}>
        {siteTab((data) => (
          <AboutTab data={data} onSave={site.save} />
        ))}
      </div>
      <div role="tabpanel" id="sobremi-panel-redes" aria-labelledby="sobremi-tab-redes" hidden={tab !== "redes"}>
        {siteTab((data) => (
          <ContactTab data={data} onSave={site.save} />
        ))}
      </div>
    </AdminPage>
  );
}

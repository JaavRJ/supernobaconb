"use client";

import { useState } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { GalleryTab } from "./GalleryTab";
import { ShopTab } from "./ShopTab";
import styles from "./Fotos.module.css";

const TABS = [
  { id: "galeria", label: "Galería" },
  { id: "tienda", label: "Productos" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** Admin de la galería de fotos (`/videos`) y los productos de la tienda (`/tienda`). */
export function FotosAdmin() {
  const [tab, setTab] = useState<TabId>("galeria");

  return (
    <AdminPage title="Fotos y tienda" description="La galería de fotos y los productos que se compran en sitios externos.">
      <div className={styles.tabs} role="tablist" aria-label="Secciones">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`fotos-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`fotos-panel-${t.id}`}
            className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Siguen montadas para no perder lo escrito al cambiar de pestaña */}
      <div role="tabpanel" id="fotos-panel-galeria" aria-labelledby="fotos-tab-galeria" hidden={tab !== "galeria"}>
        <GalleryTab />
      </div>
      <div role="tabpanel" id="fotos-panel-tienda" aria-labelledby="fotos-tab-tienda" hidden={tab !== "tienda"}>
        <ShopTab />
      </div>
    </AdminPage>
  );
}

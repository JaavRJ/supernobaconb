"use client";

import { useState } from "react";
import { site as seed } from "@/content/site";
import { Button } from "@/components/admin/Button";
import { Field } from "@/components/admin/Field";
import { useToast } from "@/components/admin/Toast";
import { isEmail, isHttpUrl } from "./helpers";
import type { AboutData } from "./useSiteAbout";
import styles from "./SobreMi.module.css";

interface ContactTabProps {
  data: AboutData;
  onSave: (part: AboutData) => Promise<void>;
}

/** Redes (Instagram y TikTok) y correo de prensa. */
export function ContactTab({ data, onSave }: ContactTabProps) {
  const toast = useToast();
  const [instagramHandle, setInstagramHandle] = useState((data.instagram ?? seed.instagram).handle);
  const [instagramUrl, setInstagramUrl] = useState((data.instagram ?? seed.instagram).url);
  const [tiktokHandle, setTiktokHandle] = useState((data.tiktok ?? seed.tiktok).handle);
  const [tiktokUrl, setTiktokUrl] = useState((data.tiktok ?? seed.tiktok).url);
  const [email, setEmail] = useState(data.pressEmail ?? seed.pressEmail ?? "");
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const handleError = (v: string) => (v.trim() ? null : "Escribe el usuario (por ejemplo @supernobaconb).");
  const urlError = (v: string) => (isHttpUrl(v) ? null : "Escribe la URL completa (https://…).");
  const emailError = email.trim() && !isEmail(email) ? "Escribe un correo válido." : null;
  const errors = [handleError(instagramHandle), urlError(instagramUrl), handleError(tiktokHandle), urlError(tiktokUrl), emailError];
  const invalid = errors.some(Boolean);

  const submit = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Revisa los campos marcados.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        instagram: { handle: instagramHandle.trim(), url: instagramUrl.trim() },
        tiktok: { handle: tiktokHandle.trim(), url: tiktokUrl.trim() },
        pressEmail: email.trim(),
      });
    } catch {
      // el hook ya avisó del error; se deja el formulario como está
    }
    setSaving(false);
  };

  return (
    <section className={styles.panel} aria-label="Redes y contacto">
      <h2 className={styles.panelTitle}>Redes y contacto</h2>
      <div className={styles.block}>
        <p className={styles.legend}>Instagram</p>
        <div className={styles.twoCols}>
          <Field label="Usuario" required value={instagramHandle} placeholder="@supernobaconb" error={showErrors ? errors[0] : null} onChange={setInstagramHandle} />
          <Field label="URL" type="url" required value={instagramUrl} placeholder="https://…" error={showErrors ? errors[1] : null} onChange={setInstagramUrl} />
        </div>
      </div>
      <div className={styles.block}>
        <p className={styles.legend}>TikTok</p>
        <div className={styles.twoCols}>
          <Field label="Usuario" required value={tiktokHandle} placeholder="@supernobaconb" error={showErrors ? errors[2] : null} onChange={setTiktokHandle} />
          <Field label="URL" type="url" required value={tiktokUrl} placeholder="https://…" error={showErrors ? errors[3] : null} onChange={setTiktokUrl} />
        </div>
      </div>
      <Field
        label="Correo de prensa"
        value={email}
        placeholder="correo@ejemplo.com"
        hint="Si lo dejas vacío, el sitio no muestra correo de prensa."
        error={showErrors ? errors[4] : null}
        onChange={setEmail}
      />
      <div className={styles.row}>
        <Button onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar redes y contacto"}
        </Button>
      </div>
    </section>
  );
}

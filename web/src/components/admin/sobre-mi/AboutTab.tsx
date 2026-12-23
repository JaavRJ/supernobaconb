"use client";

import { useState } from "react";
import { about as seedAbout, bio as seedBio, type About, type Bio } from "@/content/bio";
import { Button } from "@/components/admin/Button";
import { Field } from "@/components/admin/Field";
import { ListEditor, StringListEditor } from "@/components/admin/ListEditor";
import { useToast } from "@/components/admin/Toast";
import type { AboutData } from "./useSiteAbout";
import styles from "./SobreMi.module.css";

interface AboutTabProps {
  data: AboutData;
  onSave: (part: AboutData) => Promise<void>;
}

const isStr = (v: unknown): v is string => typeof v === "string";

/** Un documento a medias (importado o editado a mano) no debe tronar la pestaña: se usa la copia local. */
function isAbout(v: unknown): v is About {
  const a = v as About | undefined;
  return (
    !!a &&
    isStr(a.intro) &&
    isStr(a.closing) &&
    Array.isArray(a.parts) &&
    a.parts.every((p) => !!p && isStr(p.label) && isStr(p.text))
  );
}

function isBioLang(v: unknown): v is Bio {
  const b = v as Bio | undefined;
  return !!b && isStr(b.short) && isStr(b.medium) && Array.isArray(b.long) && b.long.every(isStr);
}

/** Sobre mí (primera persona, por partes) y biografía en tercera persona del kit, en español e inglés. */
export function AboutTab({ data, onSave }: AboutTabProps) {
  return (
    <div className={styles.stack}>
      <AboutCard about={isAbout(data.about) ? data.about : seedAbout} onSave={(about) => onSave({ about })} />
      <p className={styles.notice} role="note">
        El kit de prensa en PDF se arma solo con esta biografía, las redes, las fotos del kit y las obras publicadas. El ZIP de fotos en alta sí se cambia a mano.
      </p>
      <BioCard
        bio={{
          es: isBioLang(data.bio?.es) ? data.bio!.es : seedBio.es,
          en: isBioLang(data.bio?.en) ? data.bio!.en : seedBio.en,
        }}
        onSave={(bio) => onSave({ bio })}
      />
    </div>
  );
}

function AboutCard({ about, onSave }: { about: About; onSave: (about: About) => Promise<void> }) {
  const toast = useToast();
  const [state, setState] = useState<About>(about);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const introError = state.intro.trim() ? null : "Escribe la introducción.";
  const closingError = state.closing.trim() ? null : "Escribe el cierre.";
  const partErrors = state.parts.map((p) => ({
    label: p.label.trim() ? null : "Escribe la etiqueta.",
    text: p.text.trim() ? null : "Escribe el texto.",
  }));
  const invalid = Boolean(introError || closingError) || partErrors.some((e) => e.label || e.text);

  const submit = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Revisa los campos marcados.");
      return;
    }
    setSaving(true);
    try {
      await onSave({
        intro: state.intro.trim(),
        parts: state.parts.map((p) => ({ label: p.label.trim(), text: p.text.trim() })),
        closing: state.closing.trim(),
      });
    } catch {
      // el hook ya avisó del error; se deja el formulario como está
    }
    setSaving(false);
  };

  return (
    <section className={styles.panel} aria-label="Sobre mí">
      <h2 className={styles.panelTitle}>Sobre mí</h2>
      <p className={styles.note}>El texto en primera persona de la página Sobre mí, tal como lo escribes.</p>
      <Field
        label="Introducción"
        type="textarea"
        rows={6}
        required
        value={state.intro}
        error={showErrors ? introError : null}
        onChange={(intro) => setState((s) => ({ ...s, intro }))}
      />
      <div className={styles.block}>
        <p className={styles.legend}>Partes</p>
        <ListEditor<{ label: string; text: string }>
          items={state.parts}
          onChange={(parts) => setState((s) => ({ ...s, parts }))}
          newItem={() => ({ label: "", text: "" })}
          addLabel="Agregar parte"
          itemName="parte"
          emptyText="Sin partes."
          renderItem={(part, index, update) => (
            <div className={styles.stack}>
              <Field
                label="Etiqueta"
                required
                value={part.label}
                error={showErrors ? partErrors[index]?.label : null}
                onChange={(label) => update({ ...part, label })}
              />
              <Field
                label="Texto"
                type="textarea"
                rows={5}
                required
                value={part.text}
                error={showErrors ? partErrors[index]?.text : null}
                onChange={(text) => update({ ...part, text })}
              />
            </div>
          )}
        />
      </div>
      <Field
        label="Cierre"
        type="textarea"
        rows={3}
        required
        value={state.closing}
        error={showErrors ? closingError : null}
        onChange={(closing) => setState((s) => ({ ...s, closing }))}
      />
      <div className={styles.row}>
        <Button onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar Sobre mí"}
        </Button>
      </div>
    </section>
  );
}

type Lang = "es" | "en";
const LANGS: { id: Lang; label: string }[] = [
  { id: "es", label: "Español" },
  { id: "en", label: "Inglés" },
];

function BioCard({ bio, onSave }: { bio: Record<Lang, Bio>; onSave: (bio: Record<Lang, Bio>) => Promise<void> }) {
  const toast = useToast();
  const [state, setState] = useState<Record<Lang, Bio>>(bio);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const patch = (lang: Lang, next: Partial<Bio>) => setState((s) => ({ ...s, [lang]: { ...s[lang], ...next } }));
  const missing = (lang: Lang) =>
    !state[lang].short.trim() || !state[lang].medium.trim() || state[lang].long.length === 0 || state[lang].long.some((p) => !p.trim());
  const invalid = LANGS.some((l) => missing(l.id));

  const submit = async () => {
    setShowErrors(true);
    if (invalid) {
      toast.error("Revisa los campos marcados.");
      return;
    }
    const clean = (b: Bio): Bio => ({ short: b.short.trim(), medium: b.medium.trim(), long: b.long.map((p) => p.trim()) });
    setSaving(true);
    try {
      await onSave({ es: clean(state.es), en: clean(state.en) });
    } catch {
      // el hook ya avisó del error; se deja el formulario como está
    }
    setSaving(false);
  };

  return (
    <section className={styles.panel} aria-label="Biografía del kit">
      <h2 className={styles.panelTitle}>Biografía para el kit de prensa</h2>
      <p className={styles.note}>En tercera persona. Una línea, un párrafo y la versión larga por párrafos, en español y en inglés.</p>
      {LANGS.map(({ id, label }) => (
        <div key={id} className={styles.block}>
          <p className={styles.legend}>{label}</p>
          <Field
            label={`Una línea (${label})`}
            required
            value={state[id].short}
            error={showErrors && !state[id].short.trim() ? "Escribe la línea." : null}
            onChange={(short) => patch(id, { short })}
          />
          <Field
            label={`Un párrafo (${label})`}
            type="textarea"
            rows={6}
            required
            value={state[id].medium}
            error={showErrors && !state[id].medium.trim() ? "Escribe el párrafo." : null}
            onChange={(medium) => patch(id, { medium })}
          />
          <StringListEditor
            label={`Párrafo ${label}`}
            type="textarea"
            addLabel="Agregar párrafo"
            items={state[id].long}
            onChange={(long) => patch(id, { long })}
          />
          {showErrors && (state[id].long.length === 0 || state[id].long.some((p) => !p.trim())) ? (
            <p className={styles.fieldError} role="alert">
              La versión larga necesita al menos un párrafo y ninguno vacío.
            </p>
          ) : null}
        </div>
      ))}
      <div className={styles.row}>
        <Button onClick={submit} disabled={saving}>
          {saving ? "Guardando…" : "Guardar biografía"}
        </Button>
      </div>
    </section>
  );
}

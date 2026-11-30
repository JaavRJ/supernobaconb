import { withBasePath } from "@/lib/base-path";
import { spoilers } from "@/content/spoilers";
import styles from "./Spoilers.module.css";

/** Lista discreta de spoilers sonoros de una zona; usa el audio del navegador para no tocar el reproductor del sitio */
export function Spoilers() {
  const zone = "todos";
  const items = spoilers;
  if (items.length === 0) return null;

  return (
    <section className={styles.spoilers} aria-labelledby={`spoilers-${zone}`}>
      <h2 id={`spoilers-${zone}`} className={styles.heading}>
        frecuencias
      </h2>
      <ul className={styles.list}>
        {items.map((s) => (
          <li key={s.id} id={`spoiler-${s.id}`} className={styles.item}>
            <span className={styles.title}>
              {s.title} <span className={styles.note}>· {s.note}</span>
            </span>
            <audio className={styles.audio} controls preload="none" src={withBasePath(s.src)}>
              <a href={withBasePath(s.src)}>Descargar {s.title}</a>
            </audio>
          </li>
        ))}
      </ul>
    </section>
  );
}

import Link from "next/link";
import { EraTheme } from "@/components/theme/EraTheme";
import { getEra } from "@/content";
import { superlibro, type SuperlibroBlock, type SuperlibroChapter } from "@/content/superlibro2";
import styles from "./page.module.css";

export const metadata = {
  title: "superlibro 2",
  description: "Un vistazo al Acto I.",
  // Es un secreto de la nebulosa: no se lista ni se indexa
  robots: { index: false, follow: false },
};

/** Nombre de archivo de un capítulo: 01_noba-40-6-fm.txt */
function fileName(chapter: SuperlibroChapter): string {
  const slug = chapter.title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${String(chapter.number).padStart(2, "0")}_${slug}.txt`;
}

function Block({ block }: { block: SuperlibroBlock }) {
  if (block.t === "break") return <p className={styles.break} aria-hidden="true">· · ·</p>;
  if (block.t === "capsule") return <p className={styles.capsule}>{block.text}</p>;
  return <p className={block.text.startsWith("—") ? styles.dialogue : styles.p}>{block.text}</p>;
}

/** Vistazo del Acto I del libro siguiente, como una terminal; la estética final aún no está decidida */
export default function Superlibro2Page() {
  const era = getEra("era-2");
  if (!era) throw new Error("Falta la era era-2 en @/content");

  return (
    <EraTheme era={era}>
      <div className={styles.page} data-era-page>
        <article className={styles.terminal}>
          <div className={styles.bar}>superlibro2 — transmisión interceptada</div>

          <div className={styles.body}>
            <p className={styles.cmd}>
              <span className={styles.prompt}>$</span> cat LEEME.txt
            </p>
            <p className={styles.out}>{superlibro.act}</p>
            <p className={styles.out}>Borrador. Vistazo a los primeros {superlibro.chapters.length} capítulos.</p>
            <p className={styles.out}>Todo puede cambiar antes de publicarse.</p>

            <p className={styles.cmd}>
              <span className={styles.prompt}>$</span> ls
            </p>
            <ul className={styles.files}>
              {superlibro.chapters.map((chapter) => (
                <li key={chapter.number}>
                  <a href={`#cap-${chapter.number}`}>{fileName(chapter)}</a>
                </li>
              ))}
            </ul>

            {superlibro.chapters.map((chapter) => (
              <section key={chapter.number} className={styles.chapter} aria-labelledby={`cap-${chapter.number}`}>
                <h2 id={`cap-${chapter.number}`} className={styles.cmd}>
                  <span className={styles.prompt}>$</span> cat {fileName(chapter)}
                </h2>
                <p className={styles.chapterTitle}>{chapter.title.toUpperCase()}</p>
                {chapter.blocks.map((block, i) => (
                  <Block key={i} block={block} />
                ))}
              </section>
            ))}

            <p className={styles.cmd}>
              <span className={styles.prompt}>$</span> <span className={styles.cursor} aria-hidden="true" />
            </p>
            <p className={styles.out}>Fin del vistazo. El resto sigue en la nube.</p>
            <p className={styles.out}>
              <Link href="/" className={styles.back}>
                ← volver al cielo
              </Link>
            </p>
          </div>
        </article>
      </div>
    </EraTheme>
  );
}

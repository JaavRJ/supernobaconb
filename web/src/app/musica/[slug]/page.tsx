import { notFound } from "next/navigation";
import { ReleaseView } from "@/components/music/ReleaseView";
import { JsonLd } from "@/components/seo/JsonLd";
import { EraTheme } from "@/components/theme/EraTheme";
import { getEra } from "@/content";
import { content, type Content } from "@/lib/content";
import { pageMetadata } from "@/lib/seo/metadata";
import { musicSchema } from "@/lib/seo/schema";

/** La primera visita a un slug no listado espera la página completa (y su 404) */
export const ensureStatic = "navigation";

/** Los slugs se conocen de antemano y el 404 de los desconocidos depende de `params`, así que la ruta puede bloquear al navegar */
export const instant = false;

export async function generateStaticParams() {
  const c = await content();
  return c.getWorksByConstellation("supernoba").map((w) => ({ slug: w.id }));
}

function findSong(c: Content, slug: string) {
  const work = c.getWork(slug);
  return work && work.constellation === "supernoba" && !work.hidden ? work : undefined;
}

export async function generateMetadata({ params }: PageProps<"/musica/[slug]">) {
  const { slug } = await params;
  const work = findSong(await content(), slug);
  if (!work) return {};
  return pageMetadata({
    title: work.title,
    description: work.summary,
    path: work.href,
    image: work.coverUrl ? { url: work.coverUrl, alt: `Portada de ${work.title}` } : undefined,
    type: "music.song",
  });
}

export default async function MusicaWorkPage({ params }: PageProps<"/musica/[slug]">) {
  const { slug } = await params;
  const c = await content();
  const work = findSong(c, slug);
  if (!work) notFound();

  const era = getEra(work.era) ?? null;

  return (
    <EraTheme era={era}>
      <JsonLd data={musicSchema(work)} />
      <ReleaseView work={work} era={era} tracks={c.toPlayerTracks(c.getTracksForWork(work.id))} />
    </EraTheme>
  );
}

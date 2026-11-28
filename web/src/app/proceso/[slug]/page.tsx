import { notFound } from "next/navigation";
import { DiaryEntryView } from "@/components/diary/DiaryEntryView";
import { ProjectView } from "@/components/projects/ProjectView";
import { content, type Content } from "@/lib/content";
import { pageMetadata } from "@/lib/seo/metadata";

/** La primera visita a un slug no listado espera la página completa (y su 404) */
export const ensureStatic = "navigation";

/** Los slugs se conocen de antemano y el 404 de los desconocidos depende de `params`, así que la ruta puede bloquear al navegar */
export const instant = false;

export async function generateStaticParams() {
  const c = await content();
  const projects = c.getWorksByConstellation("jabi").filter((w) => w.type === "proyecto");
  return [...c.getDiary(), ...projects].map((item) => ({ slug: item.id }));
}

function findProject(c: Content, slug: string) {
  const work = c.getWork(slug);
  if (!work || work.constellation !== "jabi" || work.type !== "proyecto" || work.hidden) {
    return undefined;
  }
  const detail = c.getProjectDetail(work.id);
  return detail ? { work, detail } : undefined;
}

export async function generateMetadata({ params }: PageProps<"/proceso/[slug]">) {
  const { slug } = await params;
  const c = await content();
  const entry = c.getDiaryEntry(slug);
  if (entry) {
    const photo = entry.images?.[0];
    return pageMetadata({
      title: entry.title,
      description: entry.paragraphs[0],
      path: `/proceso/${entry.id}`,
      image: photo ? { url: photo.src, alt: photo.alt } : undefined,
      type: "article",
    });
  }
  const project = findProject(c, slug);
  if (!project) return {};
  const { work } = project;
  return pageMetadata({
    title: work.title,
    description: work.summary,
    path: `/proceso/${work.id}`,
    image: work.coverUrl ? { url: work.coverUrl, alt: `Portada de ${work.title}` } : undefined,
  });
}

export default async function ProcesoSlugPage({ params }: PageProps<"/proceso/[slug]">) {
  const { slug } = await params;
  const c = await content();

  const entry = c.getDiaryEntry(slug);
  if (entry) return <DiaryEntryView entry={entry} />;

  const project = findProject(c, slug);
  if (!project) notFound();

  return <ProjectView work={project.work} detail={project.detail} />;
}

import type { ProjectDetail } from "@/types/content";

/** Fichas de los proyectos de Jabi (hoy solo la web) */
export const projectDetails: ProjectDetail[] = [
  {
    workId: "supernobaconb-web",
    tagline: "El lector de Brillo de una Estrella Muerta y el cielo donde viven todas las obras.",
    role: "Diseño, desarrollo y contenido",
    paragraphs: [
      "Empezó como el lugar para publicar Brillo de una Estrella Muerta por partes, con un lector hecho a la medida del libro. Hoy es la casa de todo lo que hago: el libro, la música y el proceso, acomodados como estrellas en tres constelaciones.",
      "El lector tiene dos modos, páginas y continuo, y guarda resaltados, citas, marcadores y el punto de lectura en la cuenta de Google de cada lector. Las notas del autor aparecen sobre el texto y cada parte abre con su antesala de fragmentos y fotos.",
      "El reproductor propio sigue sonando al cambiar de página, y entre las estrellas hay secretos que no aparecen en ningún menú.",
    ],
    highlights: [
      "Lector con modo páginas y modo continuo",
      "Resaltados, citas y marcadores sincronizados con la cuenta",
      "Publicación escalonada de las cuatro partes",
      "Reproductor que no se corta al navegar",
      "Puzzles ocultos",
    ],
    stack: ["Next.js", "React", "TypeScript", "Firebase", "Firestore", "CSS Modules"],
    screenshots: [
      {
        src: "/proceso/supernobaconb-web/portada.webp",
        width: 1600,
        height: 933,
        alt: "Portada del sitio: el nombre SUPERNOBA con la estrella-brújula sobre un cielo nocturno y el aviso de lo último publicado",
        caption: "La portada",
      },
      {
        src: "/proceso/supernobaconb-web/libro.webp",
        width: 1600,
        height: 933,
        alt: "Página del libro con el título Brillo de una Estrella Muerta en letra uncial sobre negro",
        caption: "El libro",
      },
      {
        src: "/proceso/supernobaconb-web/lector.webp",
        width: 1600,
        height: 933,
        alt: "Lector abierto en la Parte 3, con su índice de capítulos y la barra de lectura",
        caption: "El lector",
      },
      {
        src: "/proceso/supernobaconb-web/sencillo.webp",
        width: 1600,
        height: 933,
        alt: "Página del sencillo nohablobien / part3 con su portada y el botón Escuchar",
        caption: "Un sencillo",
      },
    ],
    repo: { url: "https://github.com/JaavRJ/supernobaconb" },
    demo: { url: "https://supernobaconb.web.app", label: "Versión en línea" },
  },
  {
    workId: "somoshunder",
    tagline: "Páginas gratis para artistas que van por su cuenta, de cualquier disciplina.",
    role: "Páginas y sistema, con Horchoata y Alberto",
    paragraphs: [
      "Somos Hunder es un equipo de la Ciudad de México que arma una página propia, en somoshunder.com/@tunombre, para artistas independientes: música, escritura, artes visuales, danza, teatro, foto, cine. Cada página se diseña a partir de la obra de quien la pide, no de una plantilla.",
      "Nació como respuesta a pagar dominio, servidor y diseño, o a conformarse con una lista de enlaces en un sitio que no es de uno. Es gratis; quien quiera y pueda da una aportación voluntaria, y si no, el puesto va igual.",
      "No hay registro abierto: cada solicitud la lee una persona del equipo, que escribe al artista antes de armar su puesto. No son disquera, agencia ni plataforma de redes, y no se queda con los derechos de nadie. El primer puesto, el SH-001, es el de este sitio.",
    ],
    highlights: [
      "Una página a la medida por artista, en somoshunder.com/@nombre",
      "Gratis; la aportación es voluntaria",
      "Cada solicitud la revisa una persona, sin registro abierto",
      "Sin anuncios, sin venta de datos y sin ceder derechos",
    ],
    stack: [],
    screenshots: [],
    repo: { private: true },
    demo: { url: "https://somoshunder.com", label: "Ver Somos Hunder" },
  },
];

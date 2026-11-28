/** Secciones del admin: las usan la navegación del encabezado y la portada */
export interface AdminSection {
  href: string;
  label: string;
  description: string;
}

export const adminSections: AdminSection[] = [
  { href: "/admin/obras", label: "Obras", description: "Vista general de todas las obras y su lugar en el cielo." },
  { href: "/admin/musica", label: "Música", description: "Sencillos, EP y álbumes con sus canciones y videos." },
  { href: "/admin/literatura", label: "Literatura", description: "Libros (partes, texto y notas) y escritos." },
  { href: "/admin/proceso", label: "Proceso", description: "supernobaconb.web, otros proyectos y el diario." },
  { href: "/admin/hilos", label: "Hilos y nebulosa", description: "Conexiones entre obras y señales de la nebulosa." },
  { href: "/admin/fotos", label: "Fotos y tienda", description: "Galería y productos." },
  { href: "/admin/sobre-mi", label: "Sobre mí y redes", description: "Biografía, redes y contacto." },
  { href: "/admin/newsletter", label: "Newsletter", description: "Suscriptores y descarga de la lista." },
  { href: "/admin/importar", label: "Importar", description: "Pasar el contenido local a Firestore." },
];

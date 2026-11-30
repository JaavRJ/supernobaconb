/** Spoilers sonoros: composiciones nuevas. Viven en la página oculta /frecuencias; cómo se llega a ella está por decidir (docs/BRIEF-MAPA-Y-SPOILERS.md). */
export interface Spoiler {
  id: string;
  title: string;
  /** Texto corto junto al título */
  note: string;
  /** Ruta bajo /public */
  src: string;
  /** Zona a la que pertenece el audio (la música va en Supernoba) */
  zone: "supernoba";
}

export const spoilers: Spoiler[] = [
  { id: "brillo", title: "Brillo", note: "completa", src: "/audio/frecuencias/brillo.mp3", zone: "supernoba" },
  { id: "lucasg", title: "Para Lucas G.", note: "fragmento", src: "/audio/frecuencias/lucasg.mp3", zone: "supernoba" },
  { id: "racca", title: "Para Racca", note: "fragmento", src: "/audio/frecuencias/racca.mp3", zone: "supernoba" },
  { id: "personaje", title: "Personaje", note: "fragmento", src: "/audio/frecuencias/personaje.mp3", zone: "supernoba" },
  { id: "08-05-26", title: "08_05_26", note: "fragmento", src: "/audio/frecuencias/08-05-26.mp3", zone: "supernoba" },
];

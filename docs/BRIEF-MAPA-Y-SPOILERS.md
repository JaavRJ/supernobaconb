# Brief para Opus — mapa estelar 3D y spoilers ocultos

> Escrito el 29 de noviembre de 2026, para decidir y construir antes del 1 de diciembre (aniversario de BDUEM).
> El artista pidió **no implementar nada de esto todavía**: Opus decide qué hacer y cómo.

## Lo que el artista pidió (en sus palabras, resumido)

1. Un vistazo del Acto I del libro nuevo, en **la nube dispersa** (la nebulosa de la era 2). La estética del libro aún no está decidida: es un súper borrador.
2. Agregar somoshunder.com en **Jabi**.
3. Compartir demos y spoilers (audios). "Todo es spoiler": van en su zona (la música, en Supernoba), **no tan visibles**.
4. Quiere que lo nuevo "salga en el mapa estelar", pero **como contenido oculto**: hay que hacer algo, o dar clic en algo no obvio, para acceder. No debe verse como estrellas normales ni como una sección que ocupa espacio en Música.
5. El mapa actual le parece **"horriblemente mal construido"**. Lo quería **3D, como los mapas de galaxia de los videojuegos de Star Wars** (referencias en `docs/referencias-mapa/`).

> **2026-11-30:** la decisión 3 (mapa 3D) quedó aceptada por el artista; el detalle está en [TAREAS.md](TAREAS.md), AN-07. La decisión 1 (acceso a los audios) sigue aparte, en AN-06.

## Qué ya está hecho

| Pieza | Dónde | Estado |
|---|---|---|
| Vistazo del libro (caps. 1 a 4 del Acto I, estilo terminal, nombre clave "superlibro 2") | `web/src/app/superlibro2/`, texto en `web/src/content/superlibro2.ts` | Hecho, página oculta (`noindex`) |
| Enlace desde la nebulosa | Panel de la señal, enlace "Seguir la señal →"; viene de `Era.signalHref` en `web/src/content/eras.ts` | Hecho |
| Somos Hunder en Jabi | Obra `somoshunder` en `web/src/content/works.ts` y ficha en `projects.ts` | Hecho en la semilla local |
| Audios en MP3 | `web/public/audio/frecuencias/` (5 archivos) | Hecho |
| Página oculta con los audios | `web/src/app/frecuencias/page.tsx`, datos en `web/src/content/spoilers.ts` | Hecha, **sin ningún enlace que lleve a ella** |

Se revirtieron a propósito las estrellas de los spoilers en el mapa y la sección "spoilers" visible en Música: al artista no le gustó cómo se veían.

## Los audios

| Archivo | Origen | Contenido |
|---|---|---|
| `brillo.mp3` | `v17_pao_Master.wav` | Completa (2:26) |
| `lucasg.mp3` | `paralucasg_181026_v2_instrumental.wav` | Fragmento 30 s |
| `racca.mp3` | `pararacca_demo_v1.wav` | Fragmento 30 s |
| `personaje.mp3` | `personaje_241126.wav` | Fragmento 30 s |
| `08-05-26.mp3` | `08_05_26.wav` | Fragmento 30 s. **No tiene nombre**: el título que se muestra es el del archivo |

Son composiciones propias que el artista planea para otros artistas. Los fragmentos duran 30 s, sin fundidos, y empiezan en un punto con música (lucasg y 08_05_26 en el 0:10, racca en el 0:31, personaje en el 0:23). Los WAV originales están en `C:\Users\javis\Desktop\BDUEM Music\SUPERNOBA1\` (accesos directos en `Desktop\1ro_dic_supernoba`).

## Decisiones que le tocan a Opus

1. **Cómo se llega a los audios (spoilers).** Un gesto no obvio dentro del mapa o de la constelación Supernoba (por ejemplo, un objeto casi invisible, una secuencia de clics, un hover raro). Debe ser accesible por teclado si es posible y no debe indexarse. Hoy la página `/frecuencias` existe pero nada la enlaza.
2. **Si el libro también tiene un acceso propio en el mapa** o se queda solo en la señal de la nebulosa.
3. **El mapa 3D.** Hoy es un SVG 2D (`web/src/components/sky/`: `Sky.tsx`, `SkyInteractive.tsx`, `layout.ts`). Decidir si se reconstruye en 3D (por ejemplo con three.js o react-three-fiber) con cámara orbital, profundidad y las tres constelaciones (Jabi, noba, Supernoba) como zonas, o si se mejora por pasos. Mantener: accesibilidad, orientación vertical en móvil, las nebulosas con su panel de señal, los hilos entre obras y la privacidad de la nebulosa (no revela nombre de era ni obras).
4. **Alcance antes del 1 de diciembre.** Qué entra ese día y qué queda para después.

## Restricciones técnicas que conviene saber

- `web/AGENTS.md`: este Next.js (16.x) tiene cambios que rompen lo conocido. Leer `web/node_modules/next/dist/docs/` antes de escribir código de Next.
- El sitio vive bajo `/@supernoba` (`basePath`). Los enlaces y recursos deben pasar por `withBasePath` (`web/src/lib/base-path.ts`).
- Cache Components activo: los datos dinámicos de componentes de servidor necesitan `<Suspense>` o `"use cache"`.
- **Firestore manda sobre la semilla local.** `getContent()` usa la semilla solo si la colección de Firestore viene vacía. Por eso una obra nueva en `works.ts` no se ve ni en desarrollo hasta importarla desde Admin → Importar ("Faltan N"). No escribir en Firestore de producción sin que el artista lo pida.
- Las estrellas salen de las obras no ocultas (`Work.hidden`). Las obras en una era `nebulosa` no entran al sitemap (`web/src/lib/seo/public-pages.ts`).
- Hay una estrella oculta de ejemplo: `0618am`, de tipo puzzle, con `hidden: true`.
- Hay cambios del artista sin commit en `.gitignore`, `docs/TAREAS.md` y `web/next.config.ts`, y la carpeta `promocion/`. No mezclarlos en un commit de esto.
- Verificación: `tsc --noEmit` y `eslint src` pasan con lo actual. El servidor de desarrollo usa `.claude/launch.json` (nombre `web`); sale en el puerto 3000 o el siguiente libre.

## Pendiente del artista (no de Opus)

- Importar en Admin → Importar la obra y la ficha de Somos Hunder.
- Confirmar el nombre del libro ("superlibro 2" es un nombre clave) y el del audio `08_05_26`.
- Revisar el texto de Somos Hunder en Jabi (se escribió con lo que dice somoshunder.com).
- Confirmar que las personas para quienes son las composiciones están de acuerdo con que se compartan.

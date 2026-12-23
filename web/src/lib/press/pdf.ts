import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { cacheLife } from "next/cache";
import { degrees, PDFDocument, PDFString, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import sharp from "sharp";
import { site } from "@/content/site";
import { content, type ContentSnapshot } from "@/lib/content";
import { absoluteUrl } from "@/lib/site-url";
import type { Work, WorkType } from "@/types/content";
import type { KitLang } from "./files";

const FONTS_DIR = path.join(process.cwd(), "src", "lib", "book", "fonts");
const PUBLIC_DIR = path.join(process.cwd(), "public");

/** A4 en puntos */
const PAGE_W = 595.28;
const PAGE_H = 841.89;
const LEFT = 74;
const RIGHT = PAGE_W - 51;
const TOP = PAGE_H - 51;
const BOTTOM = 48;
const WIDTH = RIGHT - LEFT;
const GAP = 24;
const COLUMN = (WIDTH - GAP) / 2;

const BLACK = rgb(0, 0, 0);
const LIGHT = rgb(0.93, 0.93, 0.93);
const TEXT = rgb(0.85, 0.85, 0.85);
const MUTED = rgb(0.62, 0.62, 0.62);
const LINE = rgb(0.2, 0.2, 0.2);
const WARM = rgb(0.949, 0.851, 0.651);
const PAPER = rgb(0.957, 0.957, 0.945);

const RELEASE_TYPES: WorkType[] = ["sencillo", "ep", "album"];

const T = {
  es: {
    title: "Supernoba — Kit de prensa",
    facets: "el que piensa · el que escribe · el que canta",
    tags: "MÚSICA · LITERATURA",
    place: "ESTADO DE MÉXICO",
    about: "Sobre Supernoba",
    music: "Música",
    book: "Libro",
    contact: "Contacto y links",
    site: "Sitio oficial",
    press: "Correo",
    buy: (store: string) => `Comprar en ${store}`,
    types: { sencillo: "Sencillo", ep: "EP", album: "Álbum" } as Partial<Record<WorkType, string>>,
    photos: "Fotos y portadas en alta resolución: supernoba-fotos-prensa.zip, en la página Sobre mí del sitio.",
    locale: "es-MX",
  },
  en: {
    title: "Supernoba — Press kit",
    facets: "the one who thinks · the one who writes · the one who sings",
    tags: "MUSIC · LITERATURE",
    place: "STATE OF MEXICO, MEXICO",
    about: "About Supernoba",
    music: "Music",
    book: "Book",
    contact: "Contact & links",
    site: "Official website",
    press: "Email",
    buy: (store: string) => `Buy on ${store}`,
    types: { sencillo: "Single", ep: "EP", album: "Album" } as Partial<Record<WorkType, string>>,
    photos: "High-resolution photos and artwork: supernoba-fotos-prensa.zip, on the site's About page.",
    locale: "en-US",
  },
};

/** El contenido solo está en español: descripción en inglés de los libros que la tienen */
const BOOK_TEXT_EN: Record<string, string> = {
  bduem:
    "A novel in four parts. Nebula: birth of the idea of art · Red Giant: growth of the idea of love · Supernoba: death of the idea of dreaming · White Dwarf: sacrifice of the idea of memory.",
};

type KitData = Pick<ContentSnapshot, "works" | "photos" | "products" | "bio" | "contact">;

interface Fonts {
  regular: PDFFont;
  italic: PDFFont;
  bold: PDFFont;
  cinzel: PDFFont;
  uncial: PDFFont;
}

interface Picture {
  image: PDFImage;
  width: number;
  height: number;
}

interface Word {
  text: string;
  font: PDFFont;
}

/** Bytes de una imagen de `public/` o de Cloudinary */
async function readImage(src: string): Promise<Buffer> {
  if (src.startsWith("/")) {
    const file = path.join(PUBLIC_DIR, src);
    if (!file.startsWith(PUBLIC_DIR + path.sep)) throw new Error("Ruta fuera de public/");
    return readFile(file);
  }
  const url = new URL(src);
  if (url.protocol !== "https:" || url.hostname !== "res.cloudinary.com") throw new Error("Origen no permitido");
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

function wrap(words: Word[], size: number, maxWidth: number): Word[][] {
  const lines: Word[][] = [];
  let line: Word[] = [];
  let used = 0;
  for (const word of words) {
    const width = word.font.widthOfTextAtSize(word.text, size);
    const space = line.length ? word.font.widthOfTextAtSize(" ", size) : 0;
    if (line.length && used + space + width > maxWidth) {
      lines.push(line);
      line = [];
      used = 0;
    }
    used += (line.length ? space : 0) + width;
    line.push(word);
  }
  if (line.length) lines.push(line);
  return lines;
}

const toWords = (text: string, font: PDFFont): Word[] =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => ({ text: t, font }));

/** Párrafo de la bio: la primera palabra seguida de punto ("Música.") va en negritas y los títulos de obras en cursiva */
function bioWords(text: string, titles: string[], fonts: Fonts): Word[] {
  const lead = /^\p{L}+\.(?=\s)/u.exec(text)?.[0] ?? "";
  let rest = text.slice(lead.length);
  const words = toWords(lead, fonts.bold);
  while (rest) {
    const next = titles
      .map((title) => ({ title, at: rest.indexOf(title) }))
      .filter((m) => m.at !== -1)
      .sort((a, b) => a.at - b.at || b.title.length - a.title.length)[0];
    if (!next) {
      words.push(...toWords(rest, fonts.regular));
      break;
    }
    words.push(...toWords(rest.slice(0, next.at), fonts.regular));
    // La puntuación pegada al título se queda en su misma palabra
    const tail = /^[^\s]*/.exec(rest.slice(next.at + next.title.length))![0];
    words.push(...toWords(next.title + tail, fonts.italic));
    rest = rest.slice(next.at + next.title.length + tail.length);
  }
  return words;
}

function drawWords(page: PDFPage, words: Word[], x: number, y: number, size: number, color = TEXT) {
  let cx = x;
  for (const { text, font } of words) {
    page.drawText(text, { x: cx, y, size, font, color });
    cx += font.widthOfTextAtSize(`${text} `, size);
  }
}

function spacedWidth(text: string, font: PDFFont, size: number, tracking: number): number {
  return [...text].reduce((sum, c) => sum + font.widthOfTextAtSize(c, size) + tracking, -tracking);
}

function drawSpaced(page: PDFPage, text: string, x: number, y: number, font: PDFFont, size: number, tracking: number, color = MUTED) {
  let cx = x;
  for (const c of text) {
    page.drawText(c, { x: cx, y, size, font, color });
    cx += font.widthOfTextAtSize(c, size) + tracking;
  }
}

/** Zona de la página que abre un link */
function addLink(doc: PDFDocument, page: PDFPage, url: string, x: number, y: number, width: number, height: number) {
  const annotation = doc.context.register(
    doc.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [x, y, x + width, y + height],
      Border: [0, 0, 0],
      A: { Type: "Action", S: "URI", URI: PDFString.of(encodeURI(decodeURI(url))) },
    }),
  );
  page.node.addAnnot(annotation);
}

/** Texto subrayado que abre un link; se achica si no cabe */
function drawLink(doc: PDFDocument, page: PDFPage, label: string, url: string, x: number, y: number, font: PDFFont, maxWidth: number, color = TEXT) {
  const natural = font.widthOfTextAtSize(label, 11);
  const size = natural > maxWidth ? (11 * maxWidth) / natural : 11;
  const width = Math.min(natural, maxWidth);
  page.drawText(label, { x, y, size, font, color });
  page.drawLine({ start: { x, y: y - 2.5 }, end: { x: x + width, y: y - 2.5 }, thickness: 0.4, color: MUTED });
  addLink(doc, page, url, x, y - 4, width, 15);
}

/** Polaroid girada alrededor de su centro */
function drawPolaroid(page: PDFPage, pic: Picture, cx: number, cy: number, width: number, angle: number) {
  const pad = width * 0.05;
  const foot = pad * 3.2;
  const imageW = width - pad * 2;
  const imageH = (imageW * pic.height) / pic.width;
  const height = imageH + pad + foot;
  const a = (angle * Math.PI) / 180;
  const at = (dx: number, dy: number) => ({
    x: cx + dx * Math.cos(a) - dy * Math.sin(a),
    y: cy + dx * Math.sin(a) + dy * Math.cos(a),
  });
  page.drawRectangle({ ...at(-width / 2, -height / 2), width, height, rotate: degrees(angle), color: PAPER });
  page.drawImage(pic.image, {
    ...at(-imageW / 2, -height / 2 + foot),
    width: imageW,
    height: imageH,
    rotate: degrees(angle),
  });
  // Los lectores de PDF no suavizan el borde de una imagen girada: un filo del color del papel lo cubre
  page.drawRectangle({
    ...at(-imageW / 2, -height / 2 + foot),
    width: imageW,
    height: imageH,
    rotate: degrees(angle),
    borderColor: PAPER,
    borderWidth: 2.6,
  });
}

const DUST = [
  [0.04, 0.18], [0.82, 0.09], [0.64, 0.31], [0.33, 0.72], [0.91, 0.58],
  [0.22, 0.91], [0.52, 0.84], [0.74, 0.76], [0.06, 0.46], [0.46, 0.06],
];

/** Links con texto legible: sin protocolo, `www.`, ni barra final */
const readable = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Arma el PDF; `complete` es falso si alguna imagen no se pudo leer */
async function createKit(c: KitData, lang: KitLang, today: string): Promise<{ bytes: Uint8Array; complete: boolean }> {
  const t = T[lang];
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = async (name: string) => doc.embedFont(await readFile(path.join(FONTS_DIR, name)), { subset: true });
  const fonts: Fonts = {
    regular: await font("CormorantGaramond-Regular.ttf"),
    italic: await font("CormorantGaramond-Italic.ttf"),
    bold: await font("CormorantGaramond-SemiBold.ttf"),
    cinzel: await font("CinzelDecorative-Regular.ttf"),
    uncial: await font("UncialAntiqua-Regular.ttf"),
  };
  doc.setTitle(t.title);
  doc.setAuthor("Supernoba");
  doc.setCreator("Supernoba");
  doc.setProducer("Supernoba");
  doc.setLanguage(t.locale);

  let complete = true;
  /** Una imagen que falla se omite: el kit sale sin ella y se vuelve a intentar pronto */
  const picture = async (src: string | undefined, options: { gray?: boolean; ratio?: number } = {}): Promise<Picture | null> => {
    if (!src) return null;
    try {
      let img = sharp(await readImage(src)).rotate();
      img = options.ratio
        ? img.resize({ width: 560, height: Math.round(560 * options.ratio), fit: "cover" })
        : img.resize({ width: 640, height: 900, fit: "inside", withoutEnlargement: true });
      if (options.gray) img = img.grayscale();
      const { data, info } = await img.flatten({ background: "#000" }).jpeg({ quality: 80 }).toBuffer({ resolveWithObject: true });
      return { image: await doc.embedJpg(data), width: info.width, height: info.height };
    } catch (error) {
      console.warn(`[prensa] imagen omitida: ${src}`, error);
      complete = false;
      return null;
    }
  };

  const published = c.works.filter((w) => !w.hidden && w.releaseDate && w.releaseDate <= today);
  const newest = (a: Work, b: Work) => b.releaseDate!.localeCompare(a.releaseDate!);
  const releases = published.filter((w) => RELEASE_TYPES.includes(w.type)).sort(newest);
  const books = published.filter((w) => w.type === "libro").sort(newest);
  const kitPhotos = c.photos.filter((p) => p.source === "kit" && p.id !== "retrato");

  const star = await picture("/brand/estrella.jpg");
  const portrait = await picture(c.photos.find((p) => p.id === "retrato")?.src ?? "/fotos/retrato.webp", { gray: true });
  const bookPhoto = await picture(kitPhotos[0]?.src, { gray: true, ratio: 1 });
  const strip = (await Promise.all(kitPhotos.slice(1, 3).map((p) => picture(p.src, { gray: true, ratio: 1 })))).filter((p) => p !== null);
  const covers = await Promise.all(releases.map((w) => picture(w.coverSmallUrl ?? w.coverUrl, { ratio: 1 })));

  let page!: PDFPage;
  let y = 0;
  const newPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: BLACK });
    DUST.forEach(([dx, dy], i) =>
      page.drawCircle({ x: dx * PAGE_W, y: (1 - dy) * PAGE_H, size: i % 3 === 2 ? 0.7 : 0.45, color: rgb(0.55, 0.55, 0.55) }),
    );
    // Rótulo vertical del margen
    const tracking = 5;
    let sy = (PAGE_H - spacedWidth("SUPERNOBA", fonts.regular, 8.5, tracking)) / 2;
    for (const ch of "SUPERNOBA") {
      page.drawText(ch, { x: 37, y: sy, size: 8.5, font: fonts.regular, color: MUTED, rotate: degrees(90) });
      sy += fonts.regular.widthOfTextAtSize(ch, 8.5) + tracking;
    }
    y = TOP;
  };
  const ensure = (height: number) => {
    if (y - height < BOTTOM) newPage();
  };
  /** Título de sección; `next` es el alto del primer bloque, para no dejar el título solo al final de la página */
  const heading = (text: string, next: number) => {
    ensure(next + 36);
    drawSpaced(page, text.toLocaleUpperCase(t.locale), LEFT, y - 8, fonts.bold, 8.5, 2.6);
    page.drawLine({ start: { x: LEFT, y: y - 17 }, end: { x: RIGHT, y: y - 17 }, thickness: 0.6, color: LINE });
    y -= 36;
  };

  /** Texto con la estrella-brújula en lugar de la primera "O" de su primera palabra que la tenga */
  const drawStarred = (text: string, x: number, baseline: number, f: PDFFont, size: number) => {
    const at = text.toUpperCase().indexOf("O");
    if (!star || at === -1) {
      page.drawText(text, { x, y: baseline, size, font: f, color: LIGHT });
      return;
    }
    const before = text.slice(0, at);
    const mark = size * 0.86;
    const starX = x + f.widthOfTextAtSize(before, size);
    page.drawText(before, { x, y: baseline, size, font: f, color: LIGHT });
    page.drawImage(star.image, { x: starX, y: baseline - size * 0.08, width: mark, height: mark });
    page.drawText(text.slice(at + 1), { x: starX + mark, y: baseline, size, font: f, color: LIGHT });
  };

  // Portada: nombre, facetas y retrato
  newPage();
  drawStarred("SUPERNOBA", LEFT, y - 74, fonts.cinzel, 44);
  page.drawText(t.facets, { x: LEFT, y: y - 104, size: 13, font: fonts.italic, color: rgb(0.74, 0.74, 0.74) });
  drawSpaced(page, t.tags, LEFT, y - 124, fonts.bold, 8, 1.8, WARM);
  drawSpaced(page, `·  ${t.place}`, LEFT + spacedWidth(t.tags, fonts.bold, 8, 1.8) + 10, y - 124, fonts.bold, 8, 1.8);
  if (portrait) drawPolaroid(page, portrait, RIGHT - 56, y - 98, 128, -3);
  y -= 226;

  // Biografía en dos columnas; si no cabe, sigue en otra página
  const size = 11.4;
  const leading = 16.4;
  const titles = [...releases, ...books].map((w) => w.title);
  const lines: (Word[] | null)[] = [];
  c.bio[lang].long.forEach((paragraph, i) => {
    if (i > 0) lines.push(null);
    lines.push(...wrap(bioWords(paragraph, titles, fonts), size, COLUMN));
  });
  heading(t.about, leading * 4);
  const lineHeight = (l: Word[] | null) => (l ? leading : leading * 0.55);
  while (lines.length) {
    const room = y - BOTTOM;
    const total = lines.reduce((sum, l) => sum + lineHeight(l), 0);
    // Columnas parejas cuando lo que queda cabe en la página
    const target = Math.min(room, total / 2 + leading);
    let deepest = 0;
    for (const x of [LEFT, LEFT + COLUMN + GAP]) {
      while (lines.length && lines[0] === null) lines.shift();
      let used = 0;
      while (lines.length && used + lineHeight(lines[0]) <= target) {
        const line = lines.shift()!;
        used += lineHeight(line);
        if (line) drawWords(page, line, x, y - used + 5, size);
      }
      deepest = Math.max(deepest, used);
    }
    y -= deepest;
    if (lines.length) newPage();
  }

  // Tira de fotos, solo si cabe debajo de la biografía
  if (strip.length && y - BOTTOM > 190) {
    const w = 124;
    const cy = y - 24 - w * 0.62;
    const step = w + 40;
    strip.forEach((pic, i) =>
      drawPolaroid(page, pic, (LEFT + RIGHT) / 2 + (i - (strip.length - 1) / 2) * step, cy, w, i % 2 ? -2 : 2.5),
    );
  }

  // Música
  newPage();
  const dateFormat = new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  if (releases.length) {
    const cover = 82;
    const row = cover + 20;
    heading(t.music, row);
    releases.forEach((work, i) => {
      if (i % 2 === 0) {
        if (i > 0) y -= row;
        ensure(row);
      }
      const x = LEFT + (i % 2) * (COLUMN + GAP);
      const pic = covers[i];
      page.drawRectangle({ x, y: y - cover, width: cover, height: cover, color: rgb(0.07, 0.07, 0.07), borderColor: rgb(0.3, 0.3, 0.3), borderWidth: 0.6 });
      if (pic) page.drawImage(pic.image, { x: x + 3, y: y - cover + 3, width: cover - 6, height: cover - 6 });
      const tx = x + cover + 12;
      const tw = COLUMN - cover - 12;
      const titleLines = wrap(toWords(work.title, fonts.regular), 14, tw - 8);
      const title = titleLines.slice(0, 2);
      if (titleLines.length > 2) title[1] = [...title[1].slice(0, -1), { ...title[1].at(-1)!, text: `${title[1].at(-1)!.text}…` }];
      let ty = y - 20;
      for (const line of title) {
        drawWords(page, line, tx, ty, 14, LIGHT);
        ty -= 16;
      }
      drawWords(page, toWords(`${t.types[work.type] ?? ""} · ${dateFormat.format(new Date(`${work.releaseDate}T00:00:00Z`))}`, fonts.bold), tx, ty, 9, MUTED);
      const link = work.links.find((l) => l.platform === "smartlink") ?? work.links[0];
      const url = link?.url ?? absoluteUrl(work.href);
      drawLink(doc, page, readable(url), url, tx, ty - 18, fonts.italic, tw);
    });
    y -= row + 14;
  }

  // Libros
  if (books.length) {
    const withPhoto = bookPhoto !== null;
    const textW = withPhoto ? WIDTH - 158 : WIDTH;
    books.forEach((book, i) => {
      const title = wrap(toWords(book.title.toLocaleUpperCase("es"), fonts.uncial), 19, textW).map((l) => l.map((w) => w.text).join(" "));
      const parts = (book.parts ?? []).filter((p) => p.releaseDate <= today);
      const text =
        lang === "en"
          ? (BOOK_TEXT_EN[book.id] ?? "")
          : [book.summary, parts.map((p) => (p.subtitle ? `${p.title}: ${p.subtitle}` : p.title)).join(" · ").replace(/([^.])$/, "$1.")]
              .filter(Boolean)
              .join(" ");
      const body = wrap(toWords(text, fonts.regular), 11.4, textW);
      const product = c.products.find((p) => p.workId === book.id);
      const height = Math.max(title.length * 23 + body.length * 16 + 40, i === 0 && withPhoto ? 170 : 0);
      if (i === 0) heading(t.book, height);
      else ensure(height);
      if (i === 0 && bookPhoto) drawPolaroid(page, bookPhoto, RIGHT - 62, y - 76, 124, 3);
      let ty = y - 18;
      title.forEach((line, n) => {
        if (n === 0) drawStarred(line, LEFT, ty, fonts.uncial, 19);
        else page.drawText(line, { x: LEFT, y: ty, size: 19, font: fonts.uncial, color: LIGHT });
        ty -= 23;
      });
      ty -= 2;
      for (const line of body) {
        drawWords(page, line, LEFT, ty, 11.4);
        ty -= 16;
      }
      const url = product?.buy.url ?? absoluteUrl(book.href);
      drawLink(doc, page, product ? t.buy(product.buy.store) : readable(url), url, LEFT, ty - 6, fonts.bold, textW, WARM);
      y -= height + 14;
    });
  }

  // Contacto
  const home = absoluteUrl("/");
  const links = [
    { label: t.site, text: readable(home), url: home },
    ...site.social.map((s) => ({ label: s.label, text: readable(s.href), url: s.href })),
    { label: "Instagram", text: c.contact.instagram.handle, url: c.contact.instagram.url },
    { label: "TikTok", text: c.contact.tiktok.handle, url: c.contact.tiktok.url },
    ...(c.contact.pressEmail ? [{ label: t.press, text: c.contact.pressEmail, url: `mailto:${c.contact.pressEmail}` }] : []),
  ];
  const rows = Math.ceil(links.length / 2);
  heading(t.contact, rows * 34 + 30);
  links.forEach((l, i) => {
    const x = LEFT + (i % 2) * (COLUMN + GAP);
    const ly = y - Math.floor(i / 2) * 34;
    drawSpaced(page, l.label.toLocaleUpperCase(t.locale), x, ly - 4, fonts.bold, 7.5, 1.4);
    drawLink(doc, page, l.text, l.url, x, ly - 17, fonts.regular, COLUMN);
  });
  page.drawText(t.photos, { x: LEFT, y: y - rows * 34 - 10, size: 10, font: fonts.italic, color: MUTED });

  return { bytes: await doc.save(), complete };
}

/** Genera el PDF en caché; los datos son parte de la clave, así que un cambio de contenido da siempre otro PDF */
async function buildPressKit(data: KitData, lang: KitLang): Promise<Uint8Array> {
  "use cache";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
  const { bytes, complete } = await createKit(data, lang, today);
  // Si alguna imagen no se pudo leer, se reintenta pronto
  if (complete) cacheLife("hours");
  else cacheLife("minutes");
  return bytes;
}

/** Bytes del kit de prensa con el contenido actual del sitio */
export async function getPressKit(lang: KitLang): Promise<Uint8Array> {
  const { works, photos, products, bio, contact } = await content();
  return buildPressKit({ works, photos, products, bio, contact }, lang);
}

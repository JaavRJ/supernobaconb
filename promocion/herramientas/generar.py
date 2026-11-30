"""Genera los videos verticales (1080x1920) y las imágenes de redes de Supernoba.

Uso (desde bduem2/):
    python promocion/herramientas/generar.py            # todos los videos
    python promocion/herramientas/generar.py 03 05      # solo esos números
    python promocion/herramientas/generar.py --imagenes # carruseles y portadas de Instagram

Cada video se define en videos.py. Para mover el tramo de la canción, cambia `inicio` (segundos).
"""
import math
import random
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
WEB = RAIZ / "web"
SALIDA_VIDEOS = AQUI.parent / "videos"
SALIDA_IMAGENES = AQUI.parent / "imagenes"
FFMPEG = r"C:\Python312\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win64-v4.2.2.exe"

W, H, FPS = 1080, 1920, 30
# Zona segura: TikTok/Reels tapan arriba (~220px), abajo (~420px) y la columna derecha (~140px)
SEGURA_X0, SEGURA_X1 = 90, W - 160
TEXTO = (224, 224, 224)
SECUNDARIO = (154, 154, 154)
CALIDO = (242, 217, 166)


def fuente(nombre, tam, peso=None):
    f = ImageFont.truetype(str(AQUI / "fuentes" / nombre), tam)
    if peso is not None:
        try:
            f.set_variation_by_axes([peso])
        except Exception:
            pass
    return f


SERIF = lambda t, p=500: fuente("CormorantGaramond.ttf", t, p)
SERIF_IT = lambda t, p=500: fuente("CormorantGaramond-Italic.ttf", t, p)
UNCIAL = lambda t: fuente("UncialAntiqua-Regular.ttf", t)
CINZEL = lambda t: fuente("CinzelDecorative-Regular.ttf", t)
INTER = lambda t, p=500: fuente("Inter.ttf", t, p)

ESTRELLA = Image.open(WEB / "public/brand/estrella.jpg").convert("L")


# ---------- utilidades de dibujo ----------

def suave(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def envolver(texto, f, ancho):
    """Parte el texto en líneas parejas que caben en `ancho` (sin palabras huérfanas), respetando sus saltos."""
    lineas = []
    for parrafo in texto.split("\n"):
        n = len(_envolver(parrafo, f, ancho))
        objetivo = ancho
        if n > 1:
            objetivo = ancho
            while objetivo > ancho * 0.5 and len(_envolver(parrafo, f, objetivo - 10)) == n:
                objetivo -= 10
        lineas += _envolver(parrafo, f, objetivo)
    return lineas


def _envolver(texto, f, ancho):
    lineas = []
    for parrafo in [texto]:
        palabras, actual = parrafo.split(" "), ""
        for p in palabras:
            prueba = (actual + " " + p).strip()
            if f.getlength(prueba) <= ancho:
                actual = prueba
            else:
                if actual:
                    lineas.append(actual)
                actual = p
        lineas.append(actual)
    return lineas


def texto_centrado(img, y, lineas, f, color, alfa=1.0, interlineado=1.25, sombra=True):
    """Dibuja líneas centradas en la zona segura; devuelve la y final."""
    if alfa <= 0:
        return y + len(lineas) * f.size * interlineado
    capa = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    cx = (SEGURA_X0 + SEGURA_X1) / 2
    for ln in lineas:
        ancho = f.getlength(ln)
        x = cx - ancho / 2
        if sombra:
            d.text((x + 2, y + 3), ln, font=f, fill=(0, 0, 0, int(200 * alfa)))
        d.text((x, y), ln, font=f, fill=color + (int(255 * alfa),))
        y += f.size * interlineado
    img.alpha_composite(capa)
    return y


def alto_bloque(lineas, f, interlineado=1.25):
    return len(lineas) * f.size * interlineado


class Cielo:
    """Polvo de estrellas que titila y deriva despacio; algunas de 4 puntas destellan."""

    def __init__(self, semilla=7, n=260):
        r = random.Random(semilla)
        self.estrellas = [
            (r.uniform(0, W), r.uniform(0, H), r.choice([1, 1, 1, 2, 2, 3]), r.uniform(0, 6.28), r.uniform(0.6, 2.2))
            for _ in range(n)
        ]
        # los destellos van en los márgenes para no cruzar el texto
        self.destellos = [(r.choice([r.uniform(40, 140), r.uniform(W - 140, W - 40)]), r.uniform(150, H - 150), r.uniform(0, 6.28)) for _ in range(6)]

    def dibujar(self, t, fondo=(0, 0, 0)):
        img = Image.new("RGBA", (W, H), fondo + (255,))
        d = ImageDraw.Draw(img)
        deriva = t * 6
        for x, y, s, fase, vel in self.estrellas:
            b = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t * vel + fase))
            yy = (y - deriva * (s / 2)) % H
            c = int(255 * b)
            d.ellipse((x - s / 2, yy - s / 2, x + s / 2, yy + s / 2), fill=(c, c, c, 255))
        for x, y, fase in self.destellos:
            b = max(0.0, math.sin(t * 0.9 + fase)) ** 3
            if b < 0.05:
                continue
            largo = 26 * b
            c = (255, 255, 255, int(230 * b))
            d.line((x - largo, y, x + largo, y), fill=c, width=2)
            d.line((x, y - largo, x, y + largo), fill=c, width=2)
            d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=c)
        return img


def estrella_rgba(tam, alfa=1.0):
    e = ESTRELLA.resize((tam, int(tam * ESTRELLA.height / ESTRELLA.width)), Image.LANCZOS)
    blanca = Image.new("RGBA", e.size, (255, 255, 255, 0))
    blanca.putalpha(e.point(lambda v: int(v * alfa)))
    return blanca


def marca(img, y, tam=92, alfa=1.0):
    """SUPERN✦BA en Cinzel Decorative con la estrella-brújula en la O."""
    f = CINZEL(tam)
    izq, der = "SUPERN", "BA"
    hueco = tam * 0.95
    total = f.getlength(izq) + hueco + f.getlength(der)
    x = W / 2 - total / 2
    capa = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(capa)
    d.text((x, y), izq, font=f, fill=TEXTO + (int(255 * alfa),))
    d.text((x + f.getlength(izq) + hueco, y), der, font=f, fill=TEXTO + (int(255 * alfa),))
    img.alpha_composite(capa)
    e = estrella_rgba(int(hueco * 1.15), alfa)
    asc, _ = f.getmetrics()
    img.alpha_composite(e, (int(x + f.getlength(izq) + hueco / 2 - e.width / 2), int(y + asc * 0.62 - e.height / 2)))


def polaroid(ruta, ancho, giro, gris=True):
    foto = Image.open(ruta).convert("RGB")
    if gris:
        foto = ImageOps.grayscale(foto).convert("RGB")
    lado = min(foto.size)
    foto = ImageOps.fit(foto, (lado, lado))
    interior = ancho - 2 * int(ancho * 0.06)
    foto = foto.resize((interior, interior), Image.LANCZOS)
    m = int(ancho * 0.06)
    marco = Image.new("RGBA", (ancho, interior + m + int(ancho * 0.2)), (238, 236, 230, 255))
    marco.paste(foto, (m, m))
    return marco.rotate(giro, resample=Image.BICUBIC, expand=True)


def portada(ruta, tam):
    return Image.open(ruta).convert("RGBA").resize((tam, tam), Image.LANCZOS)


def con_alfa(im, alfa):
    if alfa >= 1:
        return im
    im = im.copy()
    a = im.getchannel("A").point(lambda v: int(v * alfa))
    im.putalpha(a)
    return im


def grano(img, t, fuerza=10):
    r = np.random.default_rng(int(t * 1000))
    ruido = r.integers(-fuerza, fuerza + 1, (H // 2, W // 2), dtype=np.int16)
    ruido = np.kron(ruido, np.ones((2, 2), dtype=np.int16))
    a = np.asarray(img.convert("RGB"), dtype=np.int16) + ruido[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")


# ---------- plantillas ----------

def escena_letra(v, cielo, t, dur):
    """Gancho arriba, portada al centro y la frase de la canción apareciendo verso a verso."""
    img = cielo.dibujar(t)
    # gancho: visible desde el primer cuadro; la portada va debajo de él y los versos debajo de la portada
    fg = SERIF(72, 600)
    lineas = envolver(v["gancho"], fg, SEGURA_X1 - SEGURA_X0)
    y = texto_centrado(img, 250, lineas, fg, TEXTO, 1.0) + 50
    if v.get("foto"):
        ent = suave(t / 0.8)
        im = v["_foto"]
        zoom = 1 + 0.03 * t / dur
        im2 = im.resize((int(im.width * zoom), int(im.height * zoom)), Image.LANCZOS)
        img.alpha_composite(con_alfa(im2, ent), (int(W / 2 - im2.width / 2), int(y + im.height / 2 - im2.height / 2)))
        y += im.height
    fv = SERIF_IT(58, 500)
    y += 70
    for i, verso in enumerate(v["versos"]):
        aparece = v["tiempos"][i] if "tiempos" in v else 1.5 + i * (dur - 4) / max(1, len(v["versos"]))
        a = suave((t - aparece) / 0.6)
        ls = envolver(verso, fv, SEGURA_X1 - SEGURA_X0)
        y = texto_centrado(img, y + (1 - a) * 12, ls, fv, TEXTO, a) - (1 - a) * 12 + 8
    pie(img, v, t, dur)
    return img


def escena_frase(v, cielo, t, dur):
    """Fragmento del libro: título entre paréntesis y verso a verso, en el monocromo de BDUEM."""
    img = cielo.dibujar(t)
    fg = SERIF(58, 600)
    lg = envolver(v["gancho"], fg, SEGURA_X1 - SEGURA_X0)
    texto_centrado(img, 260, lg, fg, TEXTO, 1.0)
    ft = SERIF_IT(48)
    fv = SERIF(70, 500)
    bloques = [envolver(l, fv, SEGURA_X1 - SEGURA_X0) for l in v["versos"]]
    total = alto_bloque([v["titulo"]], ft, 1.6) + sum(alto_bloque(b, fv) for b in bloques)
    y = (H - total) / 2 + 60
    y = texto_centrado(img, y, [v["titulo"]], ft, SECUNDARIO, suave((t - 0.8) / 0.8), 1.6)
    paso = (dur - 5.5) / max(1, len(bloques))
    for i, b in enumerate(bloques):
        a = suave((t - (1.8 + i * paso)) / 0.9)
        y = texto_centrado(img, y, b, fv, TEXTO, a)
    pie(img, v, t, dur)
    return img


def escena_tarjetas(v, cielo, t, dur):
    """Secuencia de pantallas de texto (explicaciones, universo, puzzle). Cada tarjeta: (inicio, texto, tamaño)."""
    img = cielo.dibujar(t)
    if v.get("foto"):
        a = suave((t - v.get("foto_desde", 0)) / 0.8) * (1 - suave((t - v.get("foto_hasta", 99)) / 0.5))
        if a > 0:
            im = v["_foto"]
            img.alpha_composite(con_alfa(im, a), (int(W / 2 - im.width / 2), int(v.get("foto_y", 1150) - im.height / 2)))
    tarjetas = v["tarjetas"]
    for i, (ini, txt, tam) in enumerate(tarjetas):
        fin = tarjetas[i + 1][0] if i + 1 < len(tarjetas) else dur - 2.2
        a = suave((t - ini) / 0.5) * (1 - suave((t - fin + 0.4) / 0.4))
        if a <= 0:
            continue
        # "_" = cursiva, "#" = Cinzel (números y nombres que deben verse como marca)
        f = SERIF_IT(tam) if txt.startswith("_") else CINZEL(tam) if txt.startswith("#") else SERIF(tam, 600)
        txt = txt.lstrip("_#")
        ls = envolver(txt, f, SEGURA_X1 - SEGURA_X0)
        y = v.get("texto_y", (H - alto_bloque(ls, f)) / 2 - 120)
        texto_centrado(img, y, ls, f, TEXTO, a)
    if v.get("glitch"):
        img = glitch(img, t)
    pie(img, v, t, dur)
    return img


def glitch(img, t):
    r = random.Random(int(t * 12))
    if r.random() > 0.25:
        return img
    a = np.asarray(img).copy()
    for _ in range(r.randint(2, 6)):
        y = r.randint(0, H - 40)
        h = r.randint(4, 40)
        dx = r.randint(-60, 60)
        a[y : y + h] = np.roll(a[y : y + h], dx, axis=1)
    return Image.fromarray(a)


def pie(img, v, t, dur):
    """Cierre: marca y llamada a la acción en los últimos 2.2 s."""
    a = suave((t - (dur - 2.2)) / 0.6)
    if a <= 0:
        return
    velo = Image.new("RGBA", img.size, (0, 0, 0, int(238 * a)))
    img.alpha_composite(velo)
    marca(img, 820, 92, a)
    texto_centrado(img, 990, [v.get("cta", "link en mi perfil")], SERIF_IT(52), TEXTO, a)


PLANTILLAS = {"letra": escena_letra, "frase": escena_frase, "tarjetas": escena_tarjetas}


# ---------- render ----------

def render(v):
    dur = v["duracion"]
    salida = SALIDA_VIDEOS / f"{v['id']}.mp4"
    cielo = Cielo(semilla=hash(v["id"]) % 1000)
    if v.get("foto"):
        ruta = RAIZ / v["foto"]
        if v.get("foto_tipo") == "portada":
            v["_foto"] = portada(ruta, v.get("foto_tam", 640))
        else:
            v["_foto"] = polaroid(ruta, v.get("foto_tam", 560), v.get("giro", -3))
    audio = RAIZ / v["audio"]
    fade_out = max(0, dur - 1.2)
    cmd = [
        FFMPEG, "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-ss", str(v["inicio"]), "-t", str(dur), "-i", str(audio),
        "-filter:a", f"afade=t=in:d=0.4,afade=t=out:st={fade_out}:d=1.2",
        "-map", "0:v", "-map", "1:a",
        "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-profile:v", "high",
        "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", str(salida),
    ]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    escena = PLANTILLAS[v["plantilla"]]
    for k in range(int(dur * FPS)):
        t = k / FPS
        img = escena(v, cielo, t, dur)
        img = grano(img, t, 6)
        p.stdin.write(img.convert("RGB").tobytes())
        if k == int(v.get("miniatura", 3.0) * FPS):
            img.convert("RGB").save(SALIDA_VIDEOS / f"{v['id']}.jpg", quality=90)
    p.stdin.close()
    p.wait()
    print("listo", salida.name)


# ---------- imágenes fijas (carruseles 1080x1350) ----------

def imagen_frase(nombre, titulo, texto, pie_txt="Brillo de una Estrella Muerta"):
    global H
    h0, H = H, 1350
    img = Cielo(semilla=len(texto), n=180).dibujar(0)
    fv = SERIF(76, 500)
    ls = envolver(texto, fv, 860)
    ft = SERIF_IT(48)
    total = alto_bloque([titulo], ft, 1.6) + alto_bloque(ls, fv)
    y = (H - total) / 2 - 30
    y = texto_centrado(img, y, [titulo], ft, SECUNDARIO, 1, 1.6)
    texto_centrado(img, y, ls, fv, TEXTO, 1)
    texto_centrado(img, H - 140, [pie_txt], SERIF_IT(36), SECUNDARIO, 1)
    img.convert("RGB").save(SALIDA_IMAGENES / f"{nombre}.jpg", quality=92)
    H = h0


if __name__ == "__main__":
    sys.path.insert(0, str(AQUI))
    from videos import VIDEOS, CARRUSELES

    SALIDA_VIDEOS.mkdir(exist_ok=True)
    SALIDA_IMAGENES.mkdir(exist_ok=True)
    args = sys.argv[1:]
    if "--imagenes" in args:
        for c in CARRUSELES:
            imagen_frase(*c)
            print("listo", c[0])
    else:
        for v in VIDEOS:
            if not args or v["id"][:2] in args:
                render(dict(v))

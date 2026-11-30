"""Videos "edit con letra": clip de fondo + la canción + la letra sincronizada, como los que pegan en TikTok.

Uso (desde bduem2/):
    python promocion/herramientas/letras.py           # todos los de edits.py
    python promocion/herramientas/letras.py e03 e05   # solo esos

Necesita los tiempos de cada verso (promocion/herramientas/tiempos/<cancion>.json), que saca sincronizar.py.
Los fondos son cualquier video en promocion/fondos/ (stock/, propios/, escenas/...): se recortan a vertical solos.
"""
import json
import random
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
MUSICA = RAIZ / "web" / "materiales" / "musica"
FONDOS = AQUI.parent / "fondos"
SALIDA = AQUI.parent / "edits"
FFMPEG = r"C:\Python312\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win64-v4.2.2.exe"
W, H, FPS = 1080, 1920, 30

ESTILOS = {
    # color de la letra, fuente, tamaño, minúsculas
    "amarillo": ((255, 226, 74), "Inter.ttf", 54, 600, True),
    "blanco": ((245, 245, 245), "Inter.ttf", 54, 600, True),
    "serif": ((240, 236, 226), "CormorantGaramond-Italic.ttf", 66, 500, True),
    "rojo": ((235, 40, 40), "Inter.ttf", 54, 700, False),
}


def fuente(nombre, tam, peso):
    f = ImageFont.truetype(str(AQUI / "fuentes" / nombre), tam)
    try:
        f.set_variation_by_axes([peso] if "Cormorant" in nombre else [14, peso])
    except Exception:
        pass
    return f


def audio_de(cancion):
    for ext in ("wav", "flac", "mp3"):
        p = MUSICA / cancion / f"{cancion}.{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(cancion)


def tramo(cancion, desde, hasta):
    """Versos entre el que empieza con `desde` y el que empieza con `hasta` (inclusive)."""
    vs = [v for v in json.loads((AQUI / "tiempos" / f"{cancion}.json").read_text(encoding="utf-8")) if v["inicio"] is not None]
    i = next(k for k, v in enumerate(vs) if v["verso"].lower().startswith(desde.lower()))
    j = next(k for k, v in enumerate(vs) if k >= i and v["verso"].lower().startswith(hasta.lower()))
    return vs[i : j + 1]


class Fondo:
    """Lee un clip cuadro a cuadro ya recortado a 1080x1920, en bucle."""

    def __init__(self, ruta, desde=0.0):
        self.p = subprocess.Popen(
            [FFMPEG, "-v", "error", "-stream_loop", "-1", "-ss", str(desde), "-i", str(ruta), "-an",
             "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}",
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
            stdout=subprocess.PIPE,
        )

    def cuadro(self):
        b = self.p.stdout.read(W * H * 3)
        return np.frombuffer(b, np.uint8).reshape(H, W, 3)

    def cerrar(self):
        self.p.kill()


def gradear(a, oscuro, bn):
    """Baja la luz, sube un poco el contraste y, si se pide, quita el color."""
    x = a.astype(np.float32) / 255
    if bn:
        x = np.repeat((x @ np.array([0.299, 0.587, 0.114], np.float32))[..., None], 3, axis=2)
    x = np.clip((x - 0.5) * 1.12 + 0.5, 0, 1) * (1 - oscuro)
    return x


def viñeta():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H / 2) / (H * 0.75)) ** 2)
    return np.clip(1.15 - d * 0.6, 0.45, 1)[..., None]


VIÑETA = viñeta()
# sombra suave detrás del gancho y de la letra, para que se lean aunque el fondo sea claro
_y = np.arange(H, dtype=np.float32)[:, None, None]
BANDA = 1 - 0.38 * np.exp(-(((_y - 1060) / 170) ** 2)) - 0.30 * np.exp(-(((_y - 400) / 150) ** 2))


def texto(img, s, f, color, y, alfa=1.0, borde=4, ancho=860):
    """Texto centrado, con contorno negro fino para leerse sobre cualquier fondo. Devuelve la y final."""
    d = ImageDraw.Draw(img)
    lineas, actual = [], ""
    for p in s.split():
        prueba = (actual + " " + p).strip()
        if f.getlength(prueba) <= ancho:
            actual = prueba
        else:
            lineas.append(actual)
            actual = p
    lineas.append(actual)
    # líneas parejas: reparte las palabras para que la última no quede huérfana
    if len(lineas) > 1 and len(lineas[-1].split()) <= 2:
        n, ps = len(lineas), s.split()
        lineas = [" ".join(ps[round(i * len(ps) / n) : round((i + 1) * len(ps) / n)]) for i in range(n)]
    for ln in lineas:
        x = (W - 70) / 2 - f.getlength(ln) / 2  # un poco a la izquierda: la columna derecha la tapan los botones
        d.text((x, y), ln, font=f, fill=color + (int(255 * alfa),), stroke_width=borde, stroke_fill=(0, 0, 0, int(235 * alfa)))
        y += f.size * 1.22
    return y


def render(e):
    estilo = ESTILOS[e.get("estilo", "amarillo")]
    color, fnombre, tam, peso, minus = estilo
    f = fuente(fnombre, tam, peso)
    fg = fuente("Inter.ttf", 54, 700)
    versos = tramo(e["cancion"], e["desde"], e["hasta"])
    ini = max(0.0, versos[0]["inicio"] - e.get("antes", 1.2))
    fin = versos[-1]["fin"] + e.get("despues", 1.5)
    dur = fin - ini
    fondos = e["fondos"]
    salida = SALIDA / f"{e['id']}.mp4"
    cmd = [
        FFMPEG, "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-ss", f"{ini:.2f}", "-t", f"{dur:.2f}", "-i", str(audio_de(e["cancion"])),
        "-filter:a", f"afade=t=in:d=0.25,afade=t=out:st={max(0, dur - 0.8):.2f}:d=0.8",
        "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", str(salida),
    ]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    # cambia de clip en cada verso (o cada `cada` versos): el corte retiene la mirada
    cada = e.get("cada", 1)
    cortes = [v["inicio"] - ini - 0.15 for k, v in enumerate(versos) if k % cada == 0 and k > 0]
    idx, fondo = 0, Fondo(FONDOS / fondos[0], e.get("offset", 0))
    rnd = random.Random(e["id"])
    for k in range(int(dur * FPS)):
        t = k / FPS
        if idx < len(cortes) and t >= cortes[idx]:
            idx += 1
            fondo.cerrar()
            fondo = Fondo(FONDOS / fondos[idx % len(fondos)], rnd.uniform(0, 6))
        a = gradear(fondo.cuadro(), e.get("oscuro", 0.15), e.get("bn", False)) * VIÑETA * BANDA
        ruido = np.random.default_rng(k).normal(0, 0.035, (H // 3, W // 3)).astype(np.float32)
        a = np.clip(a + np.kron(ruido, np.ones((3, 3), np.float32))[..., None], 0, 1)
        img = Image.fromarray((a * 255).astype(np.uint8)).convert("RGBA")
        capa = Image.new("RGBA", img.size, (0, 0, 0, 0))
        # gancho arriba durante los primeros segundos
        if e.get("gancho") and t < e.get("gancho_dura", 3.5):
            al = 1 - max(0, (t - e.get("gancho_dura", 3.5) + 0.4) / 0.4)
            texto(capa, e["gancho"], fg, (255, 255, 255), 330, al, borde=5)
        # verso actual (termina antes de que empiece el siguiente, para que nunca se encimen)
        for n, v in enumerate(versos):
            a0, a1 = v["inicio"] - ini - 0.1, v["fin"] - ini + 0.35
            if n + 1 < len(versos):
                a1 = min(a1, versos[n + 1]["inicio"] - ini - 0.15)
            if a0 <= t <= a1:
                al = min(1, (t - a0) / 0.12, (a1 - t) / 0.15)
                s = v["verso"].lower() if minus else v["verso"]
                texto(capa, s, f, color, e.get("letra_y", 1010), al)
        img.alpha_composite(capa)
        p.stdin.write(img.convert("RGB").tobytes())
        if k == int(1.0 * FPS):
            img.convert("RGB").save(SALIDA / f"{e['id']}.jpg", quality=88)
    fondo.cerrar()
    p.stdin.close()
    p.wait()
    print(f"listo {salida.name} ({dur:.1f} s)")


if __name__ == "__main__":
    sys.path.insert(0, str(AQUI))
    from edits import EDITS

    SALIDA.mkdir(exist_ok=True)
    args = sys.argv[1:]
    for e in EDITS:
        if not args or e["id"].split("-")[0] in args:
            render(e)

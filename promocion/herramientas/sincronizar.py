"""Saca en qué segundo se canta cada verso de una canción (para los subtítulos de los videos).

Uso (desde bduem2/, con Python 3.13 que tiene faster-whisper):
    py -3.13 promocion/herramientas/sincronizar.py rulos nohablobien part3

1. Whisper escucha la canción y da cada palabra con su tiempo.
2. Cada verso de letra.txt se empata con esas palabras en orden.
Resultado: promocion/herramientas/tiempos/<cancion>.json con [{"verso", "inicio", "fin"}].
Si algún verso queda mal, se corrige a mano en ese JSON.
"""
import json
import re
import subprocess
import sys
import unicodedata
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

FFMPEG = r"C:\Python312\Lib\site-packages\imageio_ffmpeg\binaries\ffmpeg-win64-v4.2.2.exe"
AQUI = Path(__file__).resolve().parent
MUSICA = AQUI.parent.parent / "web" / "materiales" / "musica"
SALIDA = AQUI / "tiempos"


def normal(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-zñ0-9' ]", " ", s).split()


def audio_de(cancion):
    for ext in ("wav", "flac", "mp3"):
        p = MUSICA / cancion / f"{cancion}.{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(cancion)


def palabras(modelo, cancion):
    cache = SALIDA / f"{cancion}.palabras.json"
    if cache.exists():
        return json.loads(cache.read_text(encoding="utf-8"))
    letra = (MUSICA / cancion / "letra.txt").read_text(encoding="utf-8")
    # se decodifica con el ffmpeg de imageio (el decodificador de faster-whisper choca con la versión de av instalada)
    crudo = subprocess.run(
        [FFMPEG, "-v", "quiet", "-i", str(audio_de(cancion)), "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
        capture_output=True,
    ).stdout
    segs, _ = modelo.transcribe(
        np.frombuffer(crudo, np.float32), language="es", word_timestamps=True, vad_filter=False,
        initial_prompt=" ".join(letra.split()[:60]), condition_on_previous_text=True,
    )
    ws = [{"p": w.word.strip(), "i": round(w.start, 2), "f": round(w.end, 2)} for s in segs for w in s.words]
    cache.write_text(json.dumps(ws, ensure_ascii=False, indent=0), encoding="utf-8")
    return ws


def empatar(versos, ws):
    """Empata cada verso con la ventana de palabras que más se le parece, sin regresar en el tiempo."""
    toks = [(normal(w["p"]), w) for w in ws]
    plano = [(t, w) for ts, w in toks for t in ts]
    res, cursor = [], 0
    for verso in versos:
        objetivo = normal(verso)
        if not objetivo:
            continue
        n = len(objetivo)
        mejor = (0.0, None)
        # busca solo en los siguientes ~30 s: así un coro que no se repite no se "come" el resto de la canción
        limite = (plano[cursor][1]["i"] if cursor < len(plano) else 0) + 30
        for i in range(cursor, len(plano)):
            if plano[i][1]["i"] > limite:
                break
            for largo in (n - 1, n, n + 1, n + 2):
                if largo <= 0 or i + largo > len(plano):
                    continue
                cand = [t for t, _ in plano[i : i + largo]]
                r = SequenceMatcher(None, objetivo, cand).ratio()
                if r > mejor[0]:
                    mejor = (r, (i, i + largo))
        r, rango = mejor
        if rango and r >= 0.5:
            i, j = rango
            res.append({"verso": verso, "inicio": plano[i][1]["i"], "fin": plano[j - 1][1]["f"], "confianza": round(r, 2)})
            cursor = j
        else:
            res.append({"verso": verso, "inicio": None, "fin": None, "confianza": round(r, 2)})
    return rellenar(res)


def rellenar(res):
    """Versos que Whisper no entendió, entre dos que sí: se reparten el hueco si cabe al menos 1.5 s por verso."""
    k = 0
    while k < len(res):
        if res[k]["inicio"] is None:
            j = k
            while j < len(res) and res[j]["inicio"] is None:
                j += 1
            if 0 < k and j < len(res):
                a, b = res[k - 1]["fin"], res[j]["inicio"]
                paso = (b - a) / (j - k)
                if paso >= 1.5:
                    for m in range(k, j):
                        res[m].update(inicio=round(a + (m - k) * paso, 2), fin=round(a + (m - k + 1) * paso - 0.1, 2), confianza=0)
            k = j
        k += 1
    return res


if __name__ == "__main__":
    SALIDA.mkdir(exist_ok=True)
    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    for cancion in sys.argv[1:]:
        ws = palabras(modelo, cancion)
        versos = [l.strip() for l in (MUSICA / cancion / "letra.txt").read_text(encoding="utf-8").splitlines() if l.strip()]
        res = empatar(versos, ws)
        (SALIDA / f"{cancion}.json").write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
        ok = sum(1 for r in res if r["inicio"] is not None)
        print(f"{cancion}: {ok}/{len(res)} versos con tiempo")

"""
Saca la onda del reto del casete: 8 tramos contiguos de Brillo, muestra por muestra.
Uso, desde web/: python scripts/onda-brillo.py "<ruta del WAV>"
Escribe materiales/frecuencias/onda.json (fuera de git); luego se corre cifrar-frecuencias.mjs.
Busca el fragmento cuyos cortes se distinguen mejor entre sí por altura y pendiente.
"""
import json, struct, sys
import numpy as np

PIECES = 8
MS = 4  # duración de cada tramo

raw = open(sys.argv[1], "rb").read()
i = 12
while i < len(raw):
    name, size = raw[i:i + 4], struct.unpack("<I", raw[i + 4:i + 8])[0]
    body = raw[i + 8:i + 8 + size]
    if name == b"fmt ":
        kind, ch, rate, _, _, bits = struct.unpack("<HHIIHH", body[:16])
        if kind == 0xFFFE:
            kind = struct.unpack("<H", body[24:26])[0]
    if name == b"data":
        data = body
    i += 8 + size + (size & 1)
if kind == 3:
    x = np.frombuffer(data, "<f4").astype(float)
elif bits == 16:
    x = np.frombuffer(data, "<i2") / 2**15
else:
    b = np.frombuffer(data[:len(data) // 3 * 3], np.uint8).reshape(-1, 3).astype(np.int32)
    x = ((b[:, 2] << 24 | b[:, 1] << 16 | b[:, 0] << 8) >> 8) / 2**23
x = x[:len(x) // ch * ch].reshape(-1, ch).mean(axis=1)
print(rate, ch, bits, len(x) / rate)

n = int(rate * MS / 1000)
best = None
for s in range(int(rate * 20), len(x) - PIECES * n - int(rate * 10), n // 2):  # medio tramo de avance
    w = x[s:s + PIECES * n + 1]
    peak = np.abs(w).max()
    if peak < 0.2:
        continue
    cuts = np.array([s + k * n for k in range(PIECES + 1)])
    v = x[cuts] / peak
    slope = (x[cuts + 8] - x[cuts - 8]) / peak
    # separación mínima entre extremos en (altura, pendiente); solo alturas lejos del borde
    d = min(np.hypot(v[a] - v[b], slope[a] - slope[b]) for a in range(len(v)) for b in range(a))
    dv = np.sort(np.abs(np.subtract.outer(v, v))[np.triu_indices(len(v), 1)])[0]
    rough = np.abs(np.diff(w / peak)).mean()
    score = min(dv * 3, d) - rough
    if best is None or score > best[0]:
        best = (score, s, dv, d, rough, peak)
print("puntaje, inicio, altura mínima, separación, aspereza, pico:", best)
_, s, *_ , peak = best
pieces = [[round(float(v), 4) for v in x[s + k * n:s + (k + 1) * n + 1] / peak] for k in range(PIECES)]
json.dump(pieces, open("materiales/frecuencias/onda.json", "w"))
for p in pieces:
    print(p[0], p[-1], len(p))

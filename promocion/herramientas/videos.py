"""Definición de cada video. `inicio` es el segundo de la canción donde empieza el tramo.

Plantillas:
- letra:    gancho arriba, portada o foto al centro, versos que aparecen abajo
- frase:    fragmento del libro verso a verso
- tarjetas: pantallas de texto en secuencia [(segundo, texto, tamaño)]; "_" al inicio = cursiva, "#" = Cinzel
"""

MUSICA = "web/materiales/musica"
CTA_CANCION = "escúchala completa · link en mi perfil"
CTA_LIBRO = "léelo en mi página · link en mi perfil"

VIDEOS = [
    {
        "id": "01-rulos-mandasela",
        "plantilla": "letra",
        "audio": f"{MUSICA}/rulos/rulos.mp3", "inicio": 94, "duracion": 18,
        "foto": f"{MUSICA}/portadas/rulos.png", "foto_tipo": "portada", "foto_tam": 620,
        "gancho": "mándasela a alguien con rulos",
        "versos": ["Esos rulos de tu pelo son olas en el viento", "Dime si confías pa' escaparnos un momento"],
        "cta": CTA_CANCION,
    },
    {
        "id": "02-nohablobien-veinte",
        "plantilla": "letra",
        "audio": f"{MUSICA}/nohablobien/nohablobien.wav", "inicio": 145, "duracion": 18,
        "foto": f"{MUSICA}/portadas/part3-nohablobien.png", "foto_tipo": "portada", "foto_tam": 620,
        "gancho": "para quien está por cumplir veinte y siente que la vida se le pasa",
        "versos": ["Te quiero gritar y que me grites de regreso", "Necesito que grites que me vas a esperar"],
        "cta": CTA_CANCION,
    },
    {
        "id": "03-part3-paz",
        "plantilla": "letra",
        "audio": f"{MUSICA}/part3/part3.flac", "inicio": 118, "duracion": 18,
        "foto": f"{MUSICA}/portadas/part3-nohablobien.png", "foto_tipo": "portada", "foto_tam": 620,
        "gancho": "cuando lastimaste a alguien y ya no pides perdón, solo paz",
        "versos": ["No quiero tu perdón, solo que me des paz", "Fighting for the light, fighting for my life"],
        "cta": CTA_CANCION,
    },
    {
        "id": "04-frase-estrella-muerta",
        "plantilla": "frase",
        "audio": f"{MUSICA}/rulos/rulos.mp3", "inicio": 2, "duracion": 14,
        "gancho": "lo que queda de alguien cuando ya no está",
        "titulo": "(xvi. repintando las constelaciones)",
        "versos": ["la luz de una estrella muerta", "sigue iluminando."],
        "cta": CTA_LIBRO, "miniatura": 6,
    },
    {
        "id": "05-frase-eternidad",
        "plantilla": "frase",
        "audio": f"{MUSICA}/part3/part3.flac", "inicio": 80, "duracion": 16,
        "gancho": "para quien le tiene más miedo a lo eterno que al final",
        "titulo": "(v. jamás escucharé un siempre)",
        "versos": ["se dio cuenta de que el verdadero infierno", "no era un lugar de llamas ni de condenas,", "sino de eternidad"],
        "cta": CTA_LIBRO, "miniatura": 8,
    },
    {
        "id": "06-frase-explosiones",
        "plantilla": "frase",
        "audio": f"{MUSICA}/nohablobien/nohablobien.wav", "inicio": 86, "duracion": 15,
        "gancho": "para quien tuvo que romperse para entenderse",
        "titulo": "(xv. el pulsar)",
        "versos": ["siempre fui fan de las explosiones.", "y al final, tuve que convertirme en una", "para entenderlo"],
        "cta": CTA_LIBRO, "miniatura": 8,
    },
    {
        "id": "07-universo-tres",
        "plantilla": "tarjetas",
        "audio": f"{MUSICA}/rulos/rulos.mp3", "inicio": 27, "duracion": 17,
        "foto": "web/materiales/fotos/retrato.png", "foto_tam": 520, "giro": -3,
        "foto_y": 1250, "foto_desde": 0, "foto_hasta": 9.6, "texto_y": 300,
        "tarjetas": [
            (0.0, "soy tres personas", 84),
            (2.4, "Jabi, el que piensa", 78),
            (4.6, "noba, el que escribe", 78),
            (6.8, "y Supernoba, el que canta", 78),
            (9.6, "_escribí un libro. de él nacieron canciones. y armé un cielo donde todo se conecta", 66),
        ],
        "cta": "entra al cielo · link en mi perfil", "miniatura": 1,
    },
    {
        "id": "08-puzzle-0618am",
        "plantilla": "tarjetas", "glitch": True,
        "audio": f"{MUSICA}/part3/part3.flac", "inicio": 0, "duracion": 16,
        "tarjetas": [
            (0.0, "hay algo escondido en mi página", 80),
            (3.0, "_no está en el menú", 66),
            (5.4, "_solo tienes que saber la hora", 66),
            (8.0, "#0618am", 120),
            (11.0, "_si lo encuentras, no lo cuentes", 66),
        ],
        "cta": "supernobaconb · link en mi perfil", "miniatura": 1,
    },
    {
        "id": "09-senal-algo-se-forma",
        "plantilla": "tarjetas", "glitch": True,
        "audio": f"{MUSICA}/nohablobien/nohablobien.wav", "inicio": 200, "duracion": 11,
        "tarjetas": [
            (0.6, "_algo se está formando", 84),
        ],
        "cta": "pronto", "miniatura": 2,
    },
    {
        "id": "10-libro-cuatro-partes",
        "plantilla": "tarjetas",
        "audio": f"{MUSICA}/rulos/rulos.mp3", "inicio": 73, "duracion": 17,
        "tarjetas": [
            (0.0, "escribí un libro en cuatro partes, como la vida de una estrella", 76),
            (3.4, "i. nebulosa", 92),
            (5.2, "ii. gigante roja", 92),
            (7.0, "iii. supernoba", 92),
            (8.8, "iv. enana blanca", 92),
            (10.8, "_Brillo de una Estrella Muerta", 78),
        ],
        "cta": CTA_LIBRO, "miniatura": 1,
    },
]

# Imágenes 1080x1350 para carrusel de Instagram: (archivo, título, texto)
CARRUSELES = [
    ("carrusel-01", "(i. cielo estrellado)", "pero ser parte de las brillantes\nsignificaba aceptar todo de ellas.\nSoledad, lejanía y calor."),
    ("carrusel-02", "(ii. amaneció más temprano)", "y aunque me moleste, el sol y yo somos lo mismo."),
    ("carrusel-03", "(xii. nido de arañas)", "el silencio hace que te escuches a ti mismo"),
    ("carrusel-04", "(xiv. lethephobia)", "nadie ve todo. ni siquiera\nlos que amamos más."),
    ("carrusel-05", "(xi. color degradado)", "muy grandes para una sola persona,\npero muy insignificantes para el tiempo"),
    ("carrusel-06", "(xvi. repintando las constelaciones)", "la luz de una estrella muerta\nsigue iluminando."),
]

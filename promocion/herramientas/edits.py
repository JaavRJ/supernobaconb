"""Edits con letra. Cada uno: canción, de qué verso a qué verso, clips de fondo (rutas dentro de promocion/fondos/) y gancho.

- `desde` / `hasta`: el inicio del primer y último verso, tal como está en letra.txt.
- `fondos`: se cambia de clip en cada verso (o cada `cada` versos), en el orden de la lista.
- `gancho`: el texto de arriba de los primeros segundos. Sin emojis (la fuente no los dibuja; van en la descripción).
- `estilo`: amarillo | blanco | serif | rojo.  `bn`: True para blanco y negro.
"""

EDITS = [
    {
        "id": "e01-rulos-coro",
        "cancion": "rulos", "desde": "Esos rulos", "hasta": "Chinita linda",
        "fondos": ["stock/espejo-luces-carro.mp4", "stock/ciudad-desde-carro.mp4", "stock/bengala-oscuro.mp4", "stock/fuegos-artificiales.mp4"],
        "gancho": "pov: le escribiste una canción a tu chinita y todavía no se la enseñas",
        "estilo": "amarillo",
    },
    {
        "id": "e02-rulos-14-febrero",
        "cancion": "rulos", "desde": "Catorce de febrero", "hasta": "Would you notice",
        "fondos": ["stock/calle-farol.mp4", "stock/carretera-bn.mp4", "stock/espejo-luces-carro.mp4", "stock/ciudad-desde-carro.mp4"],
        "gancho": "pa los que pasaron el 14 de febrero solos en su cuarto",
        "estilo": "blanco", "antes": 0.4,
    },
    {
        "id": "e03-rulos-besame",
        "cancion": "rulos", "desde": "Ven, bésame", "hasta": "Tú tienes cara",
        "fondos": ["stock/fuegos-artificiales.mp4", "stock/bengala-oscuro.mp4", "stock/espejo-luces-carro.mp4", "stock/ciudad-desde-carro.mp4", "stock/fuegos-artificiales.mp4"],
        "gancho": "cuando por fin deja de fingir que no le gustas",
        "estilo": "rojo",
    },
    {
        "id": "e04-nohablobien-aves",
        "cancion": "nohablobien", "desde": "Yo solo quería", "hasta": "Y ahora me toca",
        "fondos": ["stock/aves-cielo.mp4", "stock/gaviotas-lento.mp4", "stock/tren-ventana.mp4", "stock/ventana-cuarto.mp4"],
        "gancho": "nadie te avisa que crecer era esto",
        "estilo": "blanco",
    },
    {
        "id": "e05-nohablobien-veinte",
        "cancion": "nohablobien", "desde": "Siento que la vida", "hasta": "Quizá por eso",
        "fondos": ["stock/trafico-lluvia.mp4", "stock/lluvia-ventana-ciudad.mp4", "stock/calle-farol.mp4", "stock/ventana-cuarto.mp4"],
        "gancho": "cuando todos ya saben qué hacer con su vida menos tú",
        "estilo": "amarillo",
    },
    {
        "id": "e06-nohablobien-gritame",
        "cancion": "nohablobien", "desde": "Grítame", "hasta": "Necesito que grites",
        "fondos": ["stock/ciudad-desde-carro.mp4", "stock/nubes-oscuras.mp4", "stock/estrellas-timelapse.mp4"],
        "gancho": "mándasela a quien te contesta aunque sean las 3 am",
        "estilo": "amarillo",
    },
    {
        "id": "e07-nohablobien-ano-bueno",
        "cancion": "nohablobien", "desde": "Haz lo importante", "hasta": "Porque no quiero morirme y haber",
        "fondos": ["stock/estrellas-timelapse.mp4", "stock/aves-atardecer.mp4", "stock/fuegos-artificiales.mp4"],
        "gancho": "¿tú ya tuviste tu año bueno?",
        "estilo": "serif", "bn": True,
    },
    {
        "id": "e08-part3-perdon",
        "cancion": "part3", "desde": "Sé que en este punto", "hasta": "Pero sé que tú",
        "fondos": ["stock/luna-nubes-bn.mp4", "stock/carretera-bn.mp4", "stock/nubes-oscuras.mp4", "stock/calle-farol.mp4", "stock/lluvia-ventana-ciudad.mp4"],
        "gancho": "pov: la regaste y ya no esperas que te perdone",
        "estilo": "blanco", "bn": True,
    },
    {
        "id": "e09-part3-perdonarme",
        "cancion": "part3", "desde": "El dolor que te causé", "hasta": "No quiero tu perdón",
        "fondos": ["stock/carretera-bn.mp4", "stock/luna-nubes-bn.mp4", "stock/trafico-lluvia.mp4", "stock/nubes-oscuras.mp4", "stock/calle-farol.mp4"],
        "gancho": "cuando al que más te cuesta perdonar es a ti",
        "estilo": "rojo", "bn": True,
    },
    {
        "id": "e10-part3-intro",
        "cancion": "part3", "desde": "Fucking Supernoba", "hasta": "Sé que en este punto",
        "fondos": ["stock/espejo-luces-carro.mp4", "stock/luna-nubes-bn.mp4", "stock/carretera-bn.mp4"],
        "gancho": "yo diciendo mi propio nombre en mi canción porque nadie más lo iba a hacer",
        "estilo": "rojo", "antes": 0.3,
    },
]

import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { OG_SIZE } from "./og";

// Archivos fijos: se leen una vez y la imagen se genera al compilar
const dir = join(process.cwd(), "src", "lib", "seo");
const [cinzel, starFile] = await Promise.all([
  readFile(join(dir, "fonts", "CinzelDecorative-Regular.ttf")),
  readFile(join(dir, "estrella.png"), "base64"),
]);
const star = `data:image/png;base64,${starFile}`;

/** Imagen para compartir con la identidad del sitio: fondo cósmico, SUPERN✦BA con la estrella-brújula y las tres facetas */
export function defaultOgImage(): ImageResponse {
  const letter = { fontSize: 148, letterSpacing: 6, lineHeight: 1 };
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "#eef0f6",
          fontFamily: "Cinzel Decorative",
          background: "radial-gradient(120% 90% at 62% 38%, #101934 0%, #070b18 48%, #03040a 100%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={letter}>SUPERN</span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={star} width={150} height={149} alt="" style={{ margin: "0 4px" }} />
          <span style={letter}>BA</span>
        </div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 34, letterSpacing: 4, color: "#f2d9a6" }}>
          el que piensa · el que escribe · el que canta
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "Cinzel Decorative", data: cinzel, style: "normal", weight: 400 }] },
  );
}

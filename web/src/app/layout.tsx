import type { Metadata } from "next";
import type { CSSProperties } from "react";
import {
  Cinzel,
  Cinzel_Decorative,
  Cormorant_Garamond,
  Inter,
  Uncial_Antiqua,
} from "next/font/google";
import { Backdrop } from "@/components/theme/Backdrop";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { PlayerSlot } from "@/components/layout/PlayerSlot";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkipLink } from "@/components/layout/SkipLink";
import { site } from "@/content/site";
import { withBasePath } from "@/lib/base-path";
import { OG_ALT, OG_PATH, OG_SIZE } from "@/lib/seo/og";
import { getSiteBaseUrl } from "@/lib/site-url";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const cinzel = Cinzel_Decorative({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-cinzel",
});
const cinzelText = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-cinzel-text",
});
const uncial = Uncial_Antiqua({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-uncial",
});
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  metadataBase: getSiteBaseUrl(),
  title: { default: site.name, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  // Los íconos viven en public/ y no en app/: con "@" en el basePath Next trata la ruta como paralela
  // y a los íconos de app/ les pone un sufijo de hash sin prefijo, que da 404.
  icons: {
    icon: [
      { url: withBasePath("/favicon.ico"), sizes: "any" },
      { url: withBasePath("/icon.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: withBasePath("/apple-icon.png"), sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "es_MX",
    title: site.name,
    description: site.description,
    images: [{ url: OG_PATH, alt: OG_ALT, ...OG_SIZE }],
  },
  twitter: {
    card: "summary_large_image",
    title: site.name,
    description: site.description,
    images: [{ url: OG_PATH, alt: OG_ALT }],
  },
};

// El CSS no puede llevar el basePath a mano: la estrella (máscara y fondos) llega por esta variable
const STAR_IMAGE_STYLE = { "--star-image": `url("${withBasePath("/brand/estrella.jpg")}")` } as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" style={STAR_IMAGE_STYLE} className={[
        inter.variable,
        cinzel.variable,
        cinzelText.variable,
        uncial.variable,
        cormorant.variable,
      ].join(" ")}
    >
      <body>
        <Backdrop variant="cosmos" />
        <PlayerProvider>
          <SkipLink />
          <SiteHeader />
          <main id="contenido">{children}</main>
          <SiteFooter />
          <PlayerSlot />
        </PlayerProvider>
      </body>
    </html>
  );
}

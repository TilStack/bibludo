import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/nunito/wght.css";
import "./globals.css";
import "./animations.css";
import { SCRIPT_INITIAL } from "@/lib/script-initial";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: `${SITE.nom}, jeux bibliques gratuits`, template: `%s | ${SITE.nom}` },
  description: SITE.description,
  openGraph: {
    title: SITE.nom,
    description: SITE.description,
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#14305f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INITIAL }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

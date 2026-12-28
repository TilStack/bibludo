import type { Metadata } from "next";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/nunito/wght.css";
import "./globals.css";
import "./ecrans.css";
import "./animations.css";
import { PageIntrouvable } from "@/components/PageIntrouvable";
import { LANGUE_PAR_DEFAUT } from "@/lib/langues";
import { SCRIPT_INITIAL } from "@/lib/script-initial";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: `404 | ${SITE.nom}` };

export default function Page() {
  return (
    <html lang={LANGUE_PAR_DEFAUT} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INITIAL }} />
      </head>
      <body><PageIntrouvable /></body>
    </html>
  );
}

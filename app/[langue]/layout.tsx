import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/nunito/wght.css";
import "../globals.css";
import "../ecrans.css";
import "../animations.css";
import { FournisseurLangue } from "@/components/Langue";
import { RetourAndroid } from "@/components/RetourAndroid";
import { CODES } from "@/lib/langues";
import { langueDeLaPage } from "@/lib/pages";
import { SCRIPT_INITIAL } from "@/lib/script-initial";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.nom, template: `%s | ${SITE.nom}` },
};

export const viewport: Viewport = { themeColor: "#14305f" };

export const generateStaticParams = () => CODES.map((langue) => ({ langue }));

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const langue = await langueDeLaPage();
  return (
    <html lang={langue} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INITIAL }} />
      </head>
      <body>
        <FournisseurLangue langue={langue}>{children}</FournisseurLangue>
        {process.env.NEXT_PUBLIC_APPLI && <RetourAndroid />}
      </body>
    </html>
  );
}

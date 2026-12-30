import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/nunito/wght.css";
import "@fontsource-variable/rubik/wght.css";
import "../globals.css";
import "../lancement.css";
import "../ecrans.css";
import "../animations.css";
import { HorsConnexion } from "@/components/Installation";
import { FournisseurLangue } from "@/components/Langue";
import { RetourAndroid } from "@/components/RetourAndroid";
import { adresse, CODES, deDroiteAGauche } from "@/lib/langues";
import { langueDeLaPage } from "@/lib/pages";
import { SCRIPT_INITIAL } from "@/lib/script-initial";
import { APPLI, SITE } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  return {
    metadataBase: new URL(SITE.url),
    title: { default: SITE.nom, template: `%s | ${SITE.nom}` },
    // Pour l'ajout à l'écran d'accueil. L'application mobile est déjà installée.
    ...(!APPLI && { manifest: adresse(await langueDeLaPage(), "/manifest.webmanifest"), appleWebApp: { title: SITE.nom } }),
  };
}

export const viewport: Viewport = { themeColor: "#14305f" };

export const generateStaticParams = () => CODES.map((langue) => ({ langue }));

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const langue = await langueDeLaPage();
  return (
    <html lang={langue} dir={deDroiteAGauche(langue) ? "rtl" : undefined} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INITIAL }} />
      </head>
      <body>
        <FournisseurLangue langue={langue}>{children}</FournisseurLangue>
        {process.env.NEXT_PUBLIC_APPLI ? <RetourAndroid /> : <HorsConnexion />}
      </body>
    </html>
  );
}

import { CODES, estLangue, LANGUE_PAR_DEFAUT } from "@/lib/langues";
import { SITE } from "@/lib/site";
import { TEXTES } from "@/textes";

export const generateStaticParams = () => CODES.map((langue) => ({ langue }));

/** Décrit Bibludo au téléphone qui l'ajoute à son écran d'accueil : nom, icônes, plein écran. */
export async function GET(_: Request, { params }: { params: Promise<{ langue: string }> }) {
  const { langue } = await params;
  if (!estLangue(langue)) return new Response(null, { status: 404 });
  return Response.json(
    {
      id: "/",
      name: SITE.nom,
      short_name: SITE.nom,
      description: TEXTES[langue].pages.accueil.description,
      lang: langue,
      // Sur iPhone, l'app installée ne voit pas les réglages de Safari : l'adresse lui donne la langue.
      start_url: langue === LANGUE_PAR_DEFAUT ? "/" : `/?langue=${langue}`,
      scope: "/",
      display: "standalone",
      background_color: "#14305f",
      theme_color: "#14305f",
      icons: [
        { src: "/icones/192.png", sizes: "192x192", type: "image/png" },
        { src: "/icones/512.png", sizes: "512x512", type: "image/png" },
        { src: "/icones/512-pleine.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}

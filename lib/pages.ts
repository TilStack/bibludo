import type { Metadata } from "next";
import { langue as langueRacine } from "next/root-params";
import { notFound } from "next/navigation";
import { TEXTES, type Textes } from "@/textes";
import { adresse, CODES, estLangue, LANGUE_PAR_DEFAUT, LANGUES } from "./langues";
import { SITE } from "./site";
import { sansCesures } from "./texte";

/** Langue de la page, d'après son adresse. Pour le serveur ; dans les composants : `useLangue`. */
export async function langueDeLaPage() {
  const code = await langueRacine();
  return estLangue(code) ? code : notFound();
}

/** Questions, grilles ou versets d'un jeu, dans la langue de la page : seule celle-ci part au navigateur. */
export async function contenu<T>(nom: string): Promise<T> {
  return (await import(`../content/${await langueDeLaPage()}/${nom}.json`)).default as T;
}

/** Image montrée quand on partage un lien, sur WhatsApp par exemple. */
const PARTAGE = { url: "/partage.png", width: 1024, height: 500, alt: SITE.nom };

/** « Mots croisés - jeu biblique gratuit » : le nom seul ne dit pas à Google qu'il s'agit de la Bible. */
function titreJeu({ titreJeu: t }: Textes, nom: string) {
  return `${nom} - ${/bib[el]|bíbl|圣经|библ|الكتاب المقدس|מקרא/i.test(nom) ? t.simple : t.biblique}`;
}

function metadonnees(chemin: string, lire: (textes: Textes) => { titre: string; description: string }) {
  return async (): Promise<Metadata> => {
    const langue = await langueDeLaPage();
    const { titre, description } = lire(TEXTES[langue]);
    return {
      title: chemin === "/" ? { absolute: titre } : titre,
      description,
      alternates: {
        canonical: adresse(langue, chemin),
        languages: {
          ...Object.fromEntries(CODES.map((code) => [code, adresse(code, chemin)])),
          "x-default": adresse(LANGUE_PAR_DEFAUT, chemin),
        },
      },
      openGraph: {
        images: [PARTAGE],
        title: chemin === "/" ? SITE.nom : titre, description, type: "website", siteName: SITE.nom,
        url: adresse(langue, chemin), locale: LANGUES[langue].region,
      },
      twitter: { card: "summary_large_image" },
    };
  };
}

export const metadonneesPage = (chemin: string, page: keyof Textes["pages"]) =>
  metadonnees(chemin, (t) => ({ ...t.pages[page], titre: sansCesures(t.pages[page].titre) }));
export const metadonneesJeu = (id: keyof Textes["jeux"]) =>
  metadonnees(`/jeux/${id}`, (t) => ({ titre: titreJeu(t, sansCesures(t.jeux[id].nom)), description: t.jeux[id].description }));

/** Informations du site qui peuvent changer sans toucher aux écrans. */
export const SITE = {
  nom: "Bibludo",
  url: "https://bibludo.tilstack.me",
  createur: {
    nom: "TilStack",
    vraiNom: "Tientcheu Israël",
    portfolio: "https://tilstack.me",
    realisations: "https://tilstack.me/projects",
  },
  contact: {
    email: "contact@tilstack.me",
    whatsapp: "237678548542",
    whatsappAffiche: "678 54 85 42",
  },
  /** Date de la politique de confidentialité, à changer avec son texte (`content/<langue>/confidentialite.json`). */
  confidentialite: "2026-12-28",
  communaute: {
    nom: "Full Gospel Mission Cameroun",
    /**
     * Chemin du logo de l'église dans `public/`, ou `null` pour ne pas l'afficher.
     * À renseigner seulement après l'accord écrit de l'église.
     */
    logo: null as string | null,
  },
};

/** Vrai dans l'application mobile, faux sur le site. */
export const APPLI = Boolean(process.env.NEXT_PUBLIC_APPLI);

/** Google Play et l'App Store refusent souvent les dons hors de leur paiement : ils restent sur le site. */
export const DON = !APPLI;

export const COMPTES_DON = [
  {
    id: "orange",
    nom: "Orange Money",
    code: "#150#",
    numero: "640 75 65 46",
    titulaire: "TIENTCHEU TOUKO ISRAEL",
  },
  {
    id: "mtn",
    nom: "MTN MoMo",
    code: "*126#",
    numero: "678 54 85 42",
    titulaire: "TIENTCHEU TOUKO ISRAEL",
  },
] as const;

/** Pour payer par carte : le donateur passe par ce service, et l'argent arrive sur le premier compte ci-dessus. Aucune carte n'est saisie sur le site. */
export const CARTE_DON = "https://www.worldremit.com/en/cameroon/mobile-money";

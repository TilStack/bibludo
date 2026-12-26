/** Informations du site qui peuvent changer sans toucher aux écrans. */
export const SITE = {
  nom: "Bibludo",
  description:
    "Des jeux bibliques gratuits, en français, pour les jeunes et les familles.",
  voeux: "Bonne année 2027",
  createur: {
    nom: "TilStack",
    portfolio: "https://tilstack.me",
    mention: "Fait avec amour au Cameroun",
  },
  contact: {
    email: "contact@tilstack.me",
    whatsapp: "237678548542",
    whatsappAffiche: "678 54 85 42",
  },
  communaute: {
    nom: "Full Gospel Mission Cameroun",
    /**
     * Chemin du logo de l'église dans `public/`, ou `null` pour ne pas l'afficher.
     * À renseigner seulement après l'accord écrit de l'église.
     */
    logo: null as string | null,
  },
};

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

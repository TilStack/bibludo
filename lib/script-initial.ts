import { adresse, CODES, LANGUE_PAR_DEFAUT } from "./langues.ts";

export const CLE_REGLAGES = "bibludo.reglages";

/** Présent le temps d'une visite : l'écran de chargement ne revient pas à chaque retour à l'accueil. */
const CLE_LANCEMENT = "bibludo.lancement";

/** Toutes les adresses de l'accueil, sur le site et dans l'application (`/fr/index.html`). */
const ADRESSE_ACCUEIL = `^/(${CODES.join("|")})?/?(index\\.html)?$`;

const ACCUEILS = Object.fromEntries(CODES.filter((code) => code !== LANGUE_PAR_DEFAUT).map((code) => [code, adresse(code, "/")]));

/**
 * Exécuté dans le <head>, avant le premier affichage, pour éviter un éclair
 * de mauvais thème. Doit rester équivalent à `appliquer`, dans
 * `reglages.ts`. Le joueur qui a choisi une autre langue la retrouve en ouvrant
 * l'accueil ; les autres adresses gardent la langue du lien. L'app installée donne sa
 * première langue dans l'adresse (`/?langue=en`).
 * `data-lancement` montre l'écran de chargement (`components/Lancement.tsx`) à la première ouverture
 * de l'accueil. Ce fichier reste sans import React, car le serveur le lit.
 */
export const SCRIPT_INITIAL = `(function(){var r={};try{r=JSON.parse(localStorage.getItem("${CLE_REGLAGES}"))||{}}catch(e){}
var l=${JSON.stringify(ACCUEILS)}[r.langue||new URLSearchParams(location.search).get("langue")];if(l&&location.pathname==="/")return location.replace(l);
var d=new Date(),f=d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6),h=document.documentElement.dataset;
h.theme=r.theme==="sombre"||(r.theme==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)?"sombre":"clair";
h.decor=(typeof r.decor==="boolean"?r.decor:f)?"fetes":"annee";
try{if(new RegExp(${JSON.stringify(ADRESSE_ACCUEIL)}).test(location.pathname)&&!sessionStorage.getItem("${CLE_LANCEMENT}")){sessionStorage.setItem("${CLE_LANCEMENT}","1");h.lancement=""}}catch(e){}})()`;

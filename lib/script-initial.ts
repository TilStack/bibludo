import { adresse, CODES, LANGUE_PAR_DEFAUT } from "./langues.ts";

export const CLE_REGLAGES = "bibludo.reglages";

const ACCUEILS = Object.fromEntries(CODES.filter((code) => code !== LANGUE_PAR_DEFAUT).map((code) => [code, adresse(code, "/")]));

/**
 * Exécuté dans le <head>, avant le premier affichage, pour éviter un éclair
 * de mauvais thème. Doit rester équivalent à `appliquer`, dans
 * `reglages.ts`. Le joueur qui a choisi une autre langue la retrouve en ouvrant
 * l'accueil ; les autres adresses gardent la langue du lien. L'app installée donne sa
 * première langue dans l'adresse (`/?langue=en`). Ce fichier reste
 * sans import React, car le serveur le lit.
 */
export const SCRIPT_INITIAL = `(function(){var r={};try{r=JSON.parse(localStorage.getItem("${CLE_REGLAGES}"))||{}}catch(e){}
var l=${JSON.stringify(ACCUEILS)}[r.langue||new URLSearchParams(location.search).get("langue")];if(l&&location.pathname==="/")location.replace(l);
var d=new Date(),f=d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6),h=document.documentElement.dataset;
h.theme=r.theme==="sombre"||(r.theme==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)?"sombre":"clair";
h.decor=(typeof r.decor==="boolean"?r.decor:f)?"fetes":"annee"})()`;

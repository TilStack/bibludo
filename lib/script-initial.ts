export const CLE_REGLAGES = "bibludo.reglages";

/**
 * Exécuté dans le <head>, avant le premier affichage, pour éviter un éclair
 * de mauvais thème. Doit rester équivalent à `appliquer`, dans
 * `reglages.ts`. Ce fichier reste sans import React, car le serveur le lit.
 */
export const SCRIPT_INITIAL = `(function(){var r={};try{r=JSON.parse(localStorage.getItem("${CLE_REGLAGES}"))||{}}catch(e){}
var d=new Date(),f=d.getMonth()===11||(d.getMonth()===0&&d.getDate()<=6),h=document.documentElement.dataset;
h.theme=r.theme==="sombre"||(r.theme==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches)?"sombre":"clair";
h.decor=(typeof r.decor==="boolean"?r.decor:f)?"fetes":"annee"})()`;

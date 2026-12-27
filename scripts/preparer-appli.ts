/**
 * Prépare `out/` pour l'application mobile, après `next build`.
 *
 * Capacitor répond avec `out/index.html` à toute adresse sans extension. Ce fichier
 * renvoie donc vers la vraie page : l'accueil dans la langue du joueur, ou la page demandée.
 */
import { writeFileSync } from "node:fs";
import { CODES, LANGUE_PAR_DEFAUT } from "../lib/langues.ts";
import { CLE_REGLAGES } from "../lib/script-initial.ts";

const aiguillage = `(function(){var codes=${JSON.stringify(CODES)},r={},p=location.pathname;
try{r=JSON.parse(localStorage.getItem("${CLE_REGLAGES}"))||{}}catch(e){}
var choix=[r.langue].concat((navigator.languages||[]).map(function(l){return l.slice(0,2)}));
var langue=choix.find(function(l){return codes.indexOf(l)>=0})||"${LANGUE_PAR_DEFAUT}";
if(codes.indexOf(p.split("/")[1])<0)p="/"+langue;
location.replace(p.replace(/\\/$/,"")+"/index.html"+location.search+location.hash)})()`;

writeFileSync("out/index.html", `<!doctype html>
<html lang="${LANGUE_PAR_DEFAUT}">
<head><meta charset="utf-8"><title>Bibludo</title><style>html{background:#14305f}</style><script>${aiguillage}</script></head>
<body></body>
</html>
`);

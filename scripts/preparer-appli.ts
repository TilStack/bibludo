/**
 * Prépare `out/` pour l'application mobile, après `next build`.
 *
 * Capacitor répond avec `out/index.html` à toute adresse sans extension. Ce fichier
 * renvoie donc vers la vraie page : l'accueil dans la langue du joueur, ou la page demandée.
 *
 * C'est aussi la première page à chaque ouverture : elle recopie d'abord la mémoire native du
 * téléphone dans le `localStorage`, avant que les jeux ne le lisent (voir `lib/stockage.ts`).
 */
import { rmSync, writeFileSync } from "node:fs";
import { CODES, LANGUE_PAR_DEFAUT } from "../lib/langues.ts";
import { CLE_REGLAGES } from "../lib/script-initial.ts";
import { PREFIXE } from "../lib/stockage.ts";

const ATTENTE_MAXIMUM = 2000;

const aiguillage = `(function(){var parti=false;
function natif(methode,options){return Capacitor.nativePromise("Preferences",methode,options||{})}
function restaurer(){return natif("keys").then(function(r){return Promise.all(r.keys.filter(function(c){return c.indexOf("${PREFIXE}")===0}).map(function(c){
return natif("get",{key:c}).then(function(v){if(!parti&&v.value!==null)localStorage.setItem(c,v.value)})}))})}
function partir(){if(parti)return;parti=true;var codes=${JSON.stringify(CODES)},r={},p=location.pathname;
try{r=JSON.parse(localStorage.getItem("${CLE_REGLAGES}"))||{}}catch(e){}
var choix=[r.langue].concat((navigator.languages||[]).map(function(l){return l.slice(0,2)}));
var langue=choix.find(function(l){return codes.indexOf(l)>=0})||"${LANGUE_PAR_DEFAUT}";
if(codes.indexOf(p.split("/")[1])<0)p="/"+langue;
location.replace(p.replace(/\\/$/,"")+"/index.html"+location.search+location.hash)}
setTimeout(partir,${ATTENTE_MAXIMUM});
try{restaurer().then(partir,partir)}catch(e){partir()}})()`;

// Aucun bouton n'y mène dans l'application (voir `DON`, dans `lib/site.ts`).
for (const langue of CODES) rmSync(`out/${langue}/don`, { recursive: true });

writeFileSync("out/index.html", `<!doctype html>
<html lang="${LANGUE_PAR_DEFAUT}">
<head><meta charset="utf-8"><title>Bibludo</title><link rel="icon" href="/icon.svg"><style>html{background:#14305f}</style><script>${aiguillage}</script></head>
<body></body>
</html>
`);

/**
 * Essaie l'application dans un vrai moteur Android, par le protocole de débogage de Chrome.
 *   adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>
 *   node scripts/essai-appli.mjs http://localhost:9222 captures/
 * Avec `--page <javascript>`, évalue seulement cette expression dans la page et l'affiche.
 * Ouvre chaque jeu depuis le catalogue, comme un joueur, puis chaque langue par son adresse.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const [base = "http://localhost:9222", dossier = "captures", expression] = process.argv.slice(2);

const pause = (ms) => new Promise((fini) => setTimeout(fini, ms));
const cible = (await (await fetch(`${base}/json`)).json()).find((c) => c.type === "page");
const prise = new WebSocket(cible.webSocketDebuggerUrl);
await new Promise((ouvert) => { prise.onopen = ouvert; });

let numero = 0;
const attentes = new Map();
const soucis = [];
prise.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) return void attentes.get(m.id)?.(m);
  if (m.method === "Runtime.exceptionThrown") soucis.push(`exception : ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400) soucis.push(`${m.params.response.status} : ${m.params.response.url}`);
  if (m.method === "Network.requestWillBeSent" && !m.params.request.url.startsWith(origine) && /^http/.test(m.params.request.url)) soucis.push(`adresse extérieure : ${m.params.request.url}`);
};
const envoyer = (method, params = {}) => new Promise((repondu) => {
  attentes.set(++numero, repondu);
  prise.send(JSON.stringify({ id: numero, method, params }));
});
// `userGesture` : le navigateur ignore, pour le bouton Retour, les pages ouvertes sans geste du joueur.
const lire = async (expression) => (await envoyer("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true })).result?.result?.value;
if (dossier === "--page") {
  console.log(await lire(expression));
  process.exit();
}
mkdirSync(dossier, { recursive: true });
// Avant tout geste simulé : l'écran de chargement joue sa musique seulement si le téléphone le permet.
const son = await envoyer("Runtime.evaluate", { expression: `(async () => { const c = new AudioContext(); await new Promise((r) => setTimeout(r, 800)); return c.state; })()`, returnByValue: true, awaitPromise: true });
console.log("Son sans geste :", son.result?.result?.value);
const origine = await lire("location.origin");
await envoyer("Runtime.enable");
await envoyer("Network.enable");
await envoyer("Page.enable");

/** Attend qu'une condition écrite en JavaScript soit vraie dans la page. */
async function attendre(condition, quoi) {
  for (let i = 0; i < 40; i++) {
    if (await lire(`Boolean(${condition})`)) return true;
    await pause(150);
  }
  soucis.push(`délai dépassé : ${quoi} (page ${await lire("location.pathname")})`);
  return false;
}
async function capture(nom) {
  const { result } = await envoyer("Page.captureScreenshot", { format: "jpeg", quality: 70 });
  if (result) writeFileSync(`${dossier}/${nom}.jpg`, Buffer.from(result.data, "base64"));
}
const aller = (chemin) => lire(`location.assign(${JSON.stringify(chemin)})`);
const verifierImages = async (page) => {
  const cassees = await lire(`[...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src).join()`);
  if (cassees) soucis.push(`images cassées sur ${page} : ${cassees}`);
};

await attendre(`document.documentElement.dataset.lancement === undefined`, "fin de l'écran de chargement");
await aller("/");
await attendre(`document.querySelector("h1, .accueil") && location.pathname !== "/"`, "accueil");
await pause(1000);
await capture("accueil");

await aller("/fr/jeux/");
await attendre(`document.querySelector(".vignette")`, "catalogue");
await pause(1500);
await capture("catalogue");
if (await lire(`document.querySelector('a[href*="/don"]')`) !== null) soucis.push("lien vers la page de don");
await verifierImages("catalogue");

const { JEUX } = await import("../lib/jeux.ts");
const { estSorti } = await import("../lib/sortie.ts");
const jeux = JEUX.filter((j) => j.lien && estSorti(j)).map((j) => j.lien);
const aVenir = JEUX.filter((j) => j.lien && !estSorti(j)).map((j) => j.lien);

// Avant sa sortie, un jeu n'a pas de bouton dans le catalogue, et sa page annonce la date.
for (const lien of aVenir) {
  const nom = lien.split("/").pop();
  await aller(`/fr${lien}/`);
  await attendre(`location.pathname.startsWith("/fr${lien}") && document.querySelector("main")?.innerText.includes("Disponible")`, `date de sortie de ${nom}`);
  await capture(`a-venir-${nom}`);
}

for (const lien of jeux) {
  const adresse = `/fr${lien}`;
  const nom = lien.split("/").pop();
  const avant = soucis.length;
  await aller("/fr/jeux/");
  await attendre(`location.pathname.startsWith("/fr/jeux/") && document.querySelector(".page-catalogue") && Object.keys(document.querySelector(".page-catalogue")).some((c) => c.startsWith("__react"))`, "catalogue prêt");
  // Le catalogue ne montre que le bouton du jeu choisi : on choisit la vignette, puis on joue.
  await lire(`(() => { window.sansRechargement = true; })()`);
  const clic = `(() => { const a = [...document.querySelectorAll("a:not(.vignette)")].find((x) => new URL(x.href).pathname.replace(/\\/$/, "") === ${JSON.stringify(adresse)}); if (a) a.click(); return Boolean(a); })()`;
  let ouvert = await lire(clic);
  if (!ouvert) {
    for (let i = 0; !ouvert && i < 60; i++) {
      const reste = await lire(`(() => { const b = document.querySelectorAll(".vignette")[${i}]; if (b) b.click(); return Boolean(b); })()`);
      if (!reste) break;
      await pause(60);
      ouvert = await lire(clic);
    }
  }
  if (!ouvert) soucis.push(`lien introuvable : ${adresse}`);
  await attendre(`location.pathname.startsWith(${JSON.stringify(adresse)}) && !document.querySelector(".page-catalogue") && document.querySelector("main")`, adresse);
  if (!(await lire("window.sansRechargement"))) soucis.push(`${nom} : page rechargée au lieu d'une navigation interne`);
  // Le premier bouton du jeu : commencer, ou choisir une réponse.
  // Certains jeux chargent d'abord un dictionnaire ou un décor en 3D.
  await attendre(`document.querySelector("main button:not(:disabled)")`, `premier bouton de ${nom}`);
  const boutons = await lire(`document.querySelectorAll("main button:not(:disabled)").length`);
  await lire(`document.querySelector("main button:not(:disabled)")?.click()`);
  await pause(700);
  await verifierImages(nom);
  await capture(`jeu-${nom}`);
  console.log(soucis.length === avant ? "ok   " : "SOUCI", nom, `(${boutons} boutons)`, soucis.slice(avant).join(" | "));
}

for (const langue of ["en", "de", "es", "it", "zh", "ru", "ar", "he"]) {
  await aller(`/${langue}/jeux/quiz/`);
  await attendre(`document.documentElement.lang === "${langue}" && document.querySelector("main button")`, `quiz ${langue}`);
  await capture(`quiz-${langue}`);
}
await aller("/fr/");

console.log(`\n${jeux.length} jeux ouverts, ${aVenir.length} à venir, ${soucis.length} souci(s)`);
soucis.forEach((s) => console.log("-", s));
process.exit(soucis.length ? 1 : 0);

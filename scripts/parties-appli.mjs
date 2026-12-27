/**
 * Joue sept parties du début à la fin dans l'application, en touchant l'écran comme un joueur.
 *   node scripts/parties-appli.mjs http://localhost:9222 [quiz memory …]
 * Même connexion que `essai-appli.mjs`. Les bonnes réponses viennent de `content/fr/`.
 */
import { readFileSync } from "node:fs";

const [base = "http://localhost:9222", ...demandes] = process.argv.slice(2);
const pause = (ms) => new Promise((fini) => setTimeout(fini, ms));
const contenu = (nom) => JSON.parse(readFileSync(new URL(`../content/fr/${nom}.json`, import.meta.url), "utf8"));
/** Le site ajoute des espaces insécables et des césures : on compare sans eux. */
const net = (texte) => texte.replace(/[\s\u00ad\u202f\u00a0]+/g, "");

const cible = (await (await fetch(`${base}/json`)).json()).find((c) => c.type === "page");
const prise = new WebSocket(cible.webSocketDebuggerUrl);
await new Promise((ouvert) => { prise.onopen = ouvert; });
let numero = 0;
let exceptions = [];
const attentes = new Map();
prise.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) return void attentes.get(m.id)?.(m);
  if (m.method === "Runtime.exceptionThrown") exceptions.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
};
const envoyer = (method, params = {}) => new Promise((repondu) => {
  attentes.set(++numero, repondu);
  prise.send(JSON.stringify({ id: numero, method, params }));
});
const lire = async (expression) => (await envoyer("Runtime.evaluate", { expression, returnByValue: true })).result?.result?.value;
await envoyer("Runtime.enable");

async function attendre(condition, quoi, secondes = 15) {
  for (const limite = Date.now() + secondes * 1000; Date.now() < limite; await pause(60)) if (await lire(`Boolean(${condition})`)) return;
  throw new Error(`délai dépassé : ${quoi}`);
}
/** Pose un vrai doigt au centre de l'élément. Faux s'il n'existe pas. */
async function toucher(element, defiler = true) {
  const point = await lire(`(() => { const e = ${element}; if (!e) return null;
    ${defiler ? `const c = e.getBoundingClientRect(); if (c.top < 0 || c.bottom > innerHeight) e.scrollIntoView({ block: "center", behavior: "instant" });` : ""}
    const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  if (!point) return false;
  await envoyer("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
  await envoyer("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  return true;
}
const NET = `((t) => t.replace(/[\\s\\u00ad\\u202f\\u00a0]+/g, ""))`;
const bouton = (zone, texte) => `[...document.querySelectorAll(${JSON.stringify(zone)})].find((b) => ${NET}(b.innerText).startsWith(${JSON.stringify(net(texte))}))`;
const texteDe = (selecteur) => lire(`document.querySelector(${JSON.stringify(selecteur)})?.innerText ?? ""`);
const FINI = `document.querySelector(".resultat")`;
const VERDICT = `document.querySelector(".verdict .bouton-rouge")`;

/** Quiz, « Qui a dit ça ? », « Vrai ou faux » : répondre, puis « Suivant », jusqu'au résultat. */
const questions = (repondre) => async () => {
  while (!(await lire(`Boolean(${FINI})`))) {
    await repondre();
    await attendre(VERDICT, "verdict");
    await pause(700);
    await toucher(VERDICT);
    await attendre(`!${VERDICT}`, "question suivante");
    await pause(500);
  }
};

/** Ballons et pêche : toucher les bons mots pendant qu'ils bougent. */
const cibles = (zone, titres, estBon) => async () => {
  while (!(await lire(`Boolean(${FINI})`))) {
    const suite = `document.querySelector(".peche-bas .bouton-rouge")`;
    const titre = net(await texteDe(".titre-jeu"));
    const manche = titres.find((m) => net(m.titre) === titre);
    if (!manche) throw new Error(`manche inconnue : ${titre}`);
    await pause(900);
    await toucher(suite);
    await attendre(`!${suite}`, "départ");
    while (!(await lire(`Boolean(${suite})`))) {
      const mots = (await lire(`[...document.querySelectorAll("${zone} button:not(:disabled):not([hidden])")].filter((b) => { const r = b.getBoundingClientRect(), c = document.querySelector("${zone}").getBoundingClientRect(); return r.top > c.top && r.bottom < c.bottom && r.left > c.left && r.right < c.right; }).map((b) => b.innerText)`)) ?? [];
      const bon = mots.find((mot) => estBon(manche, net(mot)));
      if (bon) await toucher(bouton(`${zone} button:not(:disabled):not([hidden])`, bon), false);
      await pause(150);
    }
    await pause(2600);
    await toucher(suite);
    await pause(600);
  }
};

const quiz = contenu("quiz"), paroles = contenu("paroles"), affirmations = contenu("vrai-faux");
const PARTIES = {
  quiz: questions(async () => {
    const titre = net(await texteDe("h1.question"));
    const question = quiz.find((q) => net(q.question) === titre);
    if (!question) throw new Error(`question inconnue : ${titre}`);
    await toucher(bouton(".reponses button", question.bonne));
  }),
  "vrai-faux": questions(async () => {
    const titre = net(await texteDe("h1.vrai-carte"));
    await toucher(`document.querySelector('[data-reponse="${affirmations.find((a) => net(a.affirmation) === titre)?.vrai ? "vrai" : "faux"}"]')`);
  }),
  "qui-a-dit": questions(async () => {
    const page = net(await texteDe("main"));
    const parole = paroles.find((p) => page.includes(net(p.parole)));
    if (!parole) throw new Error("parole inconnue");
    await toucher(bouton("main button", parole.bonne));
  }),
  async memory() {
    const vus = new Map();
    const cartes = await lire(`document.querySelectorAll(".arche-pont button").length`);
    const nom = async (i) => (await lire(`document.querySelectorAll(".arche-pont button")[${i}].ariaLabel`)).replace(/^\D*\d+\D*?[,:] */, "");
    const ouvrir = async (i) => {
      await toucher(`document.querySelectorAll(".arche-pont button")[${i}]`);
      await attendre(`document.querySelectorAll(".arche-pont button")[${i}].dataset.etat`, `carte ${i}`);
      await pause(350);
      return (await nom(i)).split(",")[0];
    };
    for (let i = 0; i < cartes; i++) {
      if (await lire(`document.querySelectorAll(".arche-pont button")[${i}].dataset.etat === "trouvee"`)) continue;
      const animal = await ouvrir(i);
      if (vus.has(animal)) await ouvrir(vus.get(animal));
      else {
        vus.set(animal, i);
        const j = await lire(`[...document.querySelectorAll(".arche-pont button")].findIndex((b, n) => n > ${i} && !b.dataset.etat)`);
        if (j < 0) continue;
        const autre = await ouvrir(j);
        if (autre !== animal && vus.has(autre)) { await ouvrir(j); await ouvrir(vus.get(autre)); }
        else if (autre !== animal) vus.set(autre, j);
      }
    }
    await attendre(VERDICT, "arche complète");
    await pause(700);
    await toucher(VERDICT);
  },
  ballons: cibles(".ballons-ciel", contenu("ballons"), (m, mot) => m.cibles.some((c) => net(c) === mot)),
  peche: cibles(".peche-lac", contenu("peche"), (m, mot) => m.bons.some((b) => net(b.texte ?? b) === mot)),
  async visee() {
    while (!(await lire(`Boolean(${FINI})`))) {
      for (let essai = 0; !(await lire(`Boolean(${VERDICT})`)); essai++) {
        const cadre = await lire(`(() => { scrollTo(0, 0); const r = document.querySelector(".visee-scene").getBoundingClientRect(); return { x: r.x, y: r.y, l: r.width, h: r.height }; })()`);
        const doigt = (x, y) => [{ x: cadre.x + cadre.l * x, y: cadre.y + cadre.h * y }];
        const but = [0.42, 0.5, 0.36][essai % 3];
        await envoyer("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: doigt(0.2, 0.55) });
        for (let i = 1; i <= 10; i++) { await envoyer("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: doigt(0.2 + (but - 0.2) * i / 10, 0.55 - 0.02 * i) }); await pause(40); }
        await envoyer("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await attendre(`${VERDICT} || !document.querySelector('.visee-cote [aria-disabled="true"]')`, "arrivée du tir");
        await pause(500);
      }
      await toucher(VERDICT);
      await attendre(`!${VERDICT}`, "scène suivante");
      await pause(500);
    }
  },
};

const noms = demandes.length ? demandes : Object.keys(PARTIES);
let rates = 0;
await lire(`localStorage.setItem("bibludo.reglages", JSON.stringify({ langue: "fr" }))`);
for (const nom of noms) {
  exceptions = [];
  let bilan;
  try {
    await lire(`location.assign("/fr/jeux/${nom}/")`);
    await attendre(`location.pathname.startsWith("/fr/jeux/${nom}/") && document.querySelector("main button")`, "ouverture");
    await pause(1200);
    await lire(`(() => { window.images = 0; window.debut = performance.now(); requestAnimationFrame(function f() { window.images++; requestAnimationFrame(f); }); })()`);
    const debut = Date.now();
    await PARTIES[nom]();
    await attendre(FINI, "écran de résultat");
    const cadence = await lire(`Math.round(window.images / (performance.now() - window.debut) * 1000)`);
    await pause(2500);
    bilan = `${await texteDe(".resultat h1")}, ${Math.round((Date.now() - debut) / 1000)} s, ${cadence} images/s`;
    if (exceptions.length) throw new Error(exceptions.join(" | "));
    console.log("PARTIE ok   ", nom, ":", bilan.replace(/\s+/g, " "));
  } catch (erreur) {
    rates++;
    console.log("PARTIE SOUCI", nom, ":", erreur.message, bilan ?? "", "| écran :", (await texteDe("main")).replace(/\s+/g, " ").slice(0, 200));
  }
}
process.exit(rates ? 1 : 0);

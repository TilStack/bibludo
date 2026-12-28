import assert from "node:assert/strict";
import test from "node:test";
import {
  avancer, calculerPoints, commencer, type EtapeJouable, type Partie, PARCOURS, scoreMaximum,
} from "../lib/pelerin.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

/** Prouve qu'une étape peut être finie, en jouant à la place du joueur. Un fichier de tests par étape : ils tournent en même temps. */
export function verifierEtape(etape: EtapeJouable) {
  const parcours = PARCOURS[etape];

  const copier = (p: Partie): Partie => ({
    ...p, enfonces: [...p.enfonces], abri: { ...p.abri }, lumieres: [...p.lumieres], rouleaux: [...p.rouleaux], dissipes: [...p.dissipes], rencontres: [...p.rencontres],
  });

  /** Un choix tous les dixièmes de seconde pour tout le parcours, deux fois plus souvent pour un seul obstacle. */
  const PAS_PAR_CHOIX = 6;

  /**
   * Joue toutes les façons de sauter, sans jamais perdre un cœur ni tomber. Le pèlerin avance toujours :
   * à chaque instant, on ne garde que la meilleure récolte pour une même place. `null` si l'arrivée est hors d'atteinte.
   */
  function meilleurePartie(depart: Partie, niveau: Niveau) {
    let etats = [depart];
    while (etats.length > 0) {
      const suivants = new Map<string, Partie>();
      let arrivee: Partie | null = null;
      for (const etat of etats) {
        for (const saute of etat.auSol ? [false, true] : [false]) {
          const p = copier(etat);
          let sur = true;
          for (let i = 0; i < PAS_PAR_CHOIX && sur && !p.finie; i++) {
            avancer(p, parcours, niveau, saute && i === 0);
            sur = !p.dansBoue && p.coeurs === etat.coeurs;
          }
          if (!sur || p.temps - depart.temps > 90) continue;
          if (p.finie) {
            if (!arrivee || calculerPoints(p) > calculerPoints(arrivee)) arrivee = p;
            continue;
          }
          const cle = [Math.round(p.x / 4), Math.round(p.y / 6), Math.round(p.vy / 80), p.reveil, p.dissipes].join();
          const rival = suivants.get(cle);
          if (!rival || calculerPoints(p) > calculerPoints(rival)) suivants.set(cle, p);
        }
      }
      if (arrivee) return arrivee;
      etats = [...suivants.values()];
    }
    return null;
  }

  /** Peut-on rejoindre `but` depuis cet état ? Essaie de sauter le plus tard possible, puis de plus en plus tôt. */
  function peutRejoindre(depart: Partie, niveau: Niveau, but: number) {
    const vus = new Set<string>();
    const pile = [depart];
    for (let etat = pile.pop(); etat; etat = pile.pop()) {
      for (const saute of etat.auSol ? [true, false] : [false]) {
        const p = copier(etat);
        for (let i = 0; i < PAS_PAR_CHOIX / 2 && !p.finie; i++) avancer(p, parcours, niveau, saute && i === 0);
        if (p.dansBoue || p.coeurs < etat.coeurs || p.temps - depart.temps > 20) continue;
        if (p.finie || (p.x > but && p.auSol)) return true;
        const cle = [Math.round(p.x), Math.round(p.y), Math.round(p.temps * 20), p.reveil].join();
        if (vus.has(cle)) continue;
        vus.add(cle);
        pile.push(p);
      }
    }
    return false;
  }

  for (const niveau of [0, 1, 2] as const) {
    test(`l'étape peut être finie sans perdre un cœur, avec presque tout (niveau ${niveau})`, () => {
      const partie = meilleurePartie(commencer(parcours, niveau), niveau);
      assert.ok(partie, "l'arrivée est hors d'atteinte");
      assert.ok(partie.rouleaux.every(Boolean), `rouleaux : ${partie.rouleaux}`);
      assert.ok(partie.temps > 40 && partie.temps < 75, `${Math.round(partie.temps)} s`);
      const part = calculerPoints(partie) / scoreMaximum(parcours, niveau);
      assert.ok(part > 0.93, `seulement ${Math.round(part * 100)} % des points`);
    });

    test(`après une chute, on est toujours à un endroit d'où l'on peut repartir (niveau ${niveau})`, () => {
      const bords = [...parcours.sols, ...parcours.appuis.filter((a) => a.genre === "pierre")].map((a) => ({ x: a.x + a.largeur - 11, y: a.y }));
      for (const abri of bords.filter(({ x }) => x < parcours.arrivee)) {
        // Les appuis qui flottent, les doutes, les rochers et les lions peuvent être n'importe où dans leur trajet.
        for (let temps = 0; temps < 12; temps += 0.7) {
          const p = Object.assign(commencer(parcours, niveau), { ...abri, abri, pose: abri.y, attend: true, temps, libre: parcours.libre ?? (parcours.croix !== undefined && abri.x > parcours.croix.x), dormi: parcours.tonnelle !== undefined && abri.x > parcours.tonnelle.x });
          avancer(p, parcours, niveau, false);
          avancer(p, parcours, niveau, true);
          assert.ok(peutRejoindre(p, niveau, abri.x + 260), `bloqué en ${abri.x}, à ${temps.toFixed(1)} s`);
        }
      }
    });
  }

  chaqueLangue((langue) => {
    const versets = lireContenu<{ id: string; texte: string; reference: string }[]>(langue, "pelerin");
    test("un verset pour chaque rouleau, plus ceux de l'étape", () => {
      for (const id of [...parcours.rouleaux.map((r) => r.id), ...parcours.versets]) assert.ok(versets.some((v) => v.id === id), id);
      for (const { texte, reference } of versets) {
        assert.ok(texte.length > 5);
        assert.match(reference, VERSET);
      }
    });
  });
}

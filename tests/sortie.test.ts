import assert from "node:assert/strict";
import test from "node:test";
import { JEUX, NOUVEL_AN } from "../lib/jeux.ts";
import { estSorti } from "../lib/sortie.ts";

test("le voyage du pèlerin s'ouvre le 1er janvier 2027 à minuit au Cameroun, les autres jeux restent ouverts", () => {
  const heure = new Intl.DateTimeFormat("fr", { timeZone: "Africa/Douala", dateStyle: "short", timeStyle: "medium" });
  assert.equal(heure.format(NOUVEL_AN), "01/01/2027 00:00:00");
  for (const jeu of JEUX) {
    assert.equal(estSorti(jeu, NOUVEL_AN - 1), jeu.id !== "pelerin", jeu.id);
    assert.ok(estSorti(jeu, NOUVEL_AN), jeu.id);
  }
});

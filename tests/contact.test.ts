import assert from "node:assert/strict";
import test from "node:test";
import { composerMessage, lienEmail, lienWhatsapp } from "../lib/contact.ts";
import { TEXTES } from "../textes/index.ts";

const { envoi } = TEXTES.fr.contact;

test("le message garde les caractères spéciaux dans les deux liens", () => {
  const contenu = composerMessage({
    sujet: "jeu", prenom: "Ruth", titre: "Pain & vin", genre: "Quiz", message: "100 % biblique ?\nOui #1",
  }, envoi);
  const whatsapp = new URL(lienWhatsapp(contenu));
  assert.equal(whatsapp.pathname, "/237678548542");
  assert.equal(whatsapp.searchParams.get("text"), `${contenu.objet}\n\n${contenu.texte}`);
  const email = new URL(lienEmail(contenu));
  assert.equal(email.pathname, "contact@tilstack.me");
  assert.equal(email.searchParams.get("body"), contenu.texte.replace(/\n/g, "\r\n"));
});

test("un simple message n'indique pas de jeu", () => {
  const { texte } = composerMessage({ sujet: "message", prenom: "", titre: "x", genre: "Quiz", message: " Merci " }, envoi);
  assert.equal(texte, "Merci");
});

# Bibludo

Jeux bibliques gratuits, en français, pour les jeunes et les familles.
Next.js (App Router), TypeScript, sans base de données ni compte joueur.

## Démarrer

Node.js 22.18 ou plus récent.

```bash
npm install
npm run dev      # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm test` | Règles des jeux, contenu et liens de contact |
| `npm run types` | Vérification TypeScript |
| `npm run lint` | ESLint |
| `npm run build` | Version de production, entièrement statique |

## Où modifier quoi

- **Questions du quiz :** `content/quiz.json`. `niveau` vaut 1 (facile), 2 (moyen) ou 3 (difficile). Les tests vérifient qu'il y a quatre réponses distinctes et une référence.
- **Grilles de mots mêlés :** `content/mots-meles.json`. Dix mots par thème, du plus facile au plus difficile à deviner, de 4 à 9 lettres. Aucun mot ne doit en contenir un autre.
- **Personnages de « Qui suis-je ? » :** `content/personnages.json`. Cinq indices, du plus vague au plus clair, et sept autres noms.
- **Affirmations de « Vrai ou faux » :** `content/vrai-faux.json`. `vrai` vaut `true` ou `false`, avec une explication et une référence. Garder autant de vraies que de fausses à chaque niveau.
- **Livres de la Bible :** `content/livres.json`, par section et dans l'ordre de la Bible.
- **Événements de la frise :** `content/frise.json`, du plus ancien au plus récent : c'est la place dans le fichier qui fait la bonne réponse. `icone` est un des dessins de `components/decors/IconeFrise.tsx`.
- **Paroles de « Qui a dit ça ? » :** `content/paroles.json`. Une parole, un contexte, la bonne personne et trois autres. Chaque nom doit avoir son portrait dans `lib/portraits.ts`.
- **Versets à trous :** `content/versets.json`. Les mots à trouver sont entre crochets dans `texte`, `\n` va à la ligne, et `intrus` liste les mots en trop.
- **Mots croisés :** `content/mots-croises.json`. De 4 à 9 lettres, avec un indice et une référence. Les grilles se composent toutes seules, et deux mots dont l'un figure dans l'indice de l'autre ne sortent jamais ensemble.
- **Versets du labyrinthe :** `content/eaux.json`, un par cruche ramassée.
- **Voyages de Paul :** `content/voyages.json`. Huit étapes par voyage, chacune avec un indice facile et un difficile. `position` et `par` sont des longitudes et latitudes ; `par` fait passer la route par la mer. Les côtes sont dans `lib/carte.ts`.
- **Texte biblique :** les paroles et les versets cités (dont ceux du labyrinthe) sont recopiés de la Louis Segond 1910 (domaine public). Toute correction doit suivre ce texte.
- **Animaux du Memory :** noms dans `lib/memory.ts`, dessins dans `components/decors/Animal.tsx`.
- **Contacts, comptes de don, vœux :** `lib/site.ts`.
- **Catalogue :** `lib/jeux.ts`. Un jeu sort quand on lui donne un `lien`. Son décor est dans `public/decors/<id>.svg`. L'accueil a sa propre liste courte dans `components/Accueil.tsx`.
- **Dosage de la difficulté et points :** `lib/quiz.ts`, `lib/mots-meles.ts`, `lib/qui-suis-je.ts`, `lib/vrai-faux.ts`, `lib/memory.ts`, `lib/livres.ts`, `lib/frise.ts`, `lib/versets.ts`, `lib/mots-croises.ts`, `lib/labyrinthe.ts` et `lib/voyages.ts`. « Qui a dit ça ? » suit le dosage et les points du quiz.
- **Couleurs et mise en page :** `app/globals.css`.

## Logo de l'église

`SITE.communaute.logo` vaut `null` : le logo de la Full Gospel Mission Cameroun ne s'affiche pas. Une fois l'accord écrit obtenu, ajouter le fichier officiel dans `public/` et indiquer son chemin.

## Données des joueurs

Réglages, records, questions, grilles, personnages, affirmations, événements, paroles, versets, mots croisés et voyages déjà vus restent dans le `localStorage` du navigateur. Le site n'envoie rien : la page Contact ouvre WhatsApp ou la messagerie du visiteur.

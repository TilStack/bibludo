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
| `npm test` | Règles du quiz, contenu et liens de contact |
| `npm run types` | Vérification TypeScript |
| `npm run lint` | ESLint |
| `npm run build` | Version de production, entièrement statique |

## Où modifier quoi

- **Questions du quiz :** `content/quiz.json`. `niveau` vaut 1 (facile), 2 (moyen) ou 3 (difficile). Les tests vérifient qu'il y a quatre réponses distinctes et une référence.
- **Contacts, comptes de don, vœux :** `lib/site.ts`.
- **Catalogue :** `lib/jeux.ts`. Un jeu sort quand on lui donne un `lien`. L'accueil a sa propre liste courte dans `components/Accueil.tsx`.
- **Dosage de la difficulté et points :** `lib/quiz.ts`.
- **Couleurs et mise en page :** `app/globals.css`.

## Logo de l'église

`SITE.communaute.logo` vaut `null` : le logo de la Full Gospel Mission Cameroun ne s'affiche pas. Une fois l'accord écrit obtenu, ajouter le fichier officiel dans `public/` et indiquer son chemin.

## Données des joueurs

Réglages, records et questions déjà vues restent dans le `localStorage` du navigateur. Le site n'envoie rien : la page Contact ouvre WhatsApp ou la messagerie du visiteur.

# Bibludo

Jeux bibliques gratuits, en six langues, pour les jeunes et les familles.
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
| `npm run appli` | Copie du site dans l'application Android |

## Application mobile

Le dossier `android/` contient l'application, faite avec Capacitor : elle embarque tout le site et fonctionne sans Internet. `npm run appli` la remet à jour après un changement du site (Node.js 24). À chaque envoi sur `main`, GitHub fabrique l'APK d'essai et l'essaie sur un téléphone virtuel (`.github/workflows/android.yml`).

- **Numéro de version :** `versionCode` et `versionName`, dans `android/app/build.gradle`. `versionCode` doit augmenter à chaque envoi au Play Store.
- **Clé de signature :** ne jamais la mettre dans le dépôt, qui est public. Elle se crée une fois avec `keytool -genkeypair -v -keystore bibludo-envoi.jks -alias bibludo -keyalg RSA -keysize 4096 -validity 10000`, hors du dépôt.
- **Signature automatique :** ajouter aux secrets GitHub du dépôt `CLE_ENVOI` (le fichier `.jks` en base64) et `CLE_ENVOI_MOT_DE_PASSE`. Chaque exécution sur `main` donne alors `bibludo-signe.aab`, à envoyer à la Play Console. Sans ces secrets, l'AAB n'est pas signé.
- **Confidentialité :** `/confidentialite`, dont le texte est dans `content/<langue>/confidentialite.json` et la date dans `lib/site.ts`. À mettre à jour dès que l'application enregistre ou envoie une donnée de plus.

## Écran de chargement

`components/Lancement.tsx` et `app/lancement.css`. Il s'affiche une fois par visite, à l'accueil seulement : un lien direct vers un jeu ouvre le jeu tout de suite. Sa musique est écrite en notes dans `lib/son.ts` (`MONTEE` et `OUVERTURE`) et suit le réglage du son. Les navigateurs refusent souvent le son avant un premier geste : l'écran s'ouvre alors en silence, sans faire attendre le joueur. Toucher l'écran lance la fanfare et ouvre l'accueil. L'écran dure un peu plus d'une seconde sur le site, deux dans l'application.

## Google

- **Adresse :** `SITE.url`, dans `lib/site.ts`. `bibludo.vercel.app` y renvoie (`next.config.ts`).
- **Plan du site :** `/sitemap.xml` (`app/sitemap.xml/route.site.ts`), à déclarer dans Google Search Console. Un nouveau jeu y entre tout seul grâce à son `lien`.
- **Titres et descriptions :** `pages`, `titreJeu` et `jeux`, dans `textes/<langue>.ts`.
- **Image des liens partagés :** `public/partage.png`.

## Installation depuis le navigateur

Sur iPhone, « Partager » puis « Sur l'écran d'accueil » installe le site : il a son icône, s'ouvre en plein écran et marche sans connexion. Les étapes sont dans les Réglages.

- **Nom, icônes et première page :** `app/[langue]/manifest.webmanifest/route.site.ts`, `public/icones/` et `app/apple-icon.png`.
- **Hors connexion :** `lib/hors-connexion.js`, servi à l'adresse `/sw.js`. Il ne s'active que si le site est ouvert depuis l'écran d'accueil, et garde alors toutes les pages (environ 2,5 Mo). Un nouveau jeu ou un nouveau fichier de `public/` est pris en compte tout seul.
- **Nouvelle version :** avec du réseau, les pages viennent toujours du site. La copie du téléphone se met à jour derrière.
- L'app installée ne partage pas les records de Safari : iOS sépare les deux.

L'application Android n'utilise rien de tout cela.

## Langues

Le site existe en français, anglais, allemand, espagnol, italien, chinois simplifié, russe, arabe et hébreu. Le français garde ses adresses (`/jeux/quiz`), les autres langues ont un préfixe (`/en/jeux/quiz`). Le choix se fait dans les Réglages et le navigateur le retient.

- **Langues du site :** `lib/langues.ts`.
- **Textes de l'interface :** `textes/<langue>.ts`. `textes/fr.ts` sert de modèle : TypeScript signale tout texte oublié dans une autre langue. Le joueur ne télécharge que sa langue (`components/Langue.tsx`) : ne pas importer `TEXTES` dans un composant.
- **Contenu des jeux :** `content/<langue>/`. Mêmes fichiers, mêmes `id` et même ordre dans chaque langue, ce que `npm test` vérifie. Seuls les versets à trous peuvent choisir d'autres versets.

Bibles citées, toutes du domaine public : Louis Segond 1910 (`fr`), King James (`en`), Luther 1912 (`de`), Reina-Valera 1909 (`es`), Riveduta 1927 (`it`), Chinese Union Version en caractères simplifiés, 和合本 (`zh`), Bible synodale 1876 (`ru`), Smith et Van Dyck 1865 (`ar`), texte massorétique et Nouveau Testament de Delitzsch (`he`). Les Psaumes russes suivent la numérotation de la Bible synodale.

Le chinois n'a ni alphabet ni espaces : ses mots de grille ont de 2 à 9 caractères, le clavier des mots croisés se compose avec les caractères de la grille (`clavier` est vide dans `textes/zh.ts`), et les versets se découpent autour des trous.

L'arabe et l'hébreu se lisent de droite à gauche :

- `deDroiteAGauche`, dans `lib/langues.ts`, inverse la page, les grilles de lettres et les flèches du clavier.
- En CSS, un côté s'écrit `inline-start` ou `inline-end`, jamais `left` ou `right`, sauf dans les décors de jeu où l'on marche ou vise vraiment à gauche ou à droite.
- Les grands décors sont retournés. Un dessin qui contient des lettres ou un signe demande sa version (`DECORS_RETOURNES`, dans `lib/jeux.ts`).
- Les mots de grille ont de 3 à 9 lettres, sans voyelles. `enLettres`, dans `lib/texte.ts`, remplace les lettres finales de l'hébreu et les formes de l'alif.
- Un nombre avec un signe, comme « +10 », passe par `signe` dans `textes/ar.ts` et `textes/he.ts`.

Pour ajouter une langue :

1. l'ajouter à `LANGUES`, dans `lib/langues.ts` ;
2. traduire `textes/fr.ts` et le dossier `content/fr/`, avec une Bible du domaine public dans cette langue ;
3. compléter les fichiers que TypeScript signale, comme les lettres des mots mêlés (`lib/mots-meles.ts`) et les noms des portraits (`lib/portraits.ts`) ;
4. dessiner `public/decors/mots-meles.<langue>.svg` et `mots-croises.<langue>.svg`, qui contiennent des mots ;
5. lancer `npm test`.

## Où modifier quoi

Les fichiers `.json` ci-dessous sont dans `content/<langue>/` : une correction en français se fait dans `content/fr/`.

- **Questions du quiz :** `quiz.json`. `niveau` vaut 1 (facile), 2 (moyen) ou 3 (difficile). Les tests vérifient qu'il y a quatre réponses distinctes et une référence.
- **Grilles de mots mêlés :** `mots-meles.json`. Dix mots par thème, du plus facile au plus difficile à deviner, de 4 à 9 lettres (moins en chinois, en arabe et en hébreu). Aucun mot ne doit en contenir un autre.
- **Personnages de « Qui suis-je ? » :** `personnages.json`. Cinq indices, du plus vague au plus clair, et sept autres noms.
- **Affirmations de « Vrai ou faux » :** `vrai-faux.json`. `vrai` vaut `true` ou `false`, avec une explication et une référence. Garder autant de vraies que de fausses à chaque niveau.
- **Livres de la Bible :** `livres.json`, par section et dans l'ordre de la Bible.
- **Événements de la frise :** `frise.json`, du plus ancien au plus récent : c'est la place dans le fichier qui fait la bonne réponse. `icone` est un des dessins de `components/decors/IconeFrise.tsx`.
- **Paroles de « Qui a dit ça ? » :** `paroles.json`. Une parole, un contexte, la bonne personne et trois autres. Chaque nom doit avoir son portrait dans `lib/portraits.ts`.
- **Versets à trous :** `versets.json`. Les mots à trouver sont entre crochets dans `texte`, `\n` va à la ligne, et `intrus` liste les mots en trop.
- **Mots croisés :** `mots-croises.json`. De 4 à 9 lettres, avec un indice et une référence. Les grilles se composent toutes seules, et deux mots dont l'un figure dans l'indice de l'autre ne sortent jamais ensemble.
- **« Pierres vivantes » :** `pierres.json` contient les mots trésors courts, avec un indice et une référence. Les mots de `mots-croises.json` et `mots-meles.json` sont aussi des trésors. Les lettres du sac, leurs points et la force de l'agneau sont dans `lib/pierres.ts`. Les mots admis sont dans `public/mots/<langue>.txt`, fabriqués par `outils/dictionnaires.ts` : pour ajouter ou refuser un mot, modifier ce script et le relancer (sources et licences dans `public/mots/SOURCES.md`). La partie en cours reste dans le `localStorage`, pour la reprendre plus tard.
- **Versets du labyrinthe :** `eaux.json`, un par cruche ramassée.
- **Voyages de Paul :** `voyages.json`. Huit étapes par voyage, chacune avec un indice facile et un difficile. `position` et `par` sont des longitudes et latitudes ; `par` fait passer la route par la mer. Les côtes sont dans `lib/carte.ts`.
- **Le mot du jour :** pas de fichier à lui. Il reprend les mots de `mots-croises.json` et `mots-meles.json` qui ont de 4 à 7 lettres (3 à 5 caractères en chinois). Ajouter ou retirer un mot change le calendrier.
- **Cartes de « Fais-moi deviner » :** `deviner.json`. Un mot et cinq mots interdits, du plus utile au moins utile : les niveaux facile et moyen n'en montrent que trois ou quatre. `niveau` vaut 1 (connu de tous) ou 2.
- **Filets de la pêche miraculeuse :** `peche.json`. Une consigne, une référence, les bons mots, les intrus, et le verset où lire chaque bon mot (affiché quand il a été manqué).
- **Ballons :** `ballons.json`. `titre` dit quoi éclater, `garde` quoi laisser monter. Six mots de chaque côté (`cibles` et `autres`), un verset, et un `niveau` de 1 (facile) à 3 (difficile) : chaque niveau a ses propres thèmes. La vitesse, le vent et les nuages se règlent dans `lib/ballons.ts`.
- **Le voyage du pèlerin :** règles, vitesses et parcours dans `lib/pelerin.ts`, dessins sur canevas dans `components/decors/pelerin.ts`, dialogues dans `textes/`, versets des rouleaux dans `pelerin.json`. Une étape construite a un parcours dans `PARCOURS` ; elle sort pour tous quand on l'ajoute à `SORTIES`, et s'essaie avant avec `/jeux/pelerin#colline`. `npm test` joue chaque parcours pour vérifier qu'on peut le finir et tout ramasser.
- **« Vers la couronne » :** les trois routes, les vitesses, le temps avant la fermeture de la porte et les points sont dans `lib/couronne.ts` ; `couronne.json` contient les versets du bilan. Les dessins en 3D (three.js) sont dans `lib/couronne-decor.ts`, la caméra et les animations dans `lib/couronne-rendu.ts`. Tout ce qui bouge est dans un `Coureur` : un deuxième joueur serait un deuxième coureur sur la même course. `npm test` fait rouler un pilote sur les trois routes : le relancer après tout changement.
- **« David, le petit berger » :** les trois cartes sont dessinées en lettres dans `lib/berger.ts`, avec les bêtes de chaque niveau, leurs vitesses et les points ; `berger.json` contient un verset par zone, puis celui du bilan. Les dessins en 3D (three.js) sont dans `lib/berger-decor.ts`, la caméra et les animations dans `lib/berger-rendu.ts`. `npm test` joue chaque zone à chaque niveau : le relancer après avoir touché à une carte ou à une vitesse.
- **« Bâtis la muraille » :** les règles de la carrière (échanges permis, sortes de tuiles) sont dans `lib/carriere.ts`, celles de la grue (pierres par porte, adresse, vent, histoire) dans `lib/muraille.ts` ; `muraille.json` contient les versets de l'histoire, puis celui du bilan. Les dessins en 3D sont dans `lib/muraille-lieux.ts` et `lib/muraille-personnages.ts`, la caméra et les animations dans `lib/muraille-rendu.ts`. `npm test` joue toute la partie à chaque niveau.
- **« La harpe de David » :** les douze soirs, les quatre épreuves (accorder, rejouer la mélodie, suivre les lumières, suivre le souffle), une par soir, leurs formes suivantes (`regles`), les niveaux et les étoiles sont réglés dans `lib/harpe.ts` ; les mélodies y sont composées, sans fichier audio. `harpe.json` contient un verset par soir. Le palais en 3D est dans `lib/harpe-rendu.ts`, la harpe à toucher dans `lib/harpe-corde.ts`.
- **Airs de Jéricho :** `AIRS` dans `lib/jericho.ts`, une note par trompette. Seulement des airs du domaine public. Leur titre est dans `textes/`.
- **Scènes de « Vise juste ! » :** mesures et difficulté dans `lib/visee.ts`, dessins dans `components/decors/Visee.tsx`, textes et versets dans `textes/`.
- **Pièces de l'arche :** formes et couleurs dans `lib/arche.ts`. Chaque partie est vérifiée : les animaux tirés remplissent toujours l'arche.
- **« La maison sainte » :** `maison.json` donne à chaque objet ce qu'on voit (`objet`), ce qu'il représente (`nom`) et un verset. La liste des objets à retirer ou à garder, les cachettes, les niveaux et les points sont dans `lib/maison.ts`. Les dessins en 3D (three.js) sont des assemblages de formes simples : la maison et ses meubles dans `lib/maison-decor.ts`, les objets dans `lib/maison-objets.ts`. Les gestes, la lumière et les animations sont dans `lib/maison-rendu.ts`. `npm test` vérifie que chaque cachette se voit et se touche en tournant la maison : le relancer après avoir déplacé un meuble.
- **Texte biblique :** les paroles et les versets cités (dont ceux du labyrinthe) sont recopiés de la Bible de chaque langue, indiquée dans la partie « Langues ». Toute correction doit suivre ce texte.
- **Animaux du Memory :** liste dans `lib/memory.ts`, noms dans `textes/<langue>.ts`, dessins dans `components/decors/Animal.tsx`.
- **Contacts et comptes de don :** `lib/site.ts`. Les vœux sont dans `textes/<langue>.ts`.
- **Catalogue :** `lib/jeux.ts`. Un jeu sort quand on lui donne un `lien`. Avec une date dans `sortie`, il s'affiche « Disponible le… » (`catalogue.disponible`, dans `textes/`) et s'ouvre tout seul à cette date. Son décor est dans `public/decors/<id>.svg`. L'accueil a sa propre liste courte dans `components/Accueil.tsx`. Dans les deux, `nouveau` affiche l'étiquette « Nouveau » ; à l'accueil, le premier jeu de la liste s'ouvre en grand. La phrase de l'agneau qui l'annonce est `agneau.annonce` avant la sortie, puis `agneau.nouveaute`, dans `textes/`.
- **Dosage de la difficulté et points :** `lib/quiz.ts`, `lib/mots-meles.ts`, `lib/qui-suis-je.ts`, `lib/vrai-faux.ts`, `lib/memory.ts`, `lib/livres.ts`, `lib/frise.ts`, `lib/versets.ts`, `lib/mots-croises.ts`, `lib/labyrinthe.ts`, `lib/voyages.ts`, `lib/harpe.ts`, `lib/mot-du-jour.ts`, `lib/deviner.ts`, `lib/visee.ts`, `lib/peche.ts`, `lib/ballons.ts`, `lib/jericho.ts`, `lib/arche.ts` et `lib/pelerin.ts`. « Qui a dit ça ? » suit le dosage et les points du quiz.
- **Mascotte :** `components/Mascotte.tsx`, images sur fond transparent dans `public/mascotte/`. Une nouvelle pose s'ajoute à `POSES` avec ses dimensions. Ses phrases sont dans `agneau`, dans `textes/<langue>.ts` ; leur rythme est dans `components/Phrases.tsx`.
- **Couleurs et mise en page :** `app/globals.css`. Les tailles propres aux très petits téléphones, aux téléphones couchés et aux très grands écrans sont dans `app/ecrans.css` : y vérifier tout nouveau jeu, en 320 × 568, 844 × 390 et 2560 × 1440.

## Logo de l'église

`SITE.communaute.logo` vaut `null` : le logo de la Full Gospel Mission Cameroun ne s'affiche pas. Une fois l'accord écrit obtenu, ajouter le fichier officiel dans `public/` et indiquer son chemin.

## Données des joueurs

Réglages, records, questions, grilles, personnages, affirmations, événements, paroles, versets, mots croisés, voyages, cartes, filets, ballons et airs déjà vus, ainsi que le mot du jour commencé et les jours réussis de suite, restent dans le `localStorage` du navigateur. Le site n'envoie rien : la page Contact et le partage du mot du jour ouvrent WhatsApp ou la messagerie du visiteur.

Tout passe par `lib/stockage.ts`, avec des clés en `bibludo.` : ne pas utiliser `localStorage` ailleurs. Dans l'application mobile, chaque écriture est aussi copiée dans la mémoire native du téléphone, puis relue à l'ouverture.

Pour les futurs comptes, `toutLire`, `toutRemplacer` et `fusionner` (`lib/fusion.ts`) sont prêts mais pas encore utilisés : à la connexion, on réunit les données de l'appareil et celles du compte (meilleurs records, série la plus avancée) ; à la déconnexion, on vide l'appareil. Une nouvelle sorte de clé doit avoir sa règle dans `fusionner`.

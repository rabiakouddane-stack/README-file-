# 3afak — prototype « Trouve. Vérifie. Agis. »

Prototype web (PWA, Next.js + TypeScript) de la plateforme 3afak, avec les briques d'IA
décrites dans [`../docs/strategie-ia-3afak.md`](../docs/strategie-ia-3afak.md).
Les professionnels affichés sont **fictifs** (quartier pilote Mimosas, Kénitra).

## Ce qu'il contient

| Écran | Ce qu'on y voit |
|---|---|
| Accueil `/` | Recherche Darija / arabe / français, catégories, pros classés par Trust Score |
| Lokaly AI (accueil) | Agent Claude qui utilise les outils 3afak (recherche, fiche pro, démarches) ; dictée vocale |
| Fiche pro `/pro/...` | Trust Score détaillé (formule publique), conseil IA au pro, avis OTP, WhatsApp |
| Démarche `/admin/...` | Étapes en Darija, documents, coût, lien officiel |
| Labo IA `/ia` | Test de l'anti-fake (règles + Claude) et coach IA des pros |

## Lancer en local

Il faut [Node.js](https://nodejs.org) 20 ou plus.

```bash
cd 3afak-app
npm install
npm run dev          # puis ouvrir http://localhost:3000
```

Sans configuration, tout fonctionne en **mode règles** (sans IA). Pour activer Claude :

```bash
ant auth login       # connexion à la Console Claude
# ou bien : copier .env.example en .env.local et y mettre ANTHROPIC_API_KEY=...
```

Ne jamais committer `.env.local`.

## Version HTML autonome

`npm run build:html` produit `../3afak.html` : toute l'application dans un seul fichier,
qui s'ouvre d'un double-clic, sans serveur. Elle réutilise la même logique (`lib/`) ; Lokaly AI
et l'anti-fake y fonctionnent en mode règles, car une clé API ne doit jamais être mise dans une page publique.
Elle peut aussi être publiée telle quelle sur GitHub Pages.

## Vérifier

```bash
npm test             # tests du Trust Score, de la recherche Darija, de l'anti-fake
npm run typecheck
npm run build
```

## Organisation du code

| Fichier | Rôle |
|---|---|
| `lib/trust.ts` | Formule du Trust Score (30/25/25/10/10) et coach IA |
| `lib/search.ts` | Compréhension des requêtes Darija (arabizi 3/7/9), filtres, tri |
| `lib/lokaly.ts` | Agent Lokaly AI : prompt, 4 outils, boucle d'appel à Claude, repli par règles |
| `lib/fraud.ts` / `lib/reviewAi.ts` | Détection de faux avis : règles + analyse Claude en JSON structuré |
| `lib/data.ts` | Données de démonstration (pros fictifs, fiches admin à vérifier) |
| `app/api/*` | Routes serveur (la clé API ne quitte jamais le serveur) |

## Mise en ligne

Le site a besoin d'un serveur (les routes `/api` appellent Claude) : GitHub Pages ne suffit pas.
Le plan prévoit Vercel : importer le dépôt, choisir le dossier `3afak-app`, ajouter la variable
`ANTHROPIC_API_KEY` dans les réglages du projet.

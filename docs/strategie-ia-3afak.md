# 3afak — Stratégie IA (édition décembre 2026)

> Complément au *Business Plan complet* (septembre 2026). Ce document reprend les 5 piliers
> de 3afak et indique, pour chacun, quelles tendances actuelles de l'IA appliquer, à quelle
> phase et pour quel coût. Tout ce qui est marqué **✅ prototype** existe déjà dans `3afak-app/`.

## 1. Le principe directeur

L'IA ne remplace pas ce qui fait la défense de 3afak (la vérification terrain, l'Inspecteur
Mystère, la Darija). Elle **rend ces actifs utilisables à grande échelle** :

| Pilier du plan | Sans IA | Avec l'IA de 2026 |
|---|---|---|
| 1. Trust Score | Une note calculée | Une note **expliquée** et un **coach** qui dit au pro comment progresser |
| 2. OTP à 4 couches | Relecture manuelle de 5 à 10 % des avis | Tri automatique : seuls les cas limites vont à l'humain |
| 3. Inspecteur Mystère | Rapport papier sous 48h | Grille de 20 critères remplie par la voix et les photos, rapport en quelques minutes |
| 4. Admin marocaine | 35 fiches statiques | Fiches **citées par un assistant** qui répond à la question précise de l'utilisateur |
| 5. Lokaly AI | Chatbot question-réponse | **Agent** qui cherche, compare et prépare le contact WhatsApp |

**Règle non négociable, gravée dans le code :** l'IA n'a aucun moyen de modifier un Trust Score
ni le classement organique. Elle explique, trie et rédige. Elle ne note pas.

## 2. Les 8 tendances retenues

### 2.1 Les agents IA avec outils — ✅ prototype (Lokaly AI)
Un assistant ne se contente plus de répondre : il **appelle des outils** (recherche, fiche pro,
fiche admin) et ne répond qu'à partir de leurs résultats. C'est la meilleure protection contre
les hallucinations : Lokaly ne peut pas inventer un plombier qui n'existe pas dans la base.

- Fichier : `3afak-app/lib/lokaly.ts` (4 outils, modèle Claude Opus 5.5, effort `low` pour la rapidité).
- Repli automatique par règles quand aucune clé API n'est configurée.
- Phase 2 : ajouter un outil `prepare_whatsapp_message` (message pré-rédigé au pro) et
  `check_availability` (créneaux), puis en Phase 3 `book_slot` avec confirmation explicite de l'utilisateur.

### 2.2 La Darija d'abord, à l'écrit et à la voix — ✅ prototype (texte + dictée)
Les grands modèles comprennent désormais la Darija en lettres latines (« 3endi fuite d lma daba »)
comme en arabe. La voix est la suite logique pour une population mobile-first, y compris les
personnes peu à l'aise avec l'écrit.

- Prototype : dictée vocale du navigateur (Darija / français) dans le chat.
- Phase 2 : **notes vocales WhatsApp** → transcription → Lokaly. C'est le canal naturel au Maroc.
- À mesurer : taux de requêtes en Darija comprises du premier coup (objectif ≥ 85 %).

### 2.3 Anti-fake : règles + IA + humain — ✅ prototype (Labo IA)
La couche 3 de l'OTP combine des règles rapides (pas d'OTP, numéro de téléphone, rafale d'avis)
et une analyse IA qui comprend le contexte : un avis court mais concret passe ; un avis plein de
superlatifs sans détail vécu part en relecture.

- Fichiers : `lib/fraud.ts` (règles) et `lib/reviewAi.ts` (Claude, sortie JSON structurée).
- L'IA extrait aussi les **critères sectoriels** (« stérilisation », « respect du devis », « fraîcheur »),
  ce qui alimente les avis structurés prévus dans le plan.
- Le verdict garde toujours le risque le plus élevé des deux analyses ; un humain tranche les cas limites.

### 2.4 Vérification de documents par la vision (Phase 1-2)
Les modèles lisent désormais une photo de document : Registre de commerce, autorisation ONSSA,
attestation d'assurance RC Pro, inscription à l'Ordre.

- Le pro photographie son document → l'IA extrait le nom, le numéro, la date d'expiration →
  un agent 3afak valide en un clic au lieu de tout saisir.
- Gain attendu : moins de temps de traitement par fiche, et un rappel automatique avant expiration.
- Garde-fou : l'IA **propose**, l'humain **valide** le Niveau 1. Les images sont supprimées après
  extraction (minimisation, loi 09-08).

### 2.5 L'Inspecteur Mystère augmenté (Phase 2)
L'inspecteur dicte ses observations en Darija et prend des photos ; l'IA remplit la grille de 20
critères, signale les incohérences (« photo de cuisine sans charlotte, critère coché conforme ») et
produit le rapport. Le jugement reste humain ; la paperasse disparaît. C'est ce qui rend tenable
l'objectif de 60 000 visites par an évoqué dans le modèle économique.

### 2.6 Être trouvé par les moteurs IA — GEO — ✅ prototype (données structurées)
Une part croissante des recherches passe par des assistants IA plutôt que par Google classique.
Pour être cité, il faut des pages **structurées et fiables**.

- Prototype : chaque fiche pro publie des données `schema.org/LocalBusiness`, chaque fiche admin
  un `schema.org/HowTo`, rendues côté serveur (Next.js).
- Phase 2 : un fichier `llms.txt` et une page « méthodologie du Trust Score » claire, pour que les
  assistants citent 3afak comme source sur « plombier fiable Kénitra » ou « renouveler CIN ».

### 2.7 Ouvrir 3afak aux autres assistants via MCP (Phase 3)
Le *Model Context Protocol* (MCP) est devenu le standard pour brancher un service sur les
assistants IA. Un **serveur MCP 3afak** en lecture seule (recherche de pros vérifiés, fiches
admin) permettrait à n'importe quel assistant de recommander des pros 3afak, avec le Trust Score
comme preuve. Cela rejoint l'offre « Données B2B / API » de la Phase 3, et peut devenir un
canal d'acquisition.

### 2.8 Le coach IA des professionnels — ✅ prototype (Labo IA)
Chaque pro reçoit chaque mois, sur WhatsApp, son Trust Score et **l'action qui lui fait gagner le
plus de points** (« ajoutez vos tarifs : +6 points »). C'est un argument de vente concret pour les
formules Vérifié et Pro, et cela améliore la qualité de toute la base.

- Fichier : `lib/trust.ts` → `bestImprovement()`.
- Phase 2 : l'IA rédige aussi des **brouillons de réponse aux avis** (le pro valide avant publication).

## 3. Confiance, conformité, gouvernance de l'IA

| Risque | Mesure |
|---|---|
| Hallucination (pro, prix ou démarche inventés) | L'agent ne répond qu'avec les résultats de ses outils ; fiches admin datées avec lien officiel |
| Données personnelles (loi 09-08, CNDP) | Pas de CIN ni de données de santé dans le chat ; historique limité à 10 échanges ; déclaration CNDP couvrant les traitements IA |
| Biais contre les petits pros / l'informel | Le Trust Score reste une formule publique ; l'IA n'intervient pas dans le calcul |
| Erreur de modération | Règles + IA + relecture humaine des cas limites ; droit de contestation pour le pro |
| Dépendance à un fournisseur | Toute brique a un mode « règles » qui fonctionne sans IA (déjà le cas dans le prototype) |
| Urgence médicale | Lokaly redirige vers le 15 / 141 avant toute recherche |

À mettre en place dès la Phase 1 : un **jeu de 200 requêtes test en Darija / français** (cas
réels des interviews terrain) rejoué à chaque changement de prompt ou de modèle, avec un taux de
bonnes réponses suivi dans les KPI.

## 4. Coûts — ordre de grandeur

Tarifs publics Claude (décembre 2026) : Opus 5.5 à 4 $ / 20 $ par million de jetons (entrée / sortie),
Haiku 5.5 à 0,10 $ / 0,50 $. Hypothèse : une conversation Lokaly ≈ 8 000 jetons en entrée et
600 en sortie (outils compris), une analyse d'avis ≈ 1 000 / 300.

| Usage | Modèle | Coût unitaire estimé | Volume Phase 2 (mois) | Coût mensuel estimé |
|---|---|---|---|---|
| Conversation Lokaly | Opus 5.5 | ~0,04 $ (~0,4 MAD) | 20 000 | ~900 $ |
| Conversation Lokaly | Haiku 5.5 | ~0,001 $ | 20 000 | ~25 $ |
| Analyse d'avis | Haiku 5.5 | < 0,001 $ | 10 000 | < 10 $ |

Recommandation : commencer sur Opus 5.5 pour mesurer la qualité en Darija, puis basculer les
conversations simples sur un modèle moins cher **seulement si** le jeu de test montre que la qualité
tient. La mise en cache du prompt (déjà activée dans le code) réduit encore la facture.
Ces chiffres sont des estimations à confirmer avec les volumes réels.

## 5. Feuille de route IA alignée sur le plan

| Phase | Briques IA |
|---|---|
| **Phase 0** (mois 0-2) | Prototype (fait) · jeu de test Darija construit à partir des 30 interviews · volet IA dans la déclaration CNDP |
| **Phase 1** (mois 3-6, Kénitra) | Recherche Darija · anti-fake règles + IA · données structurées · vision sur documents (validation humaine) |
| **Phase 2** (mois 7-12) | Lokaly AI en production + notes vocales WhatsApp · Inspecteur Mystère augmenté · coach pro mensuel |
| **Phase 3** (mois 12-24) | Réservation par l'agent (avec confirmation) · serveur MCP / API données B2B |
| **Phase 4** (mois 24-36) | Adaptation aux dialectes voisins (Tunisie, Algérie) et au français de la diaspora (Paris) |

## 6. Ce que l'IA change dans le pitch investisseurs

1. **Moat renforcé** : les données terrain vérifiées + la Darija + des agents qui s'appuient dessus
   sont difficiles à copier pour Google Maps ou Telecontact.
2. **Coûts opérationnels plus bas** : modération, vérification documentaire et rapports d'inspection
   demandent moins de temps humain par fiche.
3. **Nouveau canal** : être la source que les assistants IA citent (GEO, MCP) quand on leur demande un
   professionnel de confiance au Maroc.

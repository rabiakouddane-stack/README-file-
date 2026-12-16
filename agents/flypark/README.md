# FlyPark — l'équipe d'agents IA

Une équipe de 8 agents IA (un responsable et 7 spécialistes) pour gérer le parking.
**Règle d'or : les agents proposent, toi seul décides.** Aucun agent ne peut rembourser,
publier, envoyer, dépenser ou changer un prix : il ajoute une *décision* dans ta file,
que tu valides ou refuses.

```
                         Toi, le gérant
             (valide tout · reçoit les alertes directement)
                               │
                     Responsable de l'équipe
        (répartit le travail · vérifie le plan · fait la synthèse)
   ┌─────────┬─────────┬────────┼────────┬──────────┬──────────┐
Stratégie Marketing  Ventes  Contenu  Support  Contrôle   Compta
 & veille           & parten.         & litiges caméra    & caisse
```

| Agent | Ce qu'il fait | Ce qu'il ne fait jamais seul |
|---|---|---|
| **Responsable** | Choisit les agents, leur répartit le travail (en parallèle), vérifie le plan, fait la synthèse | — |
| **Stratégie & veille** | Relève les prix des concurrents et sur les plateformes (Allopark, Parkmundo, Free2Move…), propose un prix (ex. −1 €), étudie click & collect, stockage, gardiennage | Changer un prix |
| **Marketing** | Prépare les campagnes Google, Instagram, Facebook, TikTok et l'emailing ; cherche les dernières tendances pour fidéliser les clients et les adapte à FlyPark ; utilise tes sent-bon publicitaires offerts aux clients | Publier, dépenser, envoyer |
| **Ventes & partenaires** | Suit les demandes d'API, calcule le revenu net par plateforme, prépare les offres pros | Envoyer une offre |
| **Contenu** | Rédige affiches, posts, FAQ, pages du site (brouillons) | Publier |
| **Support & litiges** | Lit emails et WhatsApp, applique ta politique (frais bancaires d'encaissement et de remboursement déduits), propose « rembourser X € » ou « refuser, motif », prépare les dossiers Stripe | Rembourser, répondre |
| **Contrôle** | Importe les réservations dans FlyPark, compare plaques / réservations / paiements, t'alerte | — |
| **Compta & caisse** | Rapprochement voitures / paiements / reçus, écarts d'espèces par employé, export du mois | Accuser quelqu'un (il donne des faits) |

Les contrôles (caméra, caisse, export) sont calculés **sans IA**, par du code exact :
l'IA ne sert qu'à expliquer, rédiger et proposer.

## Installation

```bash
pip install -r ../requirements.txt
export ANTHROPIC_API_KEY="ta-clé"      # clé créée sur console.anthropic.com (payant à l'usage)
cd agents/flypark
```

## Utilisation

| Commande | Rôle |
|---|---|
| `python flypark.py` | Discuter avec le responsable (« Fais le point du jour », « Relève les prix 7 jours », « Traite les messages clients ») |
| `python flypark.py decisions` | Voir les décisions qui attendent ton accord |
| `python flypark.py valider D001` / `refuser D001 motif` | Trancher une décision |
| `python flypark.py controle` | Contrôle caméra + alertes, sans IA (à lancer automatiquement toutes les 5 min) |
| `python flypark.py appli` | Relire les vraies données de l'appli fly-park.fr (lecture seule) |
| `python flypark.py caisse 2026-11-16` | Rapprochement de la journée, sans IA |
| `python flypark.py export 2026-11` | Export du mois pour le comptable |
| `python flypark.py stripe` | Importer les paiements Stripe des 7 derniers jours + alerte si une contestation est ouverte |

Les brouillons arrivent dans `brouillons/`, les dossiers de litige dans `dossiers/`,
les alertes dans `alertes.log` et l'écran.

## À personnaliser

- `plan.md` : tes objectifs (prix plancher, budget…). Le responsable vérifie tout avec.
- `politique.md` : ta politique d'annulation et de remboursement.
- `config.json` : tes tarifs, l'écart de prix voulu, tes plateformes et leurs commissions.
- `donnees/` : **données d'exemple**, utilisées tant que l'appli n'a pas été lue.

## Appli fly-park.fr (lecture seule)

Les agents lisent les vraies données de ton appli :
- les réservations du site, des plateformes, des mails et du guichet ;
- les statuts de paiement : réglé, non réglé, acompte, annulé ;
- les dépenses de l'onglet Comptabilité.

Ils ne peuvent **rien modifier** dans l'appli et ne voient pas les comptes des agents.

1. Dans le `config.php` du serveur, la clé `FP_AGENTS_KEY` est déjà définie (mise à jour de sécurité).
2. Sur l'ordinateur qui fait tourner les agents : `export FLYPARK_APPLI_CLE="la valeur de FP_AGENTS_KEY"`.
   Ne l'écris dans aucun fichier du dépôt.
3. `python flypark.py appli` : le résumé s'affiche, par exemple « Appli lue : 312 réservations… ».
   Ensuite, `discuter`, `tache`, `controle`, `caisse` et `export` relisent l'appli automatiquement.

Les données lues sont rangées dans `donnees_appli/`. Ce dossier est exclu de GitHub : ce sont de vrais clients.
Ton appli n'enregistre pas de reçus. L'agent Compta liste donc les espèces encaissées et celles
encore à encaisser, sans calculer d'« écart » par employé.

## Stripe (lecture seule)

Le branchement est prêt : il lit les paiements du site, les vrais frais Stripe
(utilisés pour calculer les remboursements) et les contestations bancaires.
**Il ne peut ni rembourser ni rien modifier.**

1. Dans Stripe : **Développeurs → Clés API → Créer une clé restreinte**.
2. Nom : « Agents FlyPark ». Droits en **Lecture** uniquement sur : *PaymentIntents*,
   *Charges*, *Balance transactions*, *Disputes*. Tout le reste : *Aucun*.
3. La clé commence par `rk_`. Ne la colle jamais dans un fichier du dépôt ni dans une conversation :
   ```bash
   export STRIPE_API_KEY="rk_live_..."
   python flypark.py stripe
   ```
4. Côté site, quand le paiement est créé, ajouter dans ses *metadata* le numéro de
   réservation (`reservation_id`) et la plaque (`plaque`). Sans ça, les agents voient
   le paiement mais ne peuvent pas le relier à une voiture.

Une clé secrète complète (`sk_…`) est refusée exprès : elle permettrait de rembourser.

## Caméra (pas encore achetée)

Pour qu'elle se branche facilement, choisir une caméra **LAPI / ANPR** (lecture automatique
de plaques) qui sait **envoyer chaque plaque lue** à un logiciel : par API, *webhook* (HTTP)
ou export CSV/FTP. Vérifier aussi : lecture de nuit (infrarouge), plaques françaises et
étrangères, angle d'entrée, et les obligations CNIL (panneau, durée de conservation).
Envoie-moi la fiche technique avant d'acheter, je vérifie qu'elle se branche.

## Ce qui reste à brancher

Les réservations, paiements et dépenses viennent de l'appli. Le reste vient encore des fichiers de `donnees/`. Chaque branchement
se fait à un seul endroit, dans `donnees_flypark.py` :

| Source réelle | Fichier actuel | À brancher |
|---|---|---|
| Caméra de lecture de plaques | `passages_camera.csv` | caméra à acheter (voir plus haut) |
| Paiements | `paiements.csv` | Stripe : **prêt**, il manque la clé restreinte · caisse : saisie à prévoir |
| Réservations site / plateformes / guichet | `reservations.csv` | **branché** : appli fly-park.fr (lecture seule) |
| Emails / WhatsApp | `messages.json` | boîte mail, WhatsApp Business |
| Alertes | écran + `alertes.log` | SMS / WhatsApp vers ton téléphone |

Même une fois branché, valider une décision ne fait que la marquer « validée » :
c'est toi qui fais le remboursement ou la publication, sauf si tu choisis plus tard
de brancher cette action-là aussi.

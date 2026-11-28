"""Branchement Stripe, en LECTURE SEULE.

Lit les paiements du site et les litiges (contestations bancaires) dans Stripe.
Ne rembourse jamais et ne modifie rien : la clé utilisée doit être une clé
restreinte en lecture seule (voir README.md, section Stripe).

La clé se met dans la variable d'environnement STRIPE_API_KEY, jamais dans un fichier du dépôt.
"""

import csv
import os
from datetime import datetime, timedelta

import donnees_flypark as d

COLONNES_PAIEMENTS = ["id", "reservation_id", "plaque", "date", "montant", "moyen", "employe", "recu_id",
                      "frais_encaissement"]


def _client():
    import stripe

    cle = os.environ.get("STRIPE_API_KEY")
    if not cle:
        raise RuntimeError("Clé Stripe absente : mets-la dans la variable STRIPE_API_KEY.")
    if cle.startswith("sk_"):
        raise RuntimeError("C'est une clé secrète complète (sk_…). Par sécurité, utilise une clé restreinte "
                           "en lecture seule (rk_…).")
    stripe.api_key = cle
    return stripe


def _meta(objet, *noms):
    meta = objet.get("metadata") or {}
    return next((meta[n] for n in noms if meta.get(n)), "")


def importer_paiements(jours: int = 7) -> str:
    """Ajoute dans paiements.csv les paiements Stripe réussis des derniers jours (sans doublon)."""
    stripe = _client()
    depuis = int((datetime.now() - timedelta(days=jours)).timestamp())
    existants = d.lire_csv("paiements.csv")
    ids = {p["id"] for p in existants}
    nouveaux = []
    for pi in stripe.PaymentIntent.list(created={"gte": depuis}, limit=100,
                                        expand=["data.latest_charge.balance_transaction"]).auto_paging_iter():
        if pi["status"] != "succeeded" or pi["id"] in ids:
            continue
        charge = pi.get("latest_charge")
        transaction = charge.get("balance_transaction") if charge and not isinstance(charge, str) else None
        # Frais réels prélevés par Stripe sur ce paiement (si la transaction est disponible).
        frais = transaction["fee"] / 100 if transaction and not isinstance(transaction, str) else ""
        nouveaux.append({
            "id": pi["id"],
            # Le site doit mettre le numéro de réservation et la plaque dans les « metadata » du paiement.
            "reservation_id": _meta(pi, "reservation_id", "reservation", "booking_id"),
            "plaque": _meta(pi, "plaque", "immatriculation", "plate"),
            "date": datetime.fromtimestamp(pi["created"]).date().isoformat(),
            "montant": pi["amount_received"] / 100,
            "moyen": "carte", "employe": "", "recu_id": "",
            "frais_encaissement": frais,
        })
    _ecrire(existants, nouveaux)
    sans_resa = sum(1 for n in nouveaux if not n["reservation_id"])
    message = f"{len(nouveaux)} paiement(s) Stripe importé(s)."
    if sans_resa:
        message += (f" Attention : {sans_resa} sans numéro de réservation dans les metadata Stripe "
                    "(à ajouter côté site pour que les contrôles les relient aux réservations).")
    return message


def _ecrire(existants, nouveaux):
    if not nouveaux:
        return
    chemin = d.DONNEES / "paiements.csv"
    with d._verrou:
        with chemin.open("w", encoding="utf-8", newline="") as f:
            ecrivain = csv.DictWriter(f, fieldnames=COLONNES_PAIEMENTS, extrasaction="ignore")
            ecrivain.writeheader()
            ecrivain.writerows(existants + nouveaux)


def litiges_ouverts() -> list[dict]:
    """Contestations bancaires (chargebacks) Stripe qui attendent une réponse."""
    stripe = _client()
    resultat = []
    for litige in stripe.Dispute.list(limit=100).auto_paging_iter():
        if litige["status"] not in ("needs_response", "warning_needs_response"):
            continue
        echeance = (litige.get("evidence_details") or {}).get("due_by")
        resultat.append({
            "id": litige["id"],
            "paiement": litige.get("payment_intent"),
            "montant": litige["amount"] / 100,
            "motif": litige["reason"],
            "statut": litige["status"],
            "repondre_avant": datetime.fromtimestamp(echeance).strftime("%Y-%m-%d %H:%M") if echeance else None,
        })
    return resultat

"""Branchement des agents sur l'appli fly-park.fr, en LECTURE SEULE.

Les agents lisent les vraies réservations de l'appli (celles du site, des plateformes, des mails et
celles saisies au guichet) avec la clé FP_AGENTS_KEY définie dans le config.php du serveur.
Cette clé ne permet QUE de lire, et ne donne pas accès aux comptes des agents.

Sur l'ordinateur qui fait tourner les agents, définir :
    FLYPARK_APPLI_CLE   la valeur de FP_AGENTS_KEY (jamais écrite dans un fichier du dépôt)

Les données lues sont écrites dans donnees_appli/ (exclu de GitHub : ce sont de vraies données clients).
Code « classique », sans IA : la conversion doit être exacte.
"""

import csv
import json
import os
import urllib.request
from datetime import datetime

import donnees_flypark as d

URL = os.environ.get("FLYPARK_APPLI_URL", "https://fly-park.fr/api.php?action=pull")
DOSSIER_APPLI = d.DOSSIER / "donnees_appli"

# Statut de paiement dans l'appli → sens pour les agents
ETATS = {"oui": "réglé", "non": "non réglé", "acompte": "acompte", "reserve": "réservé", "annule": "annulé"}
MOYENS = {"especes": "especes", "espèces": "especes", "carte bancaire": "carte", "carte": "carte", "cb": "carte",
          "en ligne": "en_ligne", "virement": "virement", "cheque": "cheque", "chèque": "cheque"}
AGENTS_AUTOMATIQUES = ("import auto", "api ")

COLONNES_RESERVATIONS = ["id", "plaque", "client", "email", "telephone", "source", "date_arrivee", "heure_arrivee",
                         "date_depart", "heure_depart", "montant", "montant_brut", "paiement", "etat_paiement",
                         "statut", "employe", "place", "offre", "passagers", "enregistree_le"]
COLONNES_PAIEMENTS = ["id", "reservation_id", "plaque", "date", "montant", "moyen", "employe", "recu_id",
                      "frais_encaissement"]
COLONNES_DEPENSES = ["date", "categorie", "description", "montant_ht", "justificatif"]


def lire_appli() -> dict:
    """Télécharge les données de l'appli (lecture seule)."""
    requete = urllib.request.Request(URL, headers={"User-Agent": "agents-flypark", "Accept": "application/json"})
    cle = os.environ.get("FLYPARK_APPLI_CLE")
    if cle:
        requete.add_header("X-Api-Key", cle)
    try:
        with urllib.request.urlopen(requete, timeout=30) as reponse:
            resultat = json.loads(reponse.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        if e.code == 401:
            raise RuntimeError("Clé refusée par fly-park.fr : vérifie FLYPARK_APPLI_CLE (= FP_AGENTS_KEY du "
                               "config.php du serveur).") from None
        raise
    if not resultat.get("ok"):
        raise RuntimeError(f"Réponse inattendue de l'appli : {resultat.get('error')}")
    return resultat["data"]


def _moyen(fiche: dict) -> str:
    return MOYENS.get(str(fiche.get("payment") or "").strip().lower(), "inconnu")


def _employe(fiche: dict) -> str:
    agent = str(fiche.get("agent") or "")
    return "" if agent.lower().startswith(AGENTS_AUTOMATIQUES) else agent


def convertir(data: dict) -> tuple[list[dict], list[dict], list[dict]]:
    """Fiches de l'appli (fpH) → réservations et paiements au format des agents ; fpCompta → dépenses."""
    reservations, paiements = [], []
    for f in data.get("fpH") or []:
        if not isinstance(f, dict) or not f.get("contract"):
            continue
        etat = str(f.get("paye") or "non")
        total = f.get("total") or 0
        reservations.append({
            "id": f["contract"],
            "plaque": str(f.get("plate") or "").upper(),
            "client": f"{f.get('firstName') or ''} {f.get('lastName') or ''}".strip(),
            "email": f.get("email") or "",
            "telephone": f.get("phone") or "",
            "source": f.get("source") or "",
            "date_arrivee": f.get("arrival") or "",
            "heure_arrivee": f.get("rdvClient") or f.get("departureTime") or "",
            "date_depart": f.get("returnDate") or "",
            "heure_depart": f.get("returnTime") or "",
            "montant": total,
            "montant_brut": f.get("extGross") or "",
            "paiement": _moyen(f),
            "etat_paiement": ETATS.get(etat, etat),
            "statut": "annulée" if etat == "annule" else "confirmée",
            "employe": _employe(f),
            "place": f.get("spotId") or "",
            "offre": f.get("offre") or "",
            "passagers": f.get("passengers") or "",
            "enregistree_le": str(f.get("registeredAt") or "")[:10],
        })
        if etat == "oui" and total:
            paiements.append({
                "id": f"P-{f['contract']}", "reservation_id": f["contract"],
                "plaque": str(f.get("plate") or "").upper(),
                "date": f.get("arrival") or "", "montant": total, "moyen": _moyen(f),
                "employe": _employe(f), "recu_id": "", "frais_encaissement": "",
            })
    depenses = [{
        "date": x.get("date", ""), "categorie": x.get("cat") or x.get("categorie") or "",
        "description": x.get("desc") or x.get("description") or "",
        "montant_ht": x.get("ht") or x.get("montant") or x.get("amount") or "",
        "justificatif": x.get("ref") or "",
    } for x in (data.get("fpCompta") or []) if isinstance(x, dict)]
    return reservations, paiements, depenses


def _ecrire(nom: str, colonnes: list[str], lignes: list[dict]) -> None:
    chemin = DOSSIER_APPLI / nom
    temporaire = chemin.with_suffix(".tmp")
    with temporaire.open("w", encoding="utf-8", newline="") as f:
        ecrivain = csv.DictWriter(f, fieldnames=colonnes, extrasaction="ignore")
        ecrivain.writeheader()
        ecrivain.writerows(lignes)
    temporaire.replace(chemin)


def synchroniser() -> str:
    """Relit l'appli et met à jour les fichiers des agents. Rien n'est jamais envoyé à l'appli."""
    data = lire_appli()
    reservations, paiements, depenses = convertir(data)
    DOSSIER_APPLI.mkdir(exist_ok=True)
    with d._verrou:
        _ecrire("reservations.csv", COLONNES_RESERVATIONS, reservations)
        _ecrire("paiements.csv", COLONNES_PAIEMENTS, paiements)
        _ecrire("depenses.csv", COLONNES_DEPENSES, depenses)
        (DOSSIER_APPLI / "derniere_synchro.txt").write_text(f"{datetime.now():%Y-%m-%d %H:%M}\n", encoding="utf-8")
    d.utiliser_donnees(DOSSIER_APPLI)
    actives = [r for r in reservations if r["statut"] != "annulée"]
    aujourd_hui = datetime.now().strftime("%Y-%m-%d")
    especes = [r for r in actives if r["paiement"] == "especes" and r["etat_paiement"] != "réglé"]
    a_venir = [r for r in especes if (r["date_depart"] or r["date_arrivee"]) >= aujourd_hui]
    return (f"Appli lue : {len(reservations)} réservations ({len(reservations) - len(actives)} annulées), "
            f"{len(paiements)} réglées. Espèces non marquées réglées : {len(a_venir)} pour des séjours en cours "
            f"ou à venir, {len(especes) - len(a_venir)} pour des séjours déjà terminés (à vérifier). "
            f"{len(depenses)} dépenses.")

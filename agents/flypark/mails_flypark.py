"""Lecture des mails « Une nouvelle réservation … a été reçue » envoyés par le site FlyPark.

Le site (WordPress) envoie un mail à chaque réservation. Ce module le lit et en tire :
le numéro, la plaque, le client, les dates, le montant et SURTOUT le moyen de paiement :
  - « carte » : payé en ligne (Stripe : CB, Apple Pay ou Link) → un paiement est enregistré ;
  - « especes » : le client paiera en liquide à son arrivée → l'agent Compta attend ces espèces.

Deux façons de lui donner les mails :
  1. Des fichiers .eml ou .txt déposés dans donnees/mails/ (pour tester, ou export manuel).
  2. La boîte mail du site, en LECTURE SEULE (IMAP). Variables à définir sur l'ordinateur :
       FLYPARK_IMAP_UTILISATEUR   l'adresse qui reçoit les mails de réservation
       FLYPARK_IMAP_MOT_DE_PASSE  un « mot de passe d'application » Gmail (jamais ton vrai mot de passe)
     Le mot de passe ne doit jamais être écrit dans un fichier du dépôt.

Code « classique », sans IA : lire un mail doit donner un résultat exact.
"""

import csv
import email
import html
import imaplib
import os
import re
from datetime import datetime
from email import policy
from pathlib import Path

import donnees_flypark as d

DOSSIER_MAILS = d.DONNEES / "mails"
SUJET = "nouvelle réservation"

# Libellés tels qu'ils apparaissent dans le mail du site.
LIBELLES = {
    "titre": "Titre",
    "statut": "Statut",
    "entree": "Date et heure de l'entrée",
    "sortie": "Date et heure de sortie",
    "montant": "Montant total de la commande",
    "commentaire": "Commentaire",
    "type_espace": "Nom du type d'espace",
    "prenom": "Prénom",
    "nom": "Nom de famille",
    "email": "Adresse e-mail",
    "telephone": "Numéro de téléphone",
    "plaque": "Plaque d'immatriculation",
    "plaque_bis": "Votre plaque immatriculation",
    "passagers_aller": "Nombre de passagers (aller)",
    "passagers_retour": "Nombre de passagers (retour)",
    "paiement": "Paiement",
}

MOTS_CARTE = ("cb", "carte", "stripe", "apple pay", "link", "google pay")
MOTS_ESPECES = ("cash", "espèce", "espece", "liquide", "sur place")


# --- Lecture d'un mail ------------------------------------------------------

def html_en_texte(contenu: str) -> str:
    """Transforme le HTML du mail en lignes « Libellé Valeur » (une ligne par ligne de tableau)."""
    contenu = re.sub(r"(?is)<(script|style).*?</\1>", "", contenu)
    contenu = re.sub(r"(?i)<br\s*/?>|</(tr|p|div|h\d|li)>", "\n", contenu)
    contenu = re.sub(r"<[^>]+>", " ", contenu)
    lignes = (re.sub(r"[ \t\xa0]+", " ", l).strip() for l in html.unescape(contenu).splitlines())
    return "\n".join(l for l in lignes if l)


def _champ(texte: str, libelle: str) -> str:
    """Valeur écrite après le libellé, sur la même ligne (« Libellé Valeur » ou « Libellé : Valeur »)."""
    m = re.search(rf"(?im)^[ \t]*{re.escape(libelle)}[ \t]*:?[ \t]+(\S.*)$", texte)
    return m.group(1).strip() if m else ""


def _date_heure(valeur: str) -> tuple[str, str]:
    """« 24-07-2026 3:30 » → (« 2026-07-24 », « 03:30 »)."""
    m = re.search(r"(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:\s+(\d{1,2})[:h](\d{2}))?", valeur)
    if not m:
        return "", ""
    jour, mois, annee, h, mn = m.groups()
    heure = f"{int(h):02d}:{mn}" if h else ""
    return f"{annee}-{int(mois):02d}-{int(jour):02d}", heure


def _montant(valeur: str) -> str:
    """« €117.00 », « 117,00 € », « 1 117,50 € » → « 117.00 »."""
    chiffres = re.sub(r"[^\d,.]", "", valeur.replace("\xa0", "").replace(" ", ""))
    if "," in chiffres and "." in chiffres:
        chiffres = chiffres.replace(",", "") if chiffres.rfind(".") > chiffres.rfind(",") else \
            chiffres.replace(".", "").replace(",", ".")
    else:
        chiffres = chiffres.replace(",", ".")
    try:
        return f"{float(chiffres):.2f}"
    except ValueError:
        return ""


def moyen_de_paiement(valeur: str) -> str:
    v = valeur.lower()
    if any(mot in v for mot in MOTS_ESPECES):
        return "especes"
    if any(re.search(rf"\b{re.escape(mot)}\b", v) for mot in MOTS_CARTE):
        return "carte"
    return "inconnu"


def lire_mail_reservation(texte: str) -> dict | None:
    """Lit le texte d'un mail de réservation. Renvoie None si ce n'en est pas un."""
    if "<td" in texte.lower() or "<table" in texte.lower():
        texte = html_en_texte(texte)
    c = {cle: _champ(texte, lib) for cle, lib in LIBELLES.items()}
    numero = re.search(r"R[ée]servation\s*n\s*°\s*(\d+)", c["titre"] or texte, re.IGNORECASE)
    if not numero:
        return None
    arrivee, heure_arrivee = _date_heure(c["entree"])
    depart, heure_depart = _date_heure(c["sortie"])
    plaque = c["plaque"] or c["plaque_bis"]
    statut = c["statut"].lower()
    return {
        "id": f"S{numero.group(1)}",
        "plaque": plaque.upper(),
        "client": f"{c['prenom']} {c['nom']}".strip(),
        "email": c["email"],
        "telephone": c["telephone"],
        "source": "site",
        "date_arrivee": arrivee,
        "heure_arrivee": heure_arrivee,
        "date_depart": depart,
        "heure_depart": heure_depart,
        "montant": _montant(c["montant"]),
        "paiement": moyen_de_paiement(c["paiement"]),
        "paiement_texte": c["paiement"],
        "type_espace": c["type_espace"],
        "vols": c["commentaire"],
        "passagers": c["passagers_aller"],
        "statut": "annulée" if "annul" in statut else "confirmée",
    }


def texte_du_mail(brut: bytes) -> str:
    """Corps d'un mail reçu (.eml ou IMAP) : la version texte, sinon le HTML converti."""
    message = email.message_from_bytes(brut, policy=policy.default)
    partie = message.get_body(preferencelist=("plain", "html"))
    if partie is None:
        return ""
    contenu = partie.get_content()
    return html_en_texte(contenu) if partie.get_content_type() == "text/html" else contenu


# --- Enregistrement dans FlyPark --------------------------------------------

COLONNES_RESERVATIONS = ["id", "plaque", "client", "email", "telephone", "source", "date_arrivee",
                         "heure_arrivee", "date_depart", "heure_depart", "montant", "paiement", "statut"]
COLONNES_PAIEMENTS = ["id", "reservation_id", "plaque", "date", "montant", "moyen", "employe", "recu_id",
                      "frais_encaissement"]


def _ajouter(nom: str, colonnes_defaut: list[str], lignes: list[dict]) -> None:
    chemin = d.DONNEES / nom
    existe = chemin.exists() and chemin.stat().st_size > 0
    if existe:
        with chemin.open(encoding="utf-8", newline="") as f:
            colonnes = next(csv.reader(f))
    else:
        colonnes = colonnes_defaut
    with chemin.open("a", encoding="utf-8", newline="") as f:
        ecrivain = csv.DictWriter(f, fieldnames=colonnes, extrasaction="ignore")
        if not existe:
            ecrivain.writeheader()
        ecrivain.writerows(lignes)


def enregistrer_reservations(reservations: list[dict]) -> dict:
    """Ajoute les réservations lues (sans doublon). Paiement « carte » → ligne de paiement « carte »."""
    deja = {r["id"] for r in d.lire_csv("reservations.csv")}
    paiements_existants = d.lire_csv("paiements.csv")
    deja_payees = {p["reservation_id"] for p in paiements_existants}
    nouvelles, paiements, a_verifier = [], [], []
    for r in reservations:
        if r["id"] in deja:
            continue
        deja.add(r["id"])
        nouvelles.append(r)
        if r["paiement"] == "carte" and r["id"] not in deja_payees and r["statut"] != "annulée":
            paiements.append({"id": f"P-{r['id']}", "reservation_id": r["id"], "plaque": r["plaque"],
                              "date": r["date_arrivee"], "montant": r["montant"], "moyen": "carte"})
        if r["paiement"] == "inconnu":
            a_verifier.append(r["id"])
    with d._verrou:
        if nouvelles:
            _ajouter("reservations.csv", COLONNES_RESERVATIONS, nouvelles)
        if paiements:
            _ajouter("paiements.csv", COLONNES_PAIEMENTS, paiements)
    for ident in a_verifier:
        d.alerter_gerant(f"Réservation {ident} : moyen de paiement non reconnu dans le mail, à vérifier.",
                         "info")
    return {
        "nouvelles": len(nouvelles),
        "payees_en_ligne": sum(r["paiement"] == "carte" for r in nouvelles),
        "especes_a_encaisser": [{"id": r["id"], "plaque": r["plaque"], "arrivee": r["date_arrivee"],
                                 "montant": r["montant"]} for r in nouvelles if r["paiement"] == "especes"],
        "paiement_inconnu": a_verifier,
    }


def _resume(resultat: dict, source: str) -> str:
    texte = (f"{resultat['nouvelles']} nouvelle(s) réservation(s) lue(s) depuis {source} : "
             f"{resultat['payees_en_ligne']} payée(s) en ligne, "
             f"{len(resultat['especes_a_encaisser'])} en espèces à encaisser à l'arrivée.")
    if resultat["paiement_inconnu"]:
        texte += f" Moyen de paiement à vérifier : {', '.join(resultat['paiement_inconnu'])}."
    return texte


def importer_dossier(dossier: Path | str = DOSSIER_MAILS) -> str:
    """Lit les mails déposés en .eml ou .txt dans donnees/mails/ (ils sont ensuite rangés dans traites/)."""
    dossier = Path(dossier)
    fichiers = sorted(list(dossier.glob("*.eml")) + list(dossier.glob("*.txt")))
    if not fichiers:
        return f"Aucun mail à lire dans {dossier}."
    reservations = []
    (dossier / "traites").mkdir(exist_ok=True)
    for f in fichiers:
        texte = texte_du_mail(f.read_bytes()) if f.suffix == ".eml" else f.read_text(encoding="utf-8")
        r = lire_mail_reservation(texte)
        if r:
            reservations.append(r)
        f.rename(dossier / "traites" / f.name)
    return _resume(enregistrer_reservations(reservations), f"{len(fichiers)} fichier(s)")


def importer_boite_mail(jours: int = 7) -> str:
    """Lit les mails de réservation des derniers jours, en lecture seule (rien n'est modifié ni envoyé)."""
    utilisateur = os.environ.get("FLYPARK_IMAP_UTILISATEUR")
    mot_de_passe = os.environ.get("FLYPARK_IMAP_MOT_DE_PASSE")
    if not utilisateur or not mot_de_passe:
        return ("Boîte mail non configurée : définis FLYPARK_IMAP_UTILISATEUR et FLYPARK_IMAP_MOT_DE_PASSE "
                "(mot de passe d'application Gmail) sur l'ordinateur qui fait tourner les agents.")
    serveur = os.environ.get("FLYPARK_IMAP_SERVEUR", "imap.gmail.com")
    depuis = datetime.fromtimestamp(datetime.now().timestamp() - jours * 86400).strftime("%d-%b-%Y")
    reservations = []
    with imaplib.IMAP4_SSL(serveur) as boite:
        boite.login(utilisateur, mot_de_passe)
        boite.select("INBOX", readonly=True)  # lecture seule : les mails restent « non lus » s'ils l'étaient
        boite._encoding = "utf-8"
        statut, donnees = boite.search("UTF-8", "SINCE", depuis, "SUBJECT", f'"{SUJET}"'.encode("utf-8"))
        for num in (donnees[0].split() if statut == "OK" else []):
            statut, contenu = boite.fetch(num, "(BODY.PEEK[])")
            if statut == "OK" and contenu and isinstance(contenu[0], tuple):
                r = lire_mail_reservation(texte_du_mail(contenu[0][1]))
                if r:
                    reservations.append(r)
    return _resume(enregistrer_reservations(reservations), f"la boîte mail ({jours} derniers jours)")

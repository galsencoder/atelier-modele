"""L'évaluation complète : python3 modele/evaluer.py"""

import csv
import os

from decoupe import separer
from evaluation import exactitude, precision, rappel, temoin
from modele import entrainer, score
from seuil import choisir_seuil

COUT_FRAUDE = 40_000  # Une fraude manquée est remboursée au client.
COUT_ALERTE = 1_000  # Une fausse alerte demande un appel au client.


def lire():
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "paiements.csv"), encoding="utf-8") as fichier:
        return [{c: v if c == "client" else int(v) for c, v in ligne.items()} for ligne in csv.DictReader(fichier)]


def evaluer():
    # Trois parties : apprendre, régler le seuil, puis vérifier une seule fois sur des paiements jamais vus.
    reste, verification = separer(lire(), 0.25)
    apprentissage, reglage = separer(reste, 0.25)
    modele = entrainer(apprentissage)
    fraudes = lambda paiements: [p["fraude"] for p in paiements]
    seuil = choisir_seuil([score(modele, p) for p in reglage], fraudes(reglage), COUT_FRAUDE, COUT_ALERTE)
    reelles = fraudes(verification)
    predites = [1 if score(modele, p) >= seuil else 0 for p in verification]
    manquees = sum(r == 1 and p == 0 for p, r in zip(predites, reelles))
    fausses = sum(r == 0 and p == 1 for p, r in zip(predites, reelles))
    return {
        "paiements": len(reelles),
        "fraudes": sum(reelles),
        "exactitude": exactitude(predites, reelles),
        "temoin": temoin(reelles),
        "precision": precision(predites, reelles),
        "rappel": rappel(predites, reelles),
        "seuil": seuil,
        "manquees": manquees,
        "fausses_alertes": fausses,
        "cout": manquees * COUT_FRAUDE + fausses * COUT_ALERTE,
        "cout_sans_modele": sum(reelles) * COUT_FRAUDE,
    }


if __name__ == "__main__":
    for nom, nombre in evaluer().items():
        print(f"{nom:17} {nombre:.3f}" if isinstance(nombre, float) else f"{nom:17} {nombre}")

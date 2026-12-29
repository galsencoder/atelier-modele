"""Le modèle : une régression logistique, écrite sans aucune bibliothèque."""

import math

# Les colonnes que le modèle a le droit de regarder.
COLONNES = ["heure", "montant", "nouveau_beneficiaire", "essais_code", "compte_bloque", "rembourse"]


def valeur(paiement, colonne):
    if colonne == "heure":
        return 1.0 if paiement["heure"] < 6 or paiement["heure"] >= 22 else 0.0
    if colonne == "montant":
        return math.log10(paiement["montant"])
    return float(paiement[colonne])


def sigmoide(x):
    return 1 / (1 + math.exp(-max(-30.0, min(30.0, x))))


def entrainer(paiements, tours=80, pas=2.0):
    """Apprend un poids par colonne. Le même entraînement donne toujours le même modèle."""
    lignes = [[valeur(p, c) for c in COLONNES] for p in paiements]
    moyennes = [sum(x) / len(x) for x in zip(*lignes)]
    ecarts = [math.sqrt(sum((v - m) ** 2 for v in x) / len(x)) or 1.0 for x, m in zip(zip(*lignes), moyennes)]
    lignes = [[(v - m) / e for v, m, e in zip(ligne, moyennes, ecarts)] for ligne in lignes]
    poids, biais = [0.0] * len(COLONNES), 0.0
    for _ in range(tours):
        gradient, g_biais = [0.0] * len(COLONNES), 0.0
        for ligne, paiement in zip(lignes, paiements):
            erreur = sigmoide(biais + sum(w * v for w, v in zip(poids, ligne))) - paiement["fraude"]
            g_biais += erreur
            for i, v in enumerate(ligne):
                gradient[i] += erreur * v
        poids = [w - pas * g / len(lignes) for w, g in zip(poids, gradient)]
        biais -= pas * g_biais / len(lignes)
    return {"poids": poids, "biais": biais, "moyennes": moyennes, "ecarts": ecarts}


def score(modele, paiement):
    """Le risque de fraude, entre 0 et 1."""
    valeurs = ((valeur(paiement, c) - m) / e for c, m, e in zip(COLONNES, modele["moyennes"], modele["ecarts"]))
    return sigmoide(modele["biais"] + sum(w * v for w, v in zip(modele["poids"], valeurs)))

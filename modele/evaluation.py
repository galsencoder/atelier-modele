"""Mesure la qualité d'un modèle. Partout : 1 = fraude, 0 = paiement normal."""


def exactitude(predites, reelles):
    """Part des bonnes réponses. C'est le « 99 % » du prestataire."""
    return sum(p == r for p, r in zip(predites, reelles)) / len(reelles)


def temoin(reelles):
    """L'exactitude d'un modèle paresseux, qui donne toujours la réponse la plus fréquente."""
    # À écrire.
    return 0.0


def precision(predites, reelles):
    """Parmi les alertes données, la part de vraies fraudes. 0.0 s'il n'y a aucune alerte."""
    trouvees = sum(p == 1 and r == 1 for p, r in zip(predites, reelles))
    return trouvees / sum(reelles)


def rappel(predites, reelles):
    """Parmi les vraies fraudes, la part repérée. 0.0 s'il n'y a aucune fraude."""
    trouvees = sum(p == 1 and r == 1 for p, r in zip(predites, reelles))
    return trouvees / sum(predites)

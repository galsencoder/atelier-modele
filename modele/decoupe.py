"""Sépare les paiements : une partie pour apprendre, une partie jamais vue pour vérifier."""

import random


def separer(paiements, part):
    """Rend deux listes : le reste, puis environ `part` des paiements (0.2 = 20 %)."""
    melange = list(paiements)
    random.Random(7).shuffle(melange)
    coupe = round(len(melange) * part)
    return melange[coupe:], melange[:coupe]

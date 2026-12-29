# Les colonnes de paiements.csv

| Colonne | Ce qu'elle dit | Connue quand ? |
|---|---|---|
| `id` | Numéro du paiement | Au moment du paiement |
| `client` | Compte qui paie | Au moment du paiement |
| `heure` | Heure, de 0 à 23 | Au moment du paiement |
| `montant` | Montant en francs | Au moment du paiement |
| `nouveau_beneficiaire` | 1 si le client paie cette personne pour la première fois | Au moment du paiement |
| `essais_code` | Nombre d'essais pour taper le code secret | Au moment du paiement |
| `compte_bloque` | 1 si le service antifraude a bloqué le compte | Le lendemain, après enquête |
| `rembourse` | 1 si le client a été remboursé | Une semaine plus tard |
| `fraude` | 1 si c'était une fraude : c'est la réponse à deviner | Après enquête |

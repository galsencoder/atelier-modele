import { appeler } from "./python.js";

const pourcent = (x) => `${(100 * x).toFixed(1).replace(".", ",")} %`;
const francs = (x) => `${x.toLocaleString("fr-FR")} F`;

export function direct() {
  const [{ valeur: v, erreur }] = appeler(["evaluer.evaluer"]);
  if (erreur) return [{ titre: "L'évaluation s'arrête sur une erreur", texte: erreur }];
  return [
    {
      titre: "Le modèle face au témoin",
      note: `Sur ${v.paiements} paiements jamais vus, dont ${v.fraudes} fraudes.`,
      colonnes: ["Mesure", "Résultat"],
      lignes: [["Exactitude du modèle", pourcent(v.exactitude)], ["Exactitude du témoin", pourcent(v.temoin)], ["Précision", pourcent(v.precision)], ["Rappel", pourcent(v.rappel)]],
    },
    {
      titre: "Ce que cela coûte",
      colonnes: ["Mesure", "Résultat"],
      lignes: [["Seuil d'alerte", v.seuil.toFixed(3).replace(".", ",")], ["Fraudes manquées", `${v.manquees} sur ${v.fraudes}`], ["Fausses alertes", String(v.fausses_alertes)], ["Coût avec le modèle", francs(v.cout)], ["Coût sans modèle", francs(v.cout_sans_modele)]],
    },
  ];
}

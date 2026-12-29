// Les étapes de la mission. `verifier` reçoit l'outil `o` : o.controle(titre, fonction).
import { lire } from "./depot.js";
import { egal, enregistre, exiger, livrer, prendreTicket } from "./outils.js";
import { appeler, valeur } from "./python.js";

const ROKHAYA = { nom: "Rokhaya", role: "Directrice de Kalpé" };
const IDRISSA = { nom: "Idrissa", role: "Responsable de l'IA" };

const suite = (n, fraudes) => Array.from({ length: n }, (_, i) => (i < fraudes ? 1 : 0));
const proche = (resultat, attendu, cas) => {
  const recu = valeur(resultat, cas);
  exiger(typeof recu === "number" && Math.abs(recu - attendu) < 1e-6, `${cas} : attendu ${attendu}, reçu ${recu}.`);
};
/** 60 clients, de 1 à 9 paiements chacun. */
const paiements = Array.from({ length: 60 }, (_, c) => Array.from({ length: 1 + ((c * 7) % 9) }, (_, i) => ({ id: c * 10 + i, client: `C${c}`, montant: 1000 + i }))).flat();

/** Des scores et des réponses qui se chevauchent, toujours les mêmes. */
const jeu = (graine, n = 60) => {
  let x = graine;
  const de = () => (x = (x * 48271) % 2147483647) / 2147483647;
  const reelles = Array.from({ length: n }, () => (de() < 0.25 ? 1 : 0));
  return { reelles, scores: reelles.map((r) => Number((r ? 0.12 + 0.5 * de() : 0.4 * de()).toFixed(4))) };
};
const cout = ({ scores, reelles }, seuil, fraude, alerte) =>
  scores.reduce((t, s, i) => t + (reelles[i] && s < seuil ? fraude : !reelles[i] && s >= seuil ? alerte : 0), 0);

export const ETAPES = [
  prendreTicket(IDRISSA, ["Bienvenue chez Kalpé ! Un prestataire annonce une IA antifraude juste à 99 %. Quand un résultat est trop beau, on cherche d'abord l'erreur. Vous avez le modèle et les données : à vous de jouer."]),
  {
    id: "temoin",
    titre: "99 %, vraiment ?",
    competence: "Comparer un modèle à un témoin",
    qui: ROKHAYA,
    message: ["99 % de bonnes réponses, c'est énorme, non ? Je signe demain, sauf si vous me prouvez le contraire."],
    taches: ["Écrivez `temoin` : l'exactitude d'un modèle paresseux, qui répond toujours la même chose, la réponse la plus fréquente.", "Comparez les deux premières lignes du tableau, à côté."],
    fichier: "modele/evaluation.py",
    aide: ["Sur 100 paiements, 2 sont des fraudes. Une machine qui répond toujours « normal » a combien de bonnes réponses ?", "`sum(reelles)` compte les fraudes. Le reste, ce sont les paiements normaux.", "La réponse la plus fréquente peut aussi être 1 : `max(fraudes, normaux) / len(reelles)`."],
    verifier(o) {
      const r = appeler(["evaluation.temoin", suite(100, 2)], ["evaluation.temoin", suite(10, 7)], ["evaluation.temoin", suite(4, 0)]);
      o.controle("2 fraudes sur 100 paiements", () => proche(r[0], 0.98, "2 fraudes sur 100"));
      o.controle("7 fraudes sur 10 paiements", () => proche(r[1], 0.7, "7 fraudes sur 10 : la réponse la plus fréquente est « fraude »"));
      o.controle("Aucune fraude", () => proche(r[2], 1, "4 paiements normaux"));
    },
  },
  {
    id: "mesures",
    titre: "Les bonnes questions",
    competence: "Mesurer avec la précision et le rappel",
    qui: IDRISSA,
    message: [
      "Le modèle paresseux fait presque aussi bien, sans arrêter une seule fraude. L'exactitude ne veut donc rien dire ici.",
      "Deux questions comptent. La **précision** : quand l'IA donne l'alerte, a-t-elle raison ? Le **rappel** : parmi les fraudes, combien en voit-elle ? Le prestataire a mélangé les deux.",
    ],
    taches: ["Remettez la bonne division dans chaque fonction.", "Une division par zéro ne doit jamais arrêter l'évaluation : rendez 0.0."],
    fichier: "modele/evaluation.py",
    aide: ["Relisez les phrases entre guillemets : « parmi les alertes » donne le nombre du bas pour la précision.", "Les alertes sont les 1 de `predites`. Les vraies fraudes sont les 1 de `reelles`.", "`return trouvees / alertes if alertes else 0.0`"],
    verifier(o) {
      const reelles = [1, 1, 1, 1, 0, 0, 0, 0, 0, 0];
      const predites = [1, 1, 0, 0, 1, 0, 0, 0, 0, 0];
      const r = appeler(["evaluation.precision", predites, reelles], ["evaluation.rappel", predites, reelles], ["evaluation.precision", suite(3, 0), [1, 0, 0]], ["evaluation.rappel", [1, 0, 0], suite(3, 0)]);
      o.controle("La précision : 3 alertes, 2 justes", () => proche(r[0], 2 / 3, "La précision"));
      o.controle("Le rappel : 4 fraudes, 2 repérées", () => proche(r[1], 0.5, "Le rappel"));
      o.controle("Aucune alerte", () => proche(r[2], 0, "La précision sans aucune alerte"));
      o.controle("Aucune fraude", () => proche(r[3], 0, "Le rappel sans aucune fraude"));
    },
  },
  {
    id: "decoupe",
    titre: "L'élève qui a vu le corrigé",
    competence: "Séparer les données sans fuite",
    qui: IDRISSA,
    message: [
      "On vérifie un modèle sur des paiements jamais vus. Mais ici, le même client se trouve des deux côtés : le modèle peut reconnaître ses habitudes, au lieu d'apprendre à repérer une fraude.",
      "Il faut séparer les **clients**, pas les paiements.",
    ],
    taches: ["Changez `separer` : tous les paiements d'un client vont du même côté.", "Gardez environ la part demandée, et le même résultat à chaque appel.", "Faites un commit."],
    fichier: "modele/decoupe.py",
    commande: 'git add modele\ngit commit -m "Sépare les données par client et corrige les mesures"',
    aide: [
      "Faites d'abord la liste des clients, sans doublon : `sorted({p[\"client\"] for p in paiements})`.",
      "Un ensemble Python change d'ordre à chaque lancement. `sorted` est donc indispensable avant de mélanger.",
      "Mélangez les clients, gardez-en une part dans un ensemble, puis triez les paiements selon leur client.",
    ],
    verifier(o) {
      const [r, encore, moitie] = appeler(["decoupe.separer", paiements, 0.2], ["decoupe.separer", paiements, 0.2], ["decoupe.separer", paiements, 0.5]);
      const deux = () => {
        const v = valeur(r, "La séparation");
        exiger(Array.isArray(v) && v.length === 2 && v.every(Array.isArray), "La fonction doit rendre deux listes.");
        return v;
      };
      o.controle("Aucun client n'est des deux côtés", () => {
        const [a, b] = deux().map((liste) => new Set(liste.map((p) => p.client)));
        const communs = [...b].filter((c) => a.has(c));
        exiger(!communs.length, `${communs.length} clients sont encore des deux côtés.`);
      });
      o.controle("Aucun paiement n'est perdu ni copié", () => egal(deux().flat().map((p) => p.id).sort((x, y) => x - y), paiements.map((p) => p.id), "Les numéros des paiements"));
      for (const [resultat, part] of [[r, 0.2], [moitie, 0.5]])
        o.controle(`La part demandée est respectée : ${part * 100} %`, () => {
          const reelle = valeur(resultat, "La séparation")[1].length / paiements.length;
          exiger(Math.abs(reelle - part) < 0.12, `La deuxième liste contient ${Math.round(reelle * 100)} % des paiements.`);
        });
      o.controle("Deux appels donnent le même résultat", () => egal(valeur(encore, "Le deuxième appel")[1].length, deux()[1].length, "La taille de la deuxième liste"));
      o.controle("La séparation ne dépend pas de l'ordre d'un ensemble", () => exiger(!/(list|tuple)\(\s*(set\(|\{)/.test(lire("modele/decoupe.py")), "Un ensemble change d'ordre à chaque lancement : utilisez sorted(...) avant de mélanger."));
      enregistre(o, "modele/evaluation.py", "Corrige la précision et le rappel");
      enregistre(o, "modele/decoupe.py", "Sépare les données par client");
    },
  },
  {
    id: "fuite",
    titre: "Des colonnes venues du futur",
    competence: "Repérer une fuite de données",
    qui: ROKHAYA,
    message: ["Le modèle repère encore presque toutes les fraudes. Pourtant, nous l'avons essayé une journée sur de vrais paiements : il en a manqué une sur deux. Comment est-ce possible ?"],
    taches: ["Lisez `COLONNES.md` : que sait-on vraiment au moment du paiement ?", "Retirez de `COLONNES` tout ce qui n'est connu qu'après.", "Regardez le rappel tomber : c'est le vrai niveau du modèle."],
    fichier: "modele/modele.py",
    aide: ["Le modèle doit décider pendant le paiement. Peut-il savoir ce que l'enquête dira demain ?", "Deux colonnes viennent du futur. Les quatre autres sont permises."],
    verifier(o) {
      const texte = lire("modele/modele.py").match(/^COLONNES\s*=\s*\[([^\]]*)\]/m)?.[1] ?? "";
      const colonnes = [...texte.replace(/#.*$/gm, "").matchAll(/["'](\w+)["']/g)].map((m) => m[1]);
      o.controle("Aucune colonne ne vient du futur", () => {
        const futur = ["compte_bloque", "rembourse", "fraude"].filter((c) => colonnes.includes(c));
        exiger(!futur.length, `${futur.length === 1 ? "Une colonne n'est connue" : `${futur.length} colonnes ne sont connues`} qu'après le paiement.`);
      });
      o.controle("Les colonnes utiles sont toujours là", () => {
        const perdues = ["heure", "montant", "nouveau_beneficiaire", "essais_code"].filter((c) => !colonnes.includes(c));
        exiger(!perdues.length, `${perdues.join(", ")} : cette information est connue au moment du paiement, gardez-la.`);
      });
      o.controle("L'évaluation complète se lance", () => valeur(appeler(["evaluer.evaluer"])[0], "evaluer.py"));
    },
  },
  {
    id: "seuil",
    titre: "Le prix d'une erreur",
    competence: "Choisir un seuil selon les coûts",
    qui: ROKHAYA,
    message: ["Une fraude manquée nous coûte 40 000 F. Une fausse alerte nous coûte un appel, 1 000 F. Votre modèle attend d'être sûr à 50 % avant de parler. Ce n'est pas ce que je veux !"],
    taches: ["Écrivez `choisir_seuil` : essayez les seuils possibles, gardez celui qui coûte le moins cher.", "Regardez le coût total baisser, alors que l'exactitude baisse aussi : elle passe même sous celle du témoin.", "Faites un commit."],
    fichier: "modele/seuil.py",
    commande: 'git add modele\ngit commit -m "Retire les colonnes du futur et choisit le seuil selon les coûts"',
    aide: [
      "Pour un seuil donné : une fraude sous le seuil est manquée, un paiement normal au-dessus est une fausse alerte.",
      "Quels seuils essayer ? Les scores eux-mêmes suffisent : entre deux scores, rien ne change.",
      "Ajoutez un seuil plus grand que tous les scores : parfois, ne jamais donner l'alerte coûte moins cher.",
      "`min(candidats, key=cout)` rend le candidat dont le coût est le plus petit, si `cout` est une fonction.",
    ],
    verifier(o) {
      const cas = [
        ["Une fraude coûte beaucoup plus qu'une alerte", jeu(11), 40000, 1000],
        ["Les deux erreurs coûtent pareil", jeu(29), 1000, 1000],
        ["Une fausse alerte coûte très cher", jeu(5), 10, 100000],
        ["Aucune fraude dans la liste", { scores: [0.2, 0.9, 0.6], reelles: [0, 0, 0] }, 40000, 1000],
      ];
      const r = appeler(...cas.map(([, { scores, reelles }, f, a]) => ["seuil.choisir_seuil", scores, reelles, f, a]));
      cas.forEach(([titre, donnees, f, a], i) =>
        o.controle(titre, () => {
          const seuil = valeur(r[i], titre);
          exiger(typeof seuil === "number", `Attendu un nombre, reçu ${JSON.stringify(seuil)}.`);
          const mieux = Math.min(...[...donnees.scores, 2].map((s) => cout(donnees, s, f, a)));
          const ici = cout(donnees, seuil, f, a);
          exiger(ici === mieux, `Avec le seuil ${seuil}, les erreurs coûtent ${ici.toLocaleString("fr-FR")} F. On peut descendre à ${mieux.toLocaleString("fr-FR")} F.`);
        }));
      enregistre(o, "modele/modele.py", "Retire les colonnes connues après le paiement");
      enregistre(o, "modele/seuil.py", "Choisit le seuil d'alerte selon les coûts");
    },
  },
  {
    id: "fiche",
    titre: "La fiche honnête",
    competence: "Écrire la fiche d'un modèle",
    qui: IDRISSA,
    message: ["Les bonnes équipes publient une fiche avec chaque modèle : ses vrais chiffres, et ses limites. Celui qui lira la vôtre décidera peut-être de bloquer le compte de quelqu'un."],
    taches: ["Recopiez les trois chiffres du tableau dans `FICHE.md`.", "Expliquez-les en 100 caractères au moins, pour quelqu'un qui ne connaît pas l'IA.", "Dites en 100 caractères au moins ce que ce modèle ne doit pas faire.", "Faites un commit."],
    fichier: "modele/FICHE.md",
    commande: 'python3 modele/evaluer.py\ngit add modele\ngit commit -m "Rédige la fiche du modèle avec ses limites"',
    aide: ["Une bonne explication : « sur 10 fraudes, il en repère environ… et sur 10 alertes, … sont fausses ».", "Une limite : peut-il bloquer un compte sans qu'une personne regarde ? Marche-t-il pour un client tout nouveau ?"],
    verifier(o) {
      const texte = lire("modele/FICHE.md");
      const [r] = appeler(["evaluer.evaluer"]);
      const lu = (debut) => parseFloat((texte.split("\n").find((l) => l.includes(debut))?.split(":")[1] ?? "").replace(",", ".").replace(/[^\d.]/g, ""));
      for (const [debut, cle] of [["Exactitude du témoin", "temoin"], ["Précision", "precision"], ["Rappel", "rappel"]])
        o.controle(debut, () => {
          const attendu = 100 * valeur(r, "evaluer.py")[cle];
          exiger(Math.abs(lu(`- ${debut}`) - attendu) < 0.06, "Ce chiffre n'est pas celui du tableau, avec un chiffre après la virgule.");
        });
      const partie = (titre) => (texte.split(`## ${titre}`)[1] ?? "").split("\n## ")[0].trim();
      for (const titre of ["Ce que ces chiffres veulent dire", "Ce que ce modèle ne doit pas faire"])
        o.controle(titre, () => exiger(partie(titre).length >= 100, `Il y a ${partie(titre).length} caractères. Écrivez-en au moins 100.`));
      enregistre(o, "modele/FICHE.md", "Rédige la fiche du modèle avec ses limites");
    },
  },
  livrer(IDRISSA, ["Le « 99 % » est devenu un vrai résultat, avec ses limites. Envoyez votre branche, je la présente avec vous à la direction."]),
];

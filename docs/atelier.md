# Utiliser L’Atelier 1.3.0

## Préparer une série

Créez un projet et choisissez **En cours**. S’il est déjà prévu ou en pause, utilisez **Passer en cours et inclure dans les achats**. Ce bouton accepte les manques. **Activer le projet** conserve le parcours historique de réservation complète. La liste d’achats et les alertes concernent les projets en cours, non archivés et encore à fabriquer.

Saisissez le nombre de cartes et les quantités pour **une carte**. Pour une ancienne nomenclature sans quantité unitaire, confirmez les valeurs avant toute simulation ou fabrication partielle. Associez manuellement les lignes inconnues à l’inventaire. Les pièces non montées ou confiées à JLCPCB sont exclues des besoins manuels.

- Le **stock libre** correspond au stock physique moins les réservations des projets et des kits préparés.
- Le **maximum** est le plus petit nombre entier de cartes que permettent les quantités libres et les pièces réservées pour ce projet, référence par référence. Le nombre immédiatement réalisable est plafonné au reste du projet.
- Dans **Simuler une réception**, sélectionnez une pièce et une quantité. Les autres projets et l’ordre de réservation restent pris en compte. La simulation ne modifie aucune donnée.
- Sans ligne manuelle, la disponibilité des cartes ne peut pas être déduite des pièces du stock. Les cartes et services du fabricant ne sont pas simulés.

Exemple fictif. Six cartes nécessitent deux résistances et une LED chacune. Avec sept résistances et six LED utilisables, trois cartes sont possibles. La réception de cinq résistances permet de terminer les six si aucun autre projet ne passe avant.

## Achats et alertes

Dans **Achats**, la marge de 0 à 100 % porte sur le besoin restant groupé par fiche. Le total est arrondi au supérieur. Sont déduits les quantités réservées pour ces projets, le stock libre et les achats en préparation ou commandés. Une ligne plus ancienne prévue ou en pause peut capter une partie des réceptions avant les projets en cours. Cette quantité supplémentaire est signalée. Le prix proposé vient de la fiche ou des données de prix disponibles, dont les paliers du catalogue local.

**Préparer l’achat** crée une ligne « À commander ». Le passage à « Commandé » est une annotation locale. Aucune commande n’est envoyée. **Confirmer la réception** ajoute toute la ligne en une transaction, conserve le prix estimé et le prix reçu puis actualise le prix de la fiche si renseigné. Une ligne annulée ne couvre plus les besoins. Une réception partielle peut être suivie en préparant plusieurs lignes. L’export CSV porte sur les besoins affichés. Les gains sont estimés par référence. Les projections successives des commandes suivent l’ordre de création.

Dans **Paramètres**, fixez le seuil par défaut. Laissez vide le seuil de la fiche pour en hériter. Un zéro explicite est conservé. Les seuils présents avant la migration restent propres aux fiches. Le filtre **À réapprovisionner** compare le stock libre au seuil inclus. Une fiche inutilisée par les projets en cours ne déclenche pas d’alerte. Sur la fiche, suspendez une alerte sept jours ou réactivez-la. Les états sont recalculés à la lecture des données.

## Monter et clôturer

Dans la fiche projet, choisissez un **lot** de une à plusieurs cartes ou ouvrez le **montage guidé** à droite. Chaque carte guidée devient un lot distinct à la validation. Le panneau affiche les repères PCB, le boîtier, l’illustration et les quantités par case. Une pièce manquante pour la prochaine carte bloque le démarrage.

- **Posé** valide un groupe. **Suivant** et **Précédent** déplacent le curseur. **Ignorer** laisse le groupe à reprendre. **Signaler un problème** enregistre un commentaire et retire la validation du groupe.
- Fermez la fiche et rouvrez-la pour reprendre. Seule la validation finale de la carte débite les pièces. **Abandonner** conserve le journal et laisse le stock intact.
- Tant que des lots sont validés, la nomenclature et le nombre de cartes restent verrouillés. Annulez uniquement les lots réellement démontés. Le journal conserve les consommations et leurs contre-écritures. Les retours rejoignent la case principale actuelle.
- **Fin de projet** libère les pièces réservées non consommées et archive le projet avec ses documents. Saisissez le coût réel et le commentaire du bilan. Le bilan conserve les quantités consommées, les réservations libérées et les manques à la clôture. **Rouvrir le projet** réévalue les besoins restants. Le parcours historique **Terminer le projet** débite la nomenclature complète en une seule fois après confirmation.

## Ranger, compter et étiqueter

Dans **Rangements**, créez des cases puis recherchez une adresse ou une référence. Les cases correspondantes sont encadrées. Cliquez pour ouvrir la fiche ou filtrer l’inventaire en cas de partage. Pour un transfert, choisissez la référence, la case de départ et la destination, puis saisissez le nombre de pièces. Une partie du stock peut rester à l’adresse d’origine. Les entrées vont dans la case principale. Les sorties utilisent d’abord cette case puis les autres par numéro interne. Le CSV d’inventaire contient le total et l’adresse principale. La sauvegarde complète conserve la répartition.

Dans **Inventaire**, ouvrez **Douchette USB** et placez le curseur dans le champ Code. Une douchette clavier doit terminer par Entrée. Les identifiants locaux sont de la forme `ATP7` pour une pièce, `ATE3` pour une case. Ils restent saisissables sans lecteur. Utilisez les étiquettes avec la base qui les a produites. Le mode **Fiche** ouvre directement la référence. Les modes **Entrée**, **Sortie** et **Inventaire physique** demandent confirmation. Le comptage fixe le total de la référence toutes cases confondues.

Choisissez 40 × 20, 60 × 30 ou 80 × 40 mm dans le panneau de lecture. Imprimez la référence depuis sa fiche ou les cases sélectionnées depuis le plan. Vérifiez l’échelle réelle et les marges sur un premier tirage.

## Qualifier les composants

- **Équivalences en stock** propose des références disponibles et des paires de résistances ou condensateurs en série ou en parallèle. Le classement repose sur les valeurs et caractéristiques renseignées. Il ne garantit pas la compatibilité. Vérifiez notamment le boîtier, le brochage, les puissances, les tensions et les tolérances. Seule une pièce individuelle peut remplacer une ligne après confirmation. Les associations restent indicatives.
- **Revoir les doublons** rapproche les noms, références fabricant, valeurs SI et autres caractéristiques. Comparez les différences et classez les fiches. Aucune fusion n’est effectuée.
- **Mesures électriques** accepte tension, courant, résistance, température ou fréquence dans l’unité choisie. Saisissez instrument, date, valeur, éventuelle cible, conformité manuelle, commentaire et photo facultative. Dans une fiche projet, laissez le numéro de carte vide pour une mesure globale.
- **Documentation locale** accepte les notes, références de fiches techniques, brochages, PDF, images et plusieurs formats de fabrication ou de CAO, dont les symboles et empreintes KiCad. Limite de 10 Mo par fichier. Les images sont réduites à 768 pixels et converties en WebP. Les documents binaires sont copiés sur demande après contrôle SHA-256.

## Kits, statistiques et circuit

Créez un **kit** avec catégorie, description, quantités, marge et projets compatibles. La préparation réserve les quantités avec marge. La consommation les débite. La restitution libère la préparation ou contre-passe la consommation. Les projets compatibles sont une indication. Évitez de débiter les mêmes pièces par un kit et par un lot. La duplication crée un kit indépendant. Le CSV reprend les quantités de base et majorées.

**Statistiques** affiche la valeur connue par devise, les références sans prix, les projets en cours et les cartes fabriquées nettes des annulations. La période filtre les flux et les dépenses. Les dépenses cumulent réceptions chiffrées et factures datées. Évitez de comptabiliser le même paiement des deux côtés. L’évolution représente le solde physique en fin de mois avec mouvement, corbeille incluse. Les transferts sont exclus.

Dans **PCB**, choisissez Statique ou Animé et inversez éventuellement le sens du courant. Le tracé, les couleurs et la position des composants sont illustratifs. La vue ne lit aucun réseau électrique réel et ne prédit ni courant ni comportement physique. Elle est désactivée au départ.

## Sauvegarder et restaurer

Hors démo, utilisez **Paramètres**. Les sauvegardes automatiques sont désactivées au départ. Choisissez le démarrage, la fermeture normale et/ou un intervalle de 1 à 43 200 minutes. Zéro désactive la périodicité. Les archives se trouvent dans le sous-dossier `sauvegardes` du profil local de L’Atelier. La rotation conserve 1 à 100 archives automatiques, sept par défaut. Elle laisse les copies de migration et les sauvegardes manuelles séparées. La dernière réussite indique la date et l’empreinte SHA-256.

**Sauvegarder maintenant** crée une archive locale tar.gz. **Restaurer une archive** remplace les données après confirmation et contrôle sur copie. L’ancienne base est conservée à côté du fichier actif. Utilisez seulement vos propres archives de confiance. Aucune synchronisation distante n’est effectuée.

## Raccourcis

| Touches | Action |
| --- | --- |
| Ctrl K | Recherche globale |
| Ctrl N | Nouvelle fiche |
| Ctrl M | Ajuster la fiche sélectionnée dans Inventaire |
| Ctrl J | Achats |
| Ctrl B | Corbeille |
| Ctrl S | Sauvegarde manuelle hors démo |
| Ctrl G | Démarrer le montage dans la fiche projet |
| Ctrl → | Groupe suivant sans validation |
| Ctrl ← | Groupe précédent |

Les raccourcis sont suspendus dans les dialogues et pendant la saisie, sauf la recherche globale hors dialogue.

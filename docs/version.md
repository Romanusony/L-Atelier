# L’Atelier 1.3.0 · Achats et montage à l’établi

Installateur Windows x64 · Atelier-1.3.0-x64.exe

Le Registre compact ajoute les achats locaux, les alertes par projet en cours, le nombre de cartes réalisables et la simulation des réceptions. Les lots partiels et le montage guidé enregistrent les consommations après confirmation. La clôture conserve les documents et un bilan du projet.

Le plan gère plusieurs cases par référence. Les étiquettes QR, la douchette en mode clavier, les kits, les mesures électriques, la documentation technique, les statistiques, les équivalences et la revue des doublons fonctionnent hors ligne. La vue du courant est illustrative. Le mode sombre est renforcé. Les raccourcis figurent dans Paramètres.

Sauvegardez la base avant la mise à jour. La migration 010 crée une copie avant chaque changement de schéma sur une base existante. La 1.2.1 ne peut pas ouvrir le schéma 010. Les sauvegardes périodiques, de démarrage et de fermeture sont à activer dans Paramètres. Aucun envoi automatique des données.

# L’Atelier 1.2.1 · Fiches projets et budget

Installateur Windows x64 · Atelier-1.2.1-x64.exe

Fiches projets avec statut et avancement. Le total additionne les composants en montage manuel, les coûts JLCPCB et les éventuels frais divers. Les anciennes factures JLCPCB ne masquent plus les pièces manuelles.

# L’Atelier 1.2.0 · Quantités par carte et actions compactes

Installateur Windows x64 · Atelier-1.2.0-x64.exe

La nomenclature et les imports indiquent les quantités pour une carte. Les besoins, réservations et prix prévisionnels suivent le nombre de cartes. Les frais et factures restent ceux du lot. Les projets existants à plusieurs cartes conservent leurs totaux jusqu’à confirmation ou correction de chaque ligne. Les champs vides des actions se masquent après la saisie.

Le schéma 009 nécessite cette version. Sauvegardez vos données avant la mise à jour.

# L’Atelier 1.1.2 · Total du projet

Installateur Windows x64 · Atelier-1.1.2-x64.exe

Le total affiche les composants montés, les frais et les factures par devise. Les prix spécifiques du projet sont prioritaires. Les factures peuvent couvrir uniquement les composants posés par JLCPCB. Les prix manquants sont signalés.

# L’Atelier 1.1.1 · Illustrations des composants

Installateur Windows x64 · Atelier-1.1.1-x64.exe

Les résistances traversantes affichent leurs anneaux de valeur même si la tolérance est inconnue. Un point d’interrogation marque la donnée manquante. Les résistances CMS gardent leur marquage.

Les connecteurs JST XH, PH, SH, GH, VH et RCY disposent de dessins selon la série, le nombre de contacts et le genre. Choisissez la série depuis l’ajout rapide ou la fiche. Les références courantes et certaines empreintes KiCad sont reconnues directement. Les dessins sont schématiques et ne remplacent pas un plan coté.

# L’Atelier 1.1.0 · Registre

Installateur Windows x64 · Atelier-1.1.0-x64.exe

## Nouveautés
L’Atelier enregistre les actions, dépenses, documents et choix de montage dans la base locale. La migration 008 crée une copie avant la mise à niveau d’une base versionnée. Conservez une sauvegarde séparée avant installation. La version 1.0.0 ne peut pas ouvrir le nouveau schéma.

## Améliorations de l’interface
La fenêtre reprend les couleurs du Registre, avec des champs, menus et cartes arrondis. Deux raccourcis redondants vers les rangements ont été retirés. Les cases et les filtres restent disponibles.

## Illustrations des composants
Les LED traversantes et CMS reprennent la couleur saisie, y compris le mode RGB. Les condensateurs polarisés connus portent un repère. Les photos personnalisées restent prioritaires.

## Codes couleur des résistances
La valeur, la tolérance et le coefficient de température pilotent les trois à six bandes. Un code incomplet ou non représentable ne produit pas d’anneaux fictifs. Le marquage CMS peut être saisi explicitement.

## Corrections des imports
Les CSV d’inventaire et de nomenclature acceptent les virgules, points-virgules et tabulations, avec aperçu et correction des colonnes. Les fichiers UTF-8, Windows-1252 et UTF-16 avec marque d’ordre des octets sont pris en charge. La page PCB distingue la fabrication, la nomenclature et le placement. Elle vérifie les couches Gerber et les ZIP classiques non chiffrés, stockés ou compressés par Deflate.

## Gestion des projets
Les actions et sous-actions se modifient sur place. Déplacez-les avec les flèches ou par glisser-déposer. Le menu de chaque sous-action permet de changer de parent. La progression compte les cases cochées.

## Gestion des composants
Confirmez la compatibilité des références avant de sélectionner leur montage JLCPCB. Le dossier local sépare la nomenclature générale de la BOM JLCPCB et du CPL filtré. Renseignez les repères PCB pour produire le dossier de pose. Les originaux restent consultables dans le projet.

## Facturation et coûts
Ajoutez les PDF, vérifiez les données proposées et sélectionnez les postes entièrement couverts. Les lignes cochées sont exclues des estimations. Les montants sont calculés séparément par devise, jusqu’à six décimales. Le tarif du projet peut remplacer celui de l’inventaire, sans le modifier.

## Réservations automatiques
Les lignes de montage manuel réservent les pièces disponibles. Les manques restent visibles et les quantités modifiables. Retirer une ligne ou confier le montage à JLCPCB libère les pièces. Seule la confirmation de l’assemblage ou de la fin du projet débite le stock.

## Corrections diverses
Les numéros de facture et les PDF identiques sont contrôlés dans chaque projet. Les archives incompatibles et les repères de placement incomplets produisent un message en français. Aucune transmission automatique au fabricant.

# Architecture proposée

Electron héberge une seule fenêtre React en TypeScript. Le choix privilégie les composants réutilisables et les outils Windows connus. Le coût mémoire de Chromium impose de mesurer démarrage, RAM et recherche sur portable modeste avant livraison.

| Dossier | Responsabilité prévue |
| --- | --- |
| src/renderer | Navigation française, thèmes, tableaux paginés, modules chargés à la demande |
| src/preload | Pont typé minimal, isolation de contexte, aucun accès Node dans la page |
| src/main | Validation des demandes et de leur origine, fichiers et fenêtres |
| src/main/db | Migrations SQLite numérotées, requêtes paramétrées, travail lourd dans un worker |
| src/domain | Stock, BOM, coût et calculateurs purs avec unités, formules et limites |
| src/adapters | CSV, sauvegardes, catalogue facultatif |
| tests | Tests hors ligne sur données fictives |

Le premier client Electron utilise src/main/store.mjs et une table primary_bin pour associer chaque référence à une case, même à quantité nulle. Le worker, la pagination et les emplacements multiples restent à développer. Dans le profil utilisateur Electron, séparer atelier.sqlite, les pièces jointes gérées et le cache catalogue remplaçable. Aucune ressource distante au démarrage.

## Flux

- Une référence peut occuper plusieurs cases. Le stock réel est la somme des mouvements. Alerte si quantité ≤ seuil. Corriger par contre-écriture et remplacement dans une même transaction. Interdire INSERT OR REPLACE sur le journal et activer les clés étrangères à chaque ouverture.
- Une BOM décrit un exemplaire. Les lignes sans correspondance restent à rapprocher. La vue needs compare un projet seul, sans réservation. Avant consommation, afficher les cases, demander validation, relire les soldes sous BEGIN IMMEDIATE et tout annuler au premier échec. Identifiant unique par ligne pour les doubles clics.
- CSV en zone temporaire avec aperçu, association des colonnes et erreurs par ligne. Tester séparateurs, décimales, doublons, exports protégés contre les formules et variantes KiCad, Proteus et EasyEDA.
- Montants en millionièmes d’unité monétaire. Séparer les devises, signaler les prix inconnus. Prévoir des lignes d’achat manuelles ou issues de manques et une réception liée aux mouvements, sans commande.
- Sauvegarde prévue par copie SQLite cohérente avec écritures suspendues, pièces jointes et manifeste versionné. Restaurer en zone temporaire, contrôler intégrité, chemins et références, conserver une copie de retour avant remplacement. Tester coupures et restauration sur profil vierge.

## Implémentation 003

Les tables project et bom sont étendues sans effacer les lignes existantes. Avant de migrer une base versionnée antérieure à 003, VACUUM INTO produit une copie cohérente horodatée à côté du fichier original. Si la copie échoue, l’ouverture est interrompue. Une version future est refusée.

Les actions de projet relisent la révision sous BEGIN IMMEDIATE. La vue available décompte les réservations de tous les projets. Deux déclencheurs empêchent une sortie manuelle ou une mise en corbeille qui les invaliderait. Une réservation porte sur la BOM entière pour un exemplaire. Un assemblage produit une clé de lot et un mouvement par ligne. Le lot verrouille la BOM jusqu’à une annulation par contre-écritures. Restaurer au préalable toute fiche concernée qui serait en corbeille.

Les images sont intégrées à la base du profil, limitées à 1 Mo dans le formulaire. Le catalogue importé est conservé dans la table offer de la même base. La source SQLite externe reste en lecture seule. La recherche locale utilise l’instantané en mémoire. Pour des volumes importants, déplacer la recherche vers des requêtes paginées et un worker. Les échanges de mise à jour et l’ouverture de liens passent par le processus principal. Voir [Windows](windows.md).

## Migration 004 et édition des fiches

Avant de changer de version de schéma, la base versionnée est copiée par VACUUM INTO à côté du fichier actif. Le journal conserve le nom disponible à la migration pour les mouvements antérieurs, puis celui de chaque nouvelle écriture. Les libellés historiques sont immuables. Après migration, la version 0.0.1 ne peut plus ouvrir la base 004. Pour un retour, préserver les données récentes et utiliser une copie antérieure adaptée dans un profil séparé.

L’édition contrôle les informations initialement affichées sous transaction. Un changement de référence LCSC ou fabricant est bloqué si le composant figure dans une BOM. Modifier le prix de la fiche ne recalcule pas les lignes déjà enregistrées. Les quantités, réservations et emplacements restent séparés de l’édition descriptive.

## Composants et migration 005

La version de développement copie la base avant migration. Le lecteur 0.0.2 ne peut pas rouvrir le schéma 005. Utiliser uniquement la démo pour les essais. Les anciens noms de catégories restent en base. Les catégories libres sont reprises et leur suppression reclasse les fiches dans Autres, corbeille comprise.

Une adresse entièrement vide représente « Non rangé ». Elle est exclue des suggestions et correspond à location=null dans le filtre. Pour déplacer une fiche, envoyer les trois champs box, drawer et slot dans edit, vides pour retirer la case. Les omettre ensemble pour conserver la case. Une paire de mouvements déplace le solde dans la même transaction. Une annulation d’assemblage crédite la case initiale puis transfère les pièces restituées dans la case actuelle.

Les formulaires utilisent les définitions de components.mjs et partImage dans illustrations.mjs. Le champ photo accepte une image locale réencodée par importPhoto, null pour un retrait. Les actions category-add, category-edit et category-remove utilisent name, previous (nom initial) et image facultative. Les images restent dans SQLite. Le rendu React utilise la vue C par emplacement avec bascule vers la galerie B. Les [maquettes initiales](maquettes/composants.html) restent consultables hors ligne.

## Schéma 010 et Registre compact

- Les changements 001 à 009 restent inchangés. Chaque étape d’une migration de base versionnée sur disque commence par une copie VACUUM INTO. Les tables supplémentaires conservent les commandes, les lots et leurs mouvements, la progression et le journal guidés, les bilans, les kits, les mesures, les documents et les décisions de revue.
- Le journal immuable par emplacement reste la source des quantités. La vue bin_stock regroupe les soldes positifs. primary_bin désigne le point d’entrée habituel. Le total held de la vue available inclut les kits préparés et les réservations de nomenclature. Les quantités à réserver sont diminuées du nombre de cartes validées multiplié par la quantité unitaire.
- La confirmation d’un lot crée une ligne lot_item par mouvement, y compris si plusieurs cases sont nécessaires. Une annulation n’efface aucune sortie. Les commandes et les lots sont relus dans la transaction avant validation. Les guides conservent le curseur et les groupes posés sans débit intermédiaire.
- Les projections de capacity.mjs reproduisent l’ordre des lignes de planning.mjs sans écrire en base. Les besoins d’achats utilisent les projets en cours et tiennent compte des projets prévus ou en pause déjà prioritaires dans cet ordre. Les réservations ne sont pas réordonnées par priorité visuelle.
- Le pont isolé conserve les contrôles d’origine. Les fichiers restent dans SQLite. Les documents techniques sont lus par identifiant et vérifiés avant export. Les sauvegardes et restaurations sont sérialisées. La copie SQLite et l’archive relue sont contrôlées avant rotation. Les préférences sont locales. Le PDF, les photos et le CSV sont traités sans serveur externe.
- QR 1-L et diagramme SVG sont générés localement. Les codes texte restent saisissables. La vue illustrative ne lit pas la connectivité du circuit.

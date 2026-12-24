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

# Journal des modifications

## 1.3.0 · Achats et montage à l’établi

- Besoins groupés, marge, historique des prix, réception transactionnelle, alertes ciblées et simulation des cartes réalisables.
- Montage guidé avec reprise, lots partiels réversibles, bilan et réouverture des projets.
- QR locaux, douchette clavier, inventaire physique, plan multi-emplacement, kits et statistiques.
- Mesures et documents techniques locaux, revue des doublons, équivalences soumises à confirmation et tracé PCB illustratif.
- Sauvegardes automatiques facultatives, contrôles d’intégrité et migration 010 précédée d’une copie à chaque étape. Contraste sombre amélioré et neuf raccourcis. [Guide](docs/atelier.md).

## 1.2.1 · Fiches projets et budget

Fiches projets avec statut et avancement. Le total additionne les composants en montage manuel, les coûts JLCPCB et les éventuels frais divers. Les anciennes factures JLCPCB ne masquent plus les pièces manuelles.

## 1.2.0 · Quantités par carte et actions compactes

Prix prévisionnel, besoins et réservations du lot dès la préparation. Détails des actions à la demande.

## 1.1.2 · Prix du projet

Total actualisé pendant la saisie, prix de catalogue et couverture partielle des composants par les factures JLCPCB.

## 1.1.1 · Illustrations

Anneaux visibles sans tolérance connue et connecteurs JST adaptés à la série et au nombre de contacts.

## 1.1.0 · Registre

Projets modifiables, réservations automatiques, montage JLCPCB, tarifs précis, PDF et illustrations dynamiques. [Notes détaillées](docs/version.md).

## 1.0.0 · Registre · 24 décembre 2026

Version Windows préparée localement. Aucune diffusion.

### Inventaire

- Ajout rapide depuis l’accueil et fiche complète avec nom facultatif. Les caractéristiques utiles dépendent des 22 catégories intégrées. Les catégories libres restent disponibles.
- Valeurs en unités SI, aperçu pendant la saisie, noms générés, proposition de complément de stock. La casse des préfixes est significative. Une capacité sans unité nécessite une correction.
- Tableau à colonnes réglables, galerie et regroupement par emplacement. Tri numérique par grandeur, filtres de plage inclusifs ou stricts, recherche globale par Ctrl K. Pagination par 60 et lecture des photos à la demande.
- Création de cases, déplacement de fiches, étiquettes imprimables, ajustement du total et accès aux réservations de nomenclature.

### Projets et outils

- Tâches et avancement, comparaison de la nomenclature avec les quantités disponibles, protection contre la double consommation.
- Fiche PCB liée au projet, pièces jointes Gerber, fichiers de placement et BOM. Préparation d’un dossier local, sans achat ni transfert externe. Les fichiers sont copiés sans validation de la conception électronique.
- Loi d’Ohm et puissance, LED et série E12, pont diviseur, réseaux de résistances ou condensateurs, anneaux à quatre ou cinq bandes et conversion d’unités.
- Accueil personnalisable et thèmes clair et sombre.

### Données

- Migration SQLite 007 avec copie préalable des bases versionnées. Les textes et les identifiants sont conservés. Une ancienne valeur ambiguë reste sans valeur numérique. La date du premier mouvement sert de repère pour les anciennes fiches quand elle existe.
- Archive complète de la base, photos et documents intégrés. Restauration contrôlée sur copie avec conservation de la base remplacée.
- Import CSV transactionnel et export des fiches actives. Les projets, les pièces jointes, le journal et les réservations nécessitent l’archive complète.
- Mises à jour manuelles par défaut. L’activation des mises à jour automatiques autorise la vérification, le téléchargement et l’installation à la fermeture.

### Compatibilité

Le lecteur 0.0.4 ne peut pas ouvrir le schéma 007. Pour revenir en arrière, conserver la base récente et travailler sur une copie de la sauvegarde créée avant migration. Les modifications postérieures ne figurent pas dans cette ancienne copie.

# L’Atelier

Première version de développement Windows. La [direction D](docs/maquettes/D1.png) combine la navigation et la fiche de B avec les couleurs de C. [Tableau de bord](docs/maquettes/D0.png) · [Pistes initiales](docs/maquettes/index.html).

Avec Node.js 24 ou 26 et npm, exécuter `npm ci` après clonage puis `npm run demo` pour ouvrir des exemples temporaires. Electron télécharge son moteur au premier lancement. Ensuite les fonctions disponibles sont locales.

- `npm start` compile et lance la base personnelle vide au départ, dans le profil utilisateur Electron.
- `npm run build` vérifie TypeScript et compile le rendu React.
- `npm test` teste SQLite sur données fictives.

Dans Inventaire, sélectionner une référence puis « Supprimer la fiche » et confirmer. La corbeille permet de restaurer la quantité et l’emplacement. Le journal reste intact. Pour retirer quelques pièces seulement, utiliser « Ajuster le stock » puis « Sortie ».

Une case par référence. Copie automatique avant migration de la base versionnée. La restauration générale reste manuelle. Privilégier la démo pour les essais. Sous PowerShell, utiliser `npm.cmd run demo` si les scripts PowerShell sont désactivés.

Projets permet de créer une BOM, de réserver, de libérer et d’assembler après confirmation. Catalogue composants importe des offres autorisées hors ligne. Voir les [formats CSV et SQLite](docs/catalogue.md). Paramètres regroupe les mises à jour publiques de la version installée.

`npm.cmd run release:prepare` teste puis prépare l’installateur NSIS et les fichiers de mise à jour dans release, sans publication. Lire la [procédure Windows et signature](docs/windows.md) avant diffusion.

[Architecture](docs/architecture.md) · [Étude JLCPCB](docs/catalogue.md) · [Suivi](SUIVI.md)

Depuis la 0.0.2, Inventaire > Modifier la fiche permet de corriger les informations, le prix et le seuil. À partir de la 0.0.3, Paramètres > Mises à jour permet de désactiver ou réactiver les mises à jour automatiques depuis GitHub, sans jeton. Pour passer depuis une 0.0.2 sans accès configuré, installer la 0.0.3 une première fois manuellement, sans désinstaller l’ancienne version. Une copie de la base est créée avant migration. Pour préparer une nouvelle archive locale sans changer le dossier de diffusion, utiliser `npm.cmd run release:local` après incrément de version.

## Inventaire des composants

La vue **Par emplacement** présente les composants non rangés en premier. **Galerie** conserve la sélection et les filtres. Le tri s’applique dans chaque groupe ou à toute la galerie. Utilisez **Modifier la fiche** pour rechercher une case, en saisir une nouvelle ou retirer l’emplacement. **Ajuster le stock** enregistre les entrées et sorties.

Seul le nom est indispensable pour créer une fiche. Les photos PNG, JPEG ou WebP de 12 Mo maximum sont réduites à 768 pixels et stockées hors ligne. **Gérer les catégories** permet de personnaliser une catégorie et son image. Supprimer une catégorie personnelle transfère ses composants dans Autres.

La 0.0.3 crée une copie avant migration au schéma 005. La version installée 0.0.2 ne sait pas lire cette nouvelle base. Pour essayer les deux vues sans toucher aux données personnelles, utilisez `npm.cmd run demo`. Le parcours automatisé `npm.cmd run test:electron` utilise uniquement des données fictives.

La catégorie **Stripboard** permet de noter la longueur, la largeur et le pas des trous en millimètres, ainsi que le type de pistes de la plaque à souder. Toutes ces caractéristiques sont facultatives.

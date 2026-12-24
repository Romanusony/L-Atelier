# L’Atelier

Première version de développement Windows. La [direction D](docs/maquettes/D1.png) combine la navigation et la fiche de B avec les couleurs de C. [Tableau de bord](docs/maquettes/D0.png) · [Pistes initiales](docs/maquettes/index.html).

Avec Node.js 24 ou 26 et npm, exécuter `npm ci` après clonage puis `npm run demo` pour ouvrir des exemples temporaires. Electron télécharge son moteur au premier lancement. Ensuite les fonctions disponibles sont locales.

- `npm start` compile et lance la base personnelle vide au départ, dans le profil utilisateur Electron.
- `npm run build` vérifie TypeScript et compile le rendu React.
- `npm test` teste SQLite sur données fictives.

Dans Inventaire, sélectionner une référence puis « Supprimer la fiche » et confirmer. La corbeille permet de restaurer la quantité et l’emplacement. Le journal reste intact. Pour retirer quelques pièces seulement, utiliser « Ajuster le stock » puis « Sortie ».

Une case par référence. Copie automatique avant migration de la base versionnée. La restauration générale reste manuelle. Privilégier la démo pour les essais. Sous PowerShell, utiliser `npm.cmd run demo` si les scripts PowerShell sont désactivés.

Projets permet de créer une BOM, de réserver, de libérer et d’assembler après confirmation. Catalogue composants importe des offres autorisées hors ligne. Voir les [formats CSV et SQLite](docs/catalogue.md). Paramètres regroupe les mises à jour privées de la version installée.

`npm.cmd run release:prepare` teste puis prépare l’installateur NSIS et les fichiers de mise à jour dans release, sans publication. Lire la [procédure Windows et signature](docs/windows.md) avant diffusion.

[Architecture](docs/architecture.md) · [Étude JLCPCB](docs/catalogue.md) · [Suivi](SUIVI.md)

Depuis la 0.0.2, Inventaire > Modifier la fiche permet de corriger les informations, le prix et le seuil. Paramètres > Mises à jour permet de gérer un accès privé facultatif dans l’application Windows. Une copie de la base est créée avant migration. Pour préparer une nouvelle archive locale sans changer le dossier de diffusion, utiliser `npm.cmd run release:local` après incrément de version.

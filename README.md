# L’Atelier

Première version de développement Windows. La [direction D](docs/maquettes/D1.png) combine la navigation et la fiche de B avec les couleurs de C. [Tableau de bord](docs/maquettes/D0.png) · [Pistes initiales](docs/maquettes/index.html).

Avec Node.js 24 ou 26 et npm, exécuter `npm ci` après clonage puis `npm run demo` pour ouvrir des exemples temporaires. Electron télécharge son moteur au premier lancement. Ensuite les fonctions disponibles sont locales.

- `npm start` compile et lance la base personnelle vide au départ, dans le profil utilisateur Electron.
- `npm run build` vérifie TypeScript et compile le rendu React.
- `npm test` teste SQLite sur données fictives.

Dans Inventaire, sélectionner une référence puis « Supprimer la fiche » et confirmer. La corbeille permet de restaurer la quantité et l’emplacement. Le journal reste intact. Pour retirer quelques pièces seulement, utiliser « Ajuster le stock » puis « Sortie ».

Une case par référence dans cette version. Sauvegarde intégrée et installateur encore à venir. Privilégier la démo pour les essais. Sous PowerShell, utiliser `npm.cmd run demo` si les scripts PowerShell sont désactivés.

[Architecture](docs/architecture.md) · [Étude JLCPCB](docs/catalogue.md) · [Suivi](SUIVI.md)

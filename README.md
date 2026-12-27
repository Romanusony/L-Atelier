# L’Atelier

Version Windows 1.3.0 · [Journal des modifications](CHANGELOG.md) · [Interface Registre et trois autres propositions](docs/maquettes/v1.html#D).

[Guide des nouveaux écrans](docs/atelier.md) · [Maquette retenue A](docs/maquettes/integration.html)

Pour préparer une série, créez un projet « En cours », renseignez les quantités par carte puis consultez **Achats**. Le montage guidé et les lots partiels apparaissent dans la fiche projet. **Kits**, **Rangements** et **Statistiques** sont accessibles depuis la navigation. Les QR, mesures, documents et propositions d’équivalence se trouvent dans les fiches d’inventaire. Les sauvegardes automatiques sont facultatives et locales.

Depuis l’accueil, choisissez Résistances, entrez `4k7`, vérifiez l’aperçu et renseignez la quantité. Le nom et le rangement sont facultatifs. Essayez aussi `0.1uF` pour 100 nF. Laissez l’unité sur Auto si vous tapez le préfixe. Dans Inventaire, choisissez la catégorie puis ouvrez les filtres techniques pour rechercher entre deux valeurs. Ctrl K ouvre la recherche globale.

Dans Paramètres, choisissez le thème et exportez une archive complète. Le CSV d’inventaire contient les fiches actives, sans les images, réservations ni mouvements. Exemple fictif au format UTF-8 avec séparateur point-virgule.

```csv
categorie;valeur;quantite;montage;boitier
Résistances;4k7;50;tht;Axial
Condensateurs;100n;80;smd;0805
```

Le schéma 010 nécessite la version 1.3.0. Avant la première ouverture, sauvegardez votre base dans l’ancienne version. Une copie supplémentaire est créée automatiquement avant la migration. Les mises à jour automatiques sont désactivées par défaut.

Avec Node.js 24 ou 26 et npm, exécuter `npm ci` après clonage puis `npm run demo` pour ouvrir des exemples temporaires. Electron télécharge son moteur au premier lancement. Ensuite les fonctions disponibles sont locales.

- `npm start` compile et lance la base personnelle vide au départ, dans le profil utilisateur Electron.
- `npm run build` vérifie TypeScript et compile le rendu React.
- `npm test` teste SQLite sur données fictives.

Dans Inventaire, sélectionner une référence puis « Supprimer la fiche » et confirmer. La corbeille permet de restaurer la quantité et l’emplacement. Le journal reste intact. Pour retirer quelques pièces seulement, utiliser « Ajuster le stock » puis « Sortie ».

Une case principale et des quantités répartissables entre plusieurs cases. Copie automatique avant migration de la base versionnée. La restauration se fait depuis Paramètres, hors démo. Privilégier la démo pour les essais. Sous PowerShell, utiliser `npm.cmd run demo` si les scripts PowerShell sont désactivés.

Les réservations suivent automatiquement les lignes de montage manuel. Consultez les [notes de version](docs/version.md) pour les imports, les factures et les exports de fabrication. Catalogue composants importe des offres autorisées hors ligne. Voir les [formats CSV et SQLite](docs/catalogue.md). Paramètres regroupe les mises à jour publiques de la version installée.

`npm.cmd run release:prepare` teste puis prépare l’installateur NSIS et les fichiers de mise à jour dans release, sans publication. Lire la [procédure Windows et signature](docs/windows.md) avant diffusion.

[Architecture](docs/architecture.md) · [Étude JLCPCB](docs/catalogue.md) · [Suivi](SUIVI.md)

Depuis la 0.0.2, Inventaire > Modifier la fiche permet de corriger les informations, le prix et le seuil. À partir de la 0.0.3, Paramètres > Mises à jour permet de désactiver ou réactiver les mises à jour automatiques depuis GitHub, sans jeton. Pour passer depuis une 0.0.2 sans accès configuré, installer la 0.0.3 une première fois manuellement, sans désinstaller l’ancienne version. Une copie de la base est créée avant migration. Pour préparer une nouvelle archive locale sans changer le dossier de diffusion, utiliser `npm.cmd run release:local` après incrément de version.

## Inventaire des composants

La vue **Par emplacement** présente les composants non rangés en premier. **Galerie** conserve la sélection et les filtres. Le tri s’applique dans chaque groupe ou à toute la galerie. Utilisez **Modifier la fiche** pour rechercher une case, en saisir une nouvelle ou retirer l’emplacement. **Ajuster le stock** enregistre les entrées et sorties.

Une valeur, une référence ou un nom permet d’identifier la fiche. Les photos PNG, JPEG ou WebP de 12 Mo maximum sont réduites à 768 pixels et stockées hors ligne. **Gérer les catégories** permet de personnaliser une catégorie et son image. Supprimer une catégorie personnelle transfère ses composants dans Autres.

Les tests Electron utilisent des exemples fictifs. Lancer `npm.cmd run test:electron` pour les fonctions historiques, `npm.cmd run test:electron -- --v1` pour Registre et `npm.cmd run test:persistence` pour la restauration et la réouverture. Après compilation, `npm.cmd run test:workshop` vérifie les nouveaux écrans sans réseau. `npm.cmd run test:migration` utilise le paquet local 1.2.1 et un profil fictif.

La catégorie **Stripboard** permet de noter la longueur, la largeur et le pas des trous en millimètres, ainsi que le type de pistes de la plaque à souder. Toutes ces caractéristiques sont facultatives.

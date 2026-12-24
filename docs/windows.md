# Versions Windows x64

## Archives locales

Chaque version possède son répertoire indépendant, par exemple `release/v0.0.1/`, avec l’installateur, le manifeste, la carte de blocs et le dossier win-unpacked. Une nouvelle compilation refuse d’écraser un dossier existant. Avant de construire la version suivante, augmenter la version npm. Si une construction a été interrompue, examiner et mettre de côté le répertoire incomplet avant de relancer.

Le dossier `release/mise-a-jour/` contient uniquement les trois fichiers à joindre à la Release privée. La commande `npm.cmd run release:update` régénère ce dossier depuis la version de package.json, sans reconstruire ni modifier les archives. Elle vérifie les empreintes, refuse un retour de version et conserve l’ancien dossier sous .secours-* lors du remplacement. Les fichiers sont copiés indépendamment. Ce dossier sert à préparer la diffusion. Les clients installés consultent GitHub et partagent le même profil Windows entre les mises à niveau.

## Construire en local

Utiliser Node 24 ou 26, npm et Windows x64. Fermer les instances de développement avant une réinstallation des dépendances. Sur un nouveau poste, `npm.cmd ci` et la première construction peuvent télécharger Electron et les outils NSIS. Prévoir l’accord requis pour ces transferts. Le générateur réutilise le moteur Windows x64 installé lorsqu’il est disponible.

- `npm.cmd test` exécute les tests Node et SQLite.
- `npm.cmd run test:electron` compile et effectue un parcours fictif en mémoire dans un profil temporaire.
- `npm.cmd run test:update` sert un manifeste et quelques octets de texte sur la boucle locale. Le vrai moteur NSIS doit atteindre l’état prêt. Le script interdit l’installation.
- `npm.cmd run release:local` compile, construit et vérifie uniquement l’archive de la nouvelle version. Le dossier mise-a-jour reste inchangé.
- `npm.cmd run dist:win` construit cette archive puis actualise également mise-a-jour. Après une construction locale déjà réussie, utiliser directement `npm.cmd run release:update` pour préparer la diffusion sans reconstruire.
- `npm.cmd run release:prepare` teste, compile, construit et contrôle la version, les notes, le SHA-512 et la présence du fichier de blocs. Le dossier release est ignoré par Git.

Le choix [NSIS](https://www.electron.build/docs/nsis/) permet à [electron-updater](https://www.electron.build/docs/features/auto-update/) de gérer l’installation par utilisateur. Garder stables l’identifiant fr.atelier.electronique, le nom du paquet et le profil utilisateur. La base atelier.sqlite, les images incorporées, le catalogue, les sauvegardes et les préférences du profil restent hors du répertoire d’installation. Une désinstallation NSIS est configurée pour conserver les données. Ne jamais placer de documents personnels dans le répertoire de programme remplacé à chaque mise à jour.

## Signature

Sans certificat, le résultat sert aux essais locaux. Avant diffusion, utiliser un certificat Authenticode autorisé et un environnement de signature protégé. Configurer ATELIER_PUBLISHER avec le nom exact de l’éditeur du certificat, WIN_CSC_LINK et WIN_CSC_KEY_PASSWORD via un coffre externe. Dans Actions, utiliser une variable pour le nom et les secrets du dépôt pour le certificat encodé et son mot de passe, uniquement sur des tags protégés et du code approuvé. Ne jamais placer ces valeurs dans le code ou les fichiers du projet. Si l’éditeur est défini, la construction exige la signature. Vérifier le statut Valid et l’identité avec Get-AuthenticodeSignature sur l’application et l’installateur. Contrôler publisherName dans resources/app-update.yml de la version installée.

Déployer la première version signée par un canal de confiance. Une installation sans éditeur configuré ne vérifie pas l’identité du signataire. Le SHA-512 est comparé au manifeste après téléchargement puis avant lancement. Une empreinte seule ne protège pas contre le remplacement simultané du manifeste et de l’exécutable.

## Préparer puis publier avec accord

1. Mettre à jour docs/version.md, intégré à latest.yml. Choisir une version stable supérieure avec `npm.cmd version 0.1.0 --no-git-tag-version` par exemple. Tester et examiner le diff, y compris les fichiers nouveaux, le verrou npm et le workflow. Valider le commit local.
2. Avant chaque synchronisation, vérifier que `gh repo view Romanusony/L-Atelier --json visibility` indique PRIVATE et que la destination origin est correcte. Arrêter si la visibilité est inconnue. Après accord explicite seulement, créer le tag correspondant, par exemple `git tag v0.1.0`, puis envoyer le commit et le tag approuvés.
3. Le workflow windows.yml se limite à un dépôt privé et prépare une archive Actions en lecture seule. La version du tag doit correspondre au paquet. Extraire l’archive, vérifier le manifeste, les signatures et faire un essai sur profil Windows de test. Vérifier une montée de version réelle avec deux versions signées et des données fictives, dont une réservation et une image.
4. Après accord de publication, vérifier à nouveau la visibilité. Dans Releases, préparer un brouillon sur le tag, copier les notes et joindre séparément Atelier-0.1.0-x64.exe, Atelier-0.1.0-x64.exe.blockmap et latest.yml issus de la même construction. Adapter les noms à la version. Publier comme dernière version stable. Le workflow ne crée aucune Release.
5. Sur le poste autorisé, ouvrir Paramètres puis Mises à jour et vérifier. Confirmer le téléchargement puis l’installation. Vérifier la version après redémarrage, la base, les réservations et le journal. En cas d’échec, vérifier l’accès et relancer la vérification pour un nouveau téléchargement complet.

## Accès aux Releases privées

Pour un poste personnel, utiliser un jeton GitHub individuel à durée limitée, restreint à ce seul dépôt et à [Contents en lecture](https://docs.github.com/en/rest/releases/releases#get-the-latest-release). Ce droit donne aussi accès au code. À partir de la version 0.0.2 installée, ouvrir Paramètres > Mises à jour > Configurer l’accès. Saisir un jeton à granularité fine dans le champ masqué. Le formulaire est vidé à l’envoi. Le processus principal protège la valeur avec [safeStorage d’Electron](https://www.electronjs.org/docs/latest/api/safe-storage) et la conserve dans acces-releases.bin dans le profil Windows, séparément de la base. Si le chiffrement est indisponible, l’enregistrement échoue. La valeur enregistrée ne revient jamais à l’interface. Les applications exécutées sous le même compte Windows restent dans le périmètre de confiance. L’accès peut être remplacé ou oublié sur le poste, une révocation complète se fait dans GitHub. Si le contrôle réseau échoue, vérifier les droits et l’expiration, puis remplacer l’accès au besoin.

Le lancement avec ATELIER_GITHUB_TOKEN reste prioritaire et désactive la configuration par formulaire. Utiliser uniquement une variable temporaire fournie par un lanceur de confiance. Éviter les variables permanentes, les arguments, les journaux et les fichiers .env. Aucun secret n’est embarqué dans le paquet. Pour des postes sans droit de lecture du code, prévoir un relais authentifié côté serveur avec GitHub App avant déploiement.

Sans accès, en démo ou en développement, aucune requête de mise à jour. Avec accès, vérification à l’ouverture puis toutes les 12 heures. Le report ferme la notification et laisse la version accessible dans Paramètres. Fermer l’application ne déclenche aucune installation automatique. Les erreurs sont affichées dans Paramètres. Les notes viennent du manifeste, une modification ultérieure du texte GitHub ne les change pas.

## Activation du workflow

Le compte de publication ne dispose actuellement pas du droit workflow. Le modèle complet est conservé dans `docs/windows.yml`. Pour activer les constructions sur les prochains tags, un compte autorisé doit placer ce fichier dans `.github/workflows/windows.yml` et valider ce changement sur main avant de pousser le tag. D’ici là, préparer les trois fichiers localement avec `npm.cmd run release:prepare` et les publier depuis `release/mise-a-jour`.

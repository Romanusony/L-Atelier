# Versions Windows x64

## Archives locales

Chaque version possède son répertoire indépendant, par exemple `release/v0.0.1/`, avec l’installateur, le manifeste, la carte de blocs et le dossier win-unpacked. Une nouvelle compilation refuse d’écraser un dossier existant. Avant de construire la version suivante, augmenter la version npm. Si une construction a été interrompue, examiner et mettre de côté le répertoire incomplet avant de relancer.

Le dossier `release/mise-a-jour/` contient uniquement les trois fichiers à joindre à la version GitHub. La commande `npm.cmd run release:update` régénère ce dossier depuis la version de package.json, sans reconstruire ni modifier les archives. Elle vérifie les empreintes, refuse un retour de version et conserve l’ancien dossier sous .secours-* lors du remplacement. Les fichiers sont copiés indépendamment. Ce dossier sert à préparer la diffusion. Les clients installés consultent GitHub et partagent le même profil Windows entre les mises à niveau.

## Construire en local

Utiliser Node 24 ou 26, npm et Windows x64. Fermer les instances de développement avant une réinstallation des dépendances. Sur un nouveau poste, `npm.cmd ci` et la première construction peuvent télécharger Electron et les outils NSIS. Prévoir l’accord requis pour ces transferts. Le générateur réutilise le moteur Windows x64 installé lorsqu’il est disponible.

- `npm.cmd test` exécute les tests Node et SQLite.
- `npm.cmd run test:electron` compile et effectue un parcours fictif en mémoire dans un profil temporaire.
- `npm.cmd run test:update` sert un manifeste et quelques octets de texte sur la boucle locale. Le vrai moteur NSIS doit atteindre l’état prêt. Le script interdit l’installation. Ajouter `-- --public` pour contrôler aussi la lecture réelle du manifeste GitHub public sans téléchargement d’installateur.
- `npm.cmd run release:local` compile, construit et vérifie uniquement l’archive de la nouvelle version. Le dossier mise-a-jour reste inchangé.
- `npm.cmd run dist:win` construit cette archive puis actualise également mise-a-jour. Après une construction locale déjà réussie, utiliser directement `npm.cmd run release:update` pour préparer la diffusion sans reconstruire.
- `npm.cmd run release:prepare` teste, compile, construit et contrôle la version, les notes, le SHA-512 et la présence du fichier de blocs. Le dossier release est ignoré par Git.

Le choix [NSIS](https://www.electron.build/docs/nsis/) permet à [electron-updater](https://www.electron.build/docs/features/auto-update/) de gérer l’installation par utilisateur. Garder stables l’identifiant fr.atelier.electronique, le nom du paquet et le profil utilisateur. La base atelier.sqlite, les images incorporées, le catalogue, les sauvegardes et les préférences du profil restent hors du répertoire d’installation. Une désinstallation NSIS est configurée pour conserver les données. Ne jamais placer de documents personnels dans le répertoire de programme remplacé à chaque mise à jour.

## Signature

Sans certificat, le résultat sert aux essais locaux. Avant diffusion, utiliser un certificat Authenticode autorisé et un environnement de signature protégé. Configurer ATELIER_PUBLISHER avec le nom exact de l’éditeur du certificat, WIN_CSC_LINK et WIN_CSC_KEY_PASSWORD via un coffre externe. Dans Actions, utiliser une variable pour le nom et les secrets du dépôt pour le certificat encodé et son mot de passe, uniquement sur des tags protégés et du code approuvé. Ne jamais placer ces valeurs dans le code ou les fichiers du projet. Si l’éditeur est défini, la construction exige la signature. Vérifier le statut Valid et l’identité avec Get-AuthenticodeSignature sur l’application et l’installateur. Contrôler publisherName dans resources/app-update.yml de la version installée.

Déployer la première version signée par un canal de confiance. Une installation sans éditeur configuré ne vérifie pas l’identité du signataire. Le SHA-512 est comparé au manifeste après téléchargement puis avant lancement. Une empreinte seule ne protège pas contre le remplacement simultané du manifeste et de l’exécutable.

## Canal public depuis la 0.0.3

La version Windows installée lit les versions stables de Romanusony/L-Atelier sans jeton. L’ancien accès chiffré de la 0.0.2 reste intact et inutilisé. Pour passer depuis une 0.0.2 sans accès configuré, fermer L’Atelier puis lancer une première fois l’installateur 0.0.3 sous le même compte, sans désinstaller. Vérifier la provenance du fichier et son empreinte avant installation. La 0.0.2 ne sait pas lire la base 005. La copie atelier.sqlite.avant-v5-*.sqlite correspond à l’état avant migration.

En mode automatique, activé sur consentement explicite depuis la version 1.0.0, le contrôle se fait au démarrage puis toutes les douze heures. Une nouvelle version stable est téléchargée intégralement en arrière-plan. Une fois prête, elle est installée silencieusement à la fermeture normale, sans relance forcée. Le bouton Masquer ferme uniquement la notification. Installer et redémarrer permet d’anticiper cette opération avec confirmation. Décocher Mises à jour automatiques dans Paramètres active le mode manuel persistant, y compris si un fichier est déjà prêt. Hors connexion, les données restent disponibles. Aucun contrôle en démo ou en développement.

## Préparation et publication

Le dépôt est désormais public. Respecter AGENTS.md et obtenir un accord explicite avant tout envoi public. Aucune commande de préparation locale ne publie. Le modèle historique docs/windows.yml est limité aux dépôts privés. Pour une diffusion autorisée, vérifier le dépôt, le diff, la version, la signature et les notes puis joindre les trois fichiers d’une même construction à la dernière version stable GitHub portant le tag v0.0.3. Les noms attendus sont Atelier-0.0.3-x64.exe, Atelier-0.0.3-x64.exe.blockmap et latest.yml. Aucun secret, profil ou dossier de travail ne doit être joint.

## Test de migration

Sous Windows, `npm.cmd run test:upgrade` requiert les deux archives locales v0.0.2 et v0.0.3 et le cache 7zip d’electron-builder. L’option `-- --legacy` vérifie la montée 0.0.1 vers 0.0.2. Le script extrait le code des installateurs, contrôle les empreintes et utilise un profil temporaire distinct. Il simule les réponses de GitHub, transfère le véritable installateur en boucle locale et intercepte NSIS avant exécution. Le code extrait du fichier reçu migre les données et les rouvre. Toutes les lignes de chaque ancienne table sont comparées avec leurs valeurs initiales. L’essai couvre aussi l’intégrité SQLite, la copie préalable, les fichiers témoins et les opérations sur une copie supplémentaire.

Le scénario public simule une version 0.0.4 avec un fichier fictif et contrôle la demande d’installation silencieuse à la fermeture. Le remplacement natif et la relance sur un poste jetable restent à vérifier séparément.

Après publication, la commande `node_modules\.bin\electron.cmd scripts/verify-public-release.cjs` télécharge une fois l’installateur complet. La lancer avec accord pour ce transfert. Elle charge le moteur du paquet reconstruit, vérifie que la version courante est à jour puis simule une version inférieure du client public. Elle compare les empreintes des fichiers reçu et local avant d’intercepter la demande d’installation. Le client historique 0.0.2 n’utilise pas ce canal public.

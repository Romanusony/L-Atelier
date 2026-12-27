# Suivi · 24 décembre 2026

- Dépôt privé L-Atelier relié à origin. Branche main. Choix D validé, navigation de B et couleurs chaudes de C. Nom provisoire conservé.
- Electron, React, TypeScript, SQLite. npm.cmd run demo en mémoire, npm.cmd start sur base locale. Lanceur CommonJS, isolation Electron active, logo SVG et icône Windows ICO.
- Migration 002 et corbeille réversible. Cinq tests réussis, suppression et restauration validées sur données fictives dans Electron.
- Tableau de bord, recherche, seuils, ajout, mouvements confirmés, journal récent. Compilation et quatre tests réussis. Navigation et sortie de stock vérifiées dans Electron.
- À poursuivre après cette livraison · édition des fiches d’inventaire, corrections, sauvegarde et restauration générales, emplacements multiples, calculateurs, achats, thèmes et QR.

## Projets, catalogue et mises à jour Windows

- Étape 1 · Inspection de main propre, choix NSIS, migration 003 et adaptateurs locaux. API distante désactivée. Dépendances d’exécution installées, générateur verrouillé uniquement.
- Étape 2 · Transactions BOM et projets, instantané avant migration, contrôle de révision et journal des assemblages avec annulation.
- Étape 3 · IPC contrôlé, aperçu CSV et service de mise à jour privée, vérification SHA-512 avant installation.
- Étape 4 · Navigation D, fiches, filtres, confirmations, aperçus et paramètres de mise à jour en français.
- Étape 5 · Test graphique Electron réussi en mémoire. Générateur installé, configuration NSIS x64, notes, contrôle des artefacts et workflow sur tag sans publication.
- Étape 6 · 13 tests réussis, première génération NSIS et vérification du manifeste réussies. Test du vrai NsisUpdater en boucle locale vers 99.0.0 fictive, téléchargement vérifié sans exécution. Correction des paliers sur changement de quantité et conservation du MPN.
- Étape 7 · npm run release:prepare réussi, 13/13 tests et compilation TypeScript/Vite, deux avertissements lucide-react. Parcours Electron final réussi, contenu ASAR contrôlé. Installateur local 0.0.1 x64 non signé, fichier de blocs et latest.yml validés. Documentation dans docs/windows.md et docs/catalogue.md.
- En attente · certificat et premier déploiement signé, accès privé fourni au lancement, essai réel entre deux installations, exécution du workflow après accord. Aucune publication, synchronisation ou utilisation de données personnelles. API JLCPCB bloquée en attente de droits. Une BOM correspond à un exemplaire avec réservation complète.
- Étape 8 · Dépôt GitHub privé vérifié, aucune Release ni tag distant au départ. Classement des artefacts existants dans release/v0.0.1 et préparation du dossier indépendant mise-a-jour.
- Étape 9 · Publication privée v0.0.1 autorisée. 14 tests réussis, build validé, SHA-512 vérifié. Le script release:update actualise uniquement la copie de diffusion. Aucun certificat configuré.
- Étape 10 · GitHub refuse la création du workflow avec les droits disponibles. Modèle conservé dans docs/windows.yml pour activation ultérieure. Diffusion de la version Windows par artefacts locaux vérifiés, sans changement des permissions.
- Étape 11 · Publication privée v0.0.1 confirmée sur efa7300. Nouveau réglage facultatif pour les mises à jour privées avec protection Windows, remplacement et oubli. Aucun secret réel utilisé. Le workflow reste en modèle.
- Étape 12 · Édition de fiche avec contrôle des modifications concurrentes, protection des références liées et prix unitaire pour les BOM. Test réel Electron de protection et oubli sur valeur fictive réussi.
- Étape 13 · Le test de renommage a révélé un changement rétroactif des libellés. Migration 004 avec copie avant migration et capture immuable des noms du journal.
- Étape 14 · Version locale 0.0.2, 18 tests et parcours graphique réussis. Nouvelle commande release:local indépendante de la diffusion. Documentation actualisée, migration 004 incompatible avec le lecteur 0.0.1.
- Étape 15 · Installateur local NSIS x64 0.0.2 non signé généré. SHA-512, contenu ASAR, transport GitHub simulé et fichiers de diffusion 0.0.1 contrôlés. Aucun déploiement, tag ni envoi de cette version. Restent à valider la signature, le workflow autorisé et le passage réel entre installations.
- Étape 16 · Publication privée v0.0.2 autorisée. Dépôt privé contrôlé, 18 tests réussis, build et archive ASAR conformes, SHA-512 vérifié. La diffusion doit utiliser les trois fichiers de v0.0.2 après contrôle GitHub, avec copie de secours du dossier précédent.
- Étape 17 · Essai de migration 0.0.1 vers 0.0.2. Les six empreintes SHA-256 correspondent aux Releases GitHub privées. Préparation sur profil fictif isolé, sans installation sur le poste.
- Étape 18 · npm run test:upgrade réussi en profil isolé. Détection au démarrage avec accès fictif, report, téléchargement local complet de l’installateur publié, annulation et confirmation. Démarrage du code extrait du fichier reçu puis réouverture. 23 lignes identiques dans les neuf tables, six libellés ajoutés, sauvegarde 003 et intégrité 004 validées, fichiers témoins intacts. Réservation, contre-écriture, restauration et blocage des doublons validés sur copie. npm test réussi 18/18. API simulée et demande NSIS interceptée, remplacement Windows et redémarrage natif non testés. Aucun accès à la base personnelle.
- Étape 19 · Test réel autorisé sur Windows jetable GitHub Actions exclusivement. Quota inclus disponible, workflow limité à la branche de test et jeton éphémère en lecture seule. Aucun démarrage de la VM personnelle.
- Étape 20 · Téléchargement privé et installation silencieuse de la 0.0.1 réussis sur le runner Windows. Correction du sélecteur du banc de test qui incluait le désinstalleur.
- Étape 21 · Détection GitHub, téléchargement, empreinte et fermeture 0.0.1 validés. Fenêtre relancée par NSIS avec binaire 0.0.2. Contrôle du numéro de version corrigé pour lire le fichier exécuté.

## Composants électroniques
- Analyse · Direction D conservée. Le journal contrôle les soldes par case et les réservations. Prévoir un transfert atomique et une contre-écriture compatible avec les changements de case. Les maquettes resteront séparées du rendu React jusqu’au choix.
- Stockage · Migration 005, case vide interne, transferts, catégories, montages, photos et caractéristiques. Le premier essai a détecté une case différente fournie par le test de renommage. Ce test cible désormais uniquement la fiche. Vérifications complémentaires en cours.
- Ressources · 19 illustrations vectorielles locales, variantes CMS, sélection photo puis image de catégorie puis illustration. Import local avec réduction à 768 px. Modèle de formulaire et filtres prêts pour les maquettes. Contrôle du décodage à venir.
- Maquettes · Liste, galerie et regroupement par rangement testés hors ligne dans Electron sur profil temporaire. Filtre Non rangés, 19 catégories, champs Écrans, décodage des illustrations, conversion et remplacement de deux images fictives avec réouverture réussis. 22 tests passés et compilation réussie avec les deux avertissements lucide-react connus.
- Validation · Migration 004 vers 005 vérifiée. Fermeture de la base fictive avant nettoyage Windows corrigée. npm test 23/23 et contrôle Electron réussi. Après choix A, B ou C, intégrer les formulaires, photos, catégories, filtres et libellés de rangement dans React et tester le parcours complet. Aucun accès à la base personnelle. Le lecteur 0.0.2 ne lit pas le schéma 005.
- Choix validé · Vue C par emplacement au démarrage et bascule vers la galerie B. Intégration dans le rendu React et vérification sur profil fictif uniquement.
- Intégration · Vue groupée, galerie, filtres, fiche, éditeur commun au catalogue et à l’inventaire, photos et catégories. Les projets distinguent une référence non rangée d’une ligne à associer. Contrôle du rendu et parcours à suivre.
- Essais · Compilation et 23 tests réussis. Parcours Electron complet réussi après correction de la recherche Casier A. Captures vérifiées. Sélection initiale ajustée pour afficher la première fiche visible, conservation de la sélection à la bascule et des anciennes photos non modifiées. Test de régression ajouté.
- Validation finale · npm test 24/24, compilation TypeScript et Vite réussie avec deux avertissements lucide-react connus. Electron sur profil temporaire réussi après les derniers ajustements, y compris les deux vues, ajout rapide, montage, champs spécifiques, filtres, tris, photos, rangement, catégories, corbeille, stock, catalogue et assemblage. Aucune modification du profil personnel, de la version installée ou de la diffusion. Reste la préparation éventuelle d’une nouvelle version Windows.

## Windows 0.0.3
- Inspection · Dépôt Romanusony/L-Atelier confirmé PUBLIC. Dernière version publiée v0.0.2, empreinte SHA-256 de référence contrôlée. Pas de synchronisation ni publication. Préparation locale, profil fictif et passage au fournisseur GitHub public sans accès privé.
- Mise à jour · Version npm 0.0.3, canal public GitHub sans jeton, téléchargement automatique et installation après vérification à la fermeture normale, mode manuel persistant. Manifeste GitHub lu sans jeton avec le moteur Windows, téléchargement fictif en boucle locale et six tests du service réussis. Aucun envoi.
- Construction · npm test et release:local réussis. Installateur NSIS 0.0.3 x64 non signé, SHA-512 et carte de blocs vérifiés. Archive 0.0.2 et dossier de diffusion inchangés. Validation de migration en cours.
- Migration validée · Les deux premiers essais ont révélé un écart de prototype JavaScript des lignes SQLite et un nettoyage redondant après remplacement du cache. Banc corrigé. npm run test:upgrade réussi depuis la 0.0.2 d’origine. 29 lignes des 10 tables préservées, nouveaux champs vérifiés, intégrité, clés étrangères, sauvegarde 004, réouverture 005, préférences fictives et pièce jointe identiques. Réservations, annulation et restauration testées sur copie. Le scénario historique 0.0.1 vers 0.0.2 reste valide avec --legacy.
- Contrôle final · 25 tests sur 25, parcours Electron, lecture publique réelle, essai de téléchargement local complet à 100 %, simulation 0.0.4 et demande silencieuse sans relance réussis. git diff --check sans erreur. Empreinte SHA-256 de l’installateur 0.0.3 3316d9090b00979eeba176c2409b5de4782a9ec3a892f03b69f2bedadd2a6421. NSIS intercepté avant exécution, remplacement natif et signature à valider séparément. Pas de modification du profil utilisateur ni de l’installation personnelle. Aucune publication ou synchronisation. Ancien dossier mise-a-jour laissé en 0.0.2. Les essais temporaires restent dans .tmp.
- Publication demandée · Accord explicite pour publier v0.0.3 sur le dépôt public vérifié et retélécharger le fichier complet depuis GitHub en profil isolé. Le premier paquet local non publié est à conserver séparément avant reconstruction avec la catégorie Stripboard.
- Stripboard · Vingtième catégorie illustrée avec longueur, largeur, pas des trous en mm et type de pistes. Dimensions facultatives, virgule et point acceptés. Tests de saisie, filtre, modification et validation ajoutés.
- Paquet final · npm test 26/26, parcours Electron Stripboard, compilation, contenu ASAR, test:upgrade et release:update réussis. Les 29 lignes des dix tables et les deux fichiers témoins sont conservés. SHA-256 du nouveau paquet Windows x64 non signé c257b92ee2603b03c4ca384c2cb543d47e7d967e1a646539828b885fa59cf54c. La première construction locale est conservée à part.
- Publication publique autorisée et réalisée · Commit 05b675e et tag v0.0.3 sur main, diff contrôlé avant commit et visibilité publique vérifiée avant envoi. Trois fichiers du brouillon comparés par taille et SHA-256 avant publication. GitHub confirme la dernière version stable https://github.com/Romanusony/L-Atelier/releases/tag/v0.0.3.
- Essai public réussi · Le moteur contenu dans la 0.0.3 se reconnaît à jour. Avec un numéro courant simulé à 0.0.2, ce même moteur détecte puis télécharge automatiquement les 124 568 897 octets depuis GitHub sans jeton. SHA-256 identique au paquet final, contrôle SHA-512 réussi. Demande silencieuse à la fermeture interceptée avant exécution. Le client historique 0.0.2 sans accès configuré requiert une première installation manuelle. Aucune modification du profil utilisateur. Installateur non signé.
- Version 0.0.4 locale · Migration 006, archives tar.gz de la base avec intégrité SQLite et copie avant restauration, activation/finalisation des projets et pièces jointes KiCad/STL au format contrôlé. Projet terminé déduit le stock, passe en Terminé et est archivé. npm test 27/27 et compilation réussis. Installateur local non signé généré dans release/v0.0.4. Le parcours Electron principal n’a pas été repris jusqu’au bout après l’arrêt du banc smoke, les tests métier restent complets.
- Publication 0.0.4 · Les commits 393e7fc et f80edc3, puis le tag v0.0.4, ont été envoyés sur main. La Release publique contient l’installateur, le blockmap et latest.yml. Les trois tailles et SHA-256 locaux correspondent aux actifs GitHub. npm test 27/27. L’installateur reste non signé Authenticode.

## V1.0.0 · préparation locale, 24 décembre
- 1. Audit de la 0.0.4 et plan. Electron isolé, React, SQLite 006, photos, BOM, catalogue, journal et archives existants. npm test 27/27. Valeurs textuelles en double et nom obligatoire. Version cible dans package.json et package-lock.json. Aucun envoi.
- Plan de travail. Unités et identification, migration additive et filtres, stock et projets PCB, outils et échanges locaux, quatre maquettes indépendantes puis choix utilisateur avant intégration React et recette finale.
- 2. src/main/units.mjs et tests/units.test.mjs. Conversion SI, aperçu français et refus des capacités ambiguës. npm test 28/28. Reste la persistance.
- 3. components, illustrations, store, db/007.sql, tests components/projects/v1 et scénario inventaire. 22 catégories, identification sans nom, valeurs SI, filtres, tri et détection de doublons. Index BOM redondant retiré après échec. npm test 30/30 avec copie 006, reprise de texte ambigu et archive restaurée. Interface inchangée.
- 4. store et projects, tests projects/v1. Cases, préférences, correction de stock, tâches, métadonnées PCB, fichiers locaux et manque BOM. Double débit possible en finalisant deux fois, corrigé et testé. npm test 32/32. Reste la présentation des nouvelles actions.
- 5. Compilation réussie avec les deux avertissements Lucide. Premier lancement bloqué par le bac à sable Windows, npm run test:electron réussi sur profil isolé après autorisation. Parcours React existant uniquement.
- 6. calculators.mjs, overview.mjs et tests/calculators. Loi d’Ohm et puissance, LED E12, diviseur, réseaux, bandes et indicateurs. npm test 33/33. Restait à tester la recherche globale.
- 7. docs/maquettes/v1.html, V1-A à D, v1-parts et scripts/previews-v1.cjs. Quatre maquettes fictives rendues dans Electron. Débordement du formulaire corrigé et contrôlé à 1360 × 850. Choix demandé avant tout changement graphique.
- 8. inventory-csv, store, app, preload, components.d.mts et tests/v1. CSV inventaire avec transaction, recherche et indicateurs testés sur exemples fictifs dont 5 000 fiches en mémoire. npm test 34/34. Le rendu de 5 000 photos ne fait pas partie de cette mesure.
- 9. backup, app, store, projects, preload, components et tests projects/v1. Copie cohérente SQLite, extraction du seul fichier attendu, vérification sur copie, fermeture et réouverture, rejet des archives invalides. Préparation Gerber et BOM en mémoire avec contrôle des empreintes. npm test 35/35. Essai Electron sur disque à suivre.
- 10. scripts/persistence-v1.cjs et package.json. npm run test:persistence validé sur deux processus Electron et un profil isolé, sauvegarde puis restauration via le pont IPC. Choix explicite D Registre reçu. Intégrer le rendu React et tester les parcours.
- 11. Intégration D dans main, Register, register.css, Inventory, Quick, PartFields, Workshop, Board et Tools, types des modules métier, app et scripts Electron. Tableau, cartes, saisie, préférences, projets, stockage et calculs raccordés. npm test 35/35, TypeScript réussi. Reste le contrôle visuel et les tests de bout en bout.
- 12. Parcours Electron Registre et historique réussis. Vérification des captures accueil clair et inventaire sombre. Photos SQLite à la demande via protocole local, extraction des documents, nom automatique à l’édition et consentement explicite pour les mises à jour. Fichiers app, preload, db/007, store, index.html, updates, Workshop, PartFields, main et tests. npm test 36/36 et ancien smoke réussi à nouveau avec décodage de la photo. Reste la recette finale.
- 13. Scripts persistence-v1 et registre, Inventory, Register, Quick, components et tests/v1. Contrôle sur deux lancements des trois fichiers fictifs du dossier PCB, copie d’un document et restauration réussis. Message GPU Windows à la fermeture sans échec des assertions. Tri supplémentaire, bornes strictes, distinction entre kΩ et kHz. npm test 36/36. README, CHANGELOG et docs/version actualisés. Reste la construction locale.
- 14. Recette locale. npm test 36/36, build TypeScript et Vite, test:electron, test:electron -- --v1 et test:persistence réussis. Captures Registre-accueil et Registre-stock dans docs/maquettes. Deux avertissements de compilation lucide-react. Vérification du diff sans anomalie d’espacement.
- 15. Construction locale. Échec DNS lors du premier emballage NSIS puis reprise réussie en mode --prepackaged --publish never. Archive ASAR comparée aux sources et au rendu. scripts/check-release.mjs --archive-only valide version, manifeste, blockmap et SHA-512. Installateur local non signé release/v1.0.0/Atelier-1.0.0-x64.exe, SHA-256 865AE68B501DFF1111E1D28DDFBF14E2CAB317F59E1BDE27FC407AB36DEBF7DA. Aucun envoi, installation, tag ou publication.
- 16. Le binaire de démo lancé en mode masqué répondait sans fenêtre contrôlable et son processus de test a été arrêté. scripts/smoke.cjs étendu pour lancer le parcours Registre sur le contenu app.asar du paquet, succès avec --v1 --archive. Restent l’installation et la mise à niveau Windows natives sur machine jetable, la signature et l’impression physique. Pistes ultérieures possibles, QR locaux et import explicite des marquages. Profil personnel intact.

## Recette complémentaire V1
- Nouvelle exécution de npm test (36/36), test:electron, test:electron -- --v1 --archive, test:persistence et contrôle du manifeste local réussis. Environnement sans Windows Sandbox ni commande Hyper-V disponible. Préparer un contrôle de migration avec les deux installateurs extraits et une impression virtuelle.
- scripts/verify-v1.cjs ajouté. Exécuter avec .\node_modules\.bin\electron.cmd scripts/verify-v1.cjs. Lecture brute ASAR corrigée via original-fs après le premier essai. Les deux installateurs locaux passent le contrôle SHA-512 et leurs archives extraites correspondent aux dossiers win-unpacked. Base fictive créée avec le code 0.0.4 puis migrée et rouverte avec le code 1.0.0. Comparaison exacte des 22 lignes dans 11 tables, copie 006, intégrité SQLite, clés étrangères, photo, pièce jointe, réservation, valeurs SI et marquage ambigu validés.
- Impression A4 virtuelle avec le code extrait, 13 étiquettes contrôlées dans le PDF, dont 12 cases numérotées et une case occupée. npm test 36/36 en fin de recette, git diff --check réussi. Installateur non signé confirmé. Installation et mise à niveau NSIS natives non exécutées faute de Windows jetable local. Pas de tirage papier ni de transfert externe.

## Version 1.1.0 · 25 décembre 2026

- Départ propre sur 1.0.0, choix D conservé. gh repo view indique PUBLIC. Aucun envoi autorisé. Migration additive 008, actions ordonnées, factures et allocation du stock disponible.

- Stock et imports · Réservations partielles transactionnelles, libération à la suppression, contrôle ZIP et CSV. Le test de sortie après annulation doit désormais retirer la ligne redevenue réservée avant de vider le stock.

- Facturation · PDF local lié au projet, détection indicative du texte simple et des flux Flate, calcul en millionièmes entiers, postes couverts explicitement exclus. Retrait de la commande de réservation manuelle de la fiche.

- Interface projets · Actions, sous-actions, sélection multiple et prix par ligne intégrés. Aperçus CSV modifiables pour inventaire, projet et fabrication. Séparation des modes manuel, JLCPCB confirmé et non monté.

- Registre · Fenêtre avec commandes Windows superposées, contrôles arrondis. SVG locaux selon les attributs de la LED, de la résistance et du condensateur. Vérification visuelle en cours.

- Contrôles Electron · Parcours Registre et historique, restauration sur disque réussis. Captures vérifiées. Raccourcis Emplacements de la répartition et Non rangés de la page Rangements retirés, filtres préservés. Export dédié BOM et filtrage CPL selon les repères confirmés.

- Tests 1.1 · Six scénarios supplémentaires sur fichiers fictifs et SQLite rouvert. Contrôle du stock multi-projets, des actions, des PDF, des illustrations et des exports de fabrication.

- Recette étendue · Tests Electron de changement de couleur, glisser-déposer, tarif et correction des colonnes. Génération d’un vrai PDF fictif pour la réouverture et contrôle du document remis au lecteur.

- Parcours Registre étendu réussi après correction du sélecteur de test de la deuxième action. Regroupement des repères distincts par composant, modification de quantité des lignes importées sans liaison et contrôle de la reprise du vrai PDF validés.

- Préparation de la version 1.1.0 · Documentation et notes françaises actualisées. 42 tests réussis, build TypeScript et Vite réussi avec les deux avertissements Lucide déjà connus. Construction locale NSIS sans publication.

- Construction · TypeScript a signalé un transtypage du sélecteur d’ajout rapide. Remplacement par un contrôle HTMLSelectElement puis relance des tests et du paquet.

- Recette finale · npm test 42/42. Compilation TypeScript, Vite et NSIS réussie. Les deux parcours Electron passent depuis app.asar. Test de persistance sur deux processus avec sauvegarde, restauration et PDF fictif. Extraction des installateurs 0.0.4 et 1.1.0, comparaison ASAR, migration des 22 lignes dans 11 tables, intégrité, réouverture et impression virtuelle réussies. L’application Windows décompressée ouvre la fenêtre L’Atelier en démo isolée et se ferme normalement avec le code 0.

- Distribution locale · release/v1.1.0/Atelier-1.1.0-x64.exe, 124 599 455 octets, SHA-256 b4c9d8ae5d6571a1644e43cacd191491d0ca0c5064460efed225f0b786d69669. Version Windows et manifeste vérifiés. Installateur non signé, installation NSIS native non exécutée. Le lecteur PDF externe a été simulé. Visibilité PUBLIC confirmée, aucun envoi ni tag. Diff et fichiers à inclure vérifiés avant commit local.

- Publication publique 1.1.0 autorisée explicitement après confirmation de la visibilité. Les 42 tests passent. Commit 68a138f sur main et tag v1.1.0 vérifiés. GitHub confirme la dernière version stable https://github.com/Romanusony/L-Atelier/releases/tag/v1.1.0. Tailles et SHA-256 de l’installateur non signé, du blockmap et de latest.yml identiques aux fichiers locaux avant et après publication.

- Correctif illustrations · Diagnostic des résistances sans tolérance et du pictogramme fixe à six broches. Affichage du multiplicateur et des chiffres connus avec un point d’interrogation pour la tolérance manquante. Reconnaissance et dessin local de six séries JST.

- Version locale 1.1.1 · Sélecteurs JST, contacts et genre dans la saisie rapide et la fiche détaillée. Aperçu et légende dans les projets et l’inventaire. Aucun changement de schéma ni réécriture des fiches existantes.

- Tests ajoutés pour les valeurs sans tolérance, les références JST et la modification des contacts. Correction des types de brouillon React avant la recette Electron.

- Recette 1.1.1 · Correction des repères 1x04 suivis d’un séparateur KiCad. 45 tests et parcours Registre réussis. Vérification visuelle Electron sur quatre résistances et huit connecteurs fictifs. Lancement de la fabrication de l’installateur local.
- Recette finale 1.1.1 · npm test 45/45, compilation et deux parcours Electron depuis le paquet réussis. Installateur local non signé, extraction, manifeste et migration vérifiés. SHA-256 1ED69C8AC720D5485D2BCE2D6256D477E7DC49BA0092DA15D31B77E841F06036. Aucune publication, installation native ou synchronisation.
- Préparation de la publication publique 1.1.1 demandée sur le même dépôt. Visibilité PUBLIC confirmée, 45 tests réussis, manifeste local et empreinte de l’installateur vérifiés.
- Version 1.1.1 publiée sur https://github.com/Romanusony/L-Atelier/releases/tag/v1.1.1. Commit 32efc60 et tag vérifiés sur GitHub. Dernière version stable confirmée, tailles et SHA-256 des trois fichiers identiques aux originaux avant et après publication.

- Prix du projet · Le calcul existant utilisait les prix déjà stockés. Ajout du repli sur le prix d’inventaire puis le catalogue pour les lignes automatiques ouvertes. Distinction entre composants couverts par la facture JLCPCB et composants à ajouter. Les quantités de la nomenclature restent celles du projet entier.

- Interface · Total détaillé en tête du projet et dans les dépenses, mise à jour pendant la saisie du tarif et conservation des prix automatiques à la clôture.

- Recette 1.1.2 · Ajout des scénarios de factures mixtes, prix absents, repli catalogue, prix spécifiques et total en direct dans Electron.

- Parcours Electron réussi · Le total affiche 8,991 EUR pendant la saisie, puis 16,991 EUR après import de 1 EUR de composants et ajout de 7 EUR de frais. Contrôle supplémentaire des prix à l’archivage et à l’assemblage.
- Recette finale 1.1.2 · 47 tests réussis, build TypeScript et NSIS, extraction et reprise contrôlées. Premier essai du paquet interrompu sur une lecture de prix, puis succès à la relance et avec attente de persistance bornée à 5 s. Installateur local non signé et non publié. SHA-256 FDAC0CEE6427FD7E9B45F67E3001E0F6FC475E8284699765489CBC259C288A62
- Publication 1.1.2 demandée sur le dépôt public de L’Atelier. Visibilité PUBLIC confirmée, 47 tests réussis, manifeste et empreinte de l’installateur vérifiés.
- Version 1.1.2 publiée sur https://github.com/Romanusony/L-Atelier/releases/tag/v1.1.2. Commit e65f7b2 et tag vérifiés sur GitHub. Dernière version stable confirmée, tailles et SHA-256 des trois fichiers identiques aux originaux avant et après publication.

- Quantités par carte · Migration 009 avec copie de sécurité. Base unitaire distincte du besoin total pour les réservations, le prix prévisionnel et les sorties confirmées. Les anciens lots de plusieurs cartes restent inchangés avant confirmation. Exports de nomenclature par carte.

- Interface · Nombre de cartes enregistré dans la nomenclature, détail du calcul par ligne. Bouton Détails pour ajouter une description et des sous-actions. Les éléments renseignés restent visibles après la saisie.

- Recette 1.2.0 · Vérification Electron du total multiplié avant assemblage et des champs repliés après saisie. Ajout du scénario de migration d’un lot historique à trois cartes et ajustement du bouton de modification des sous-actions.
- Recette finale 1.2.0 · npm test 50/50 après correction de la fermeture du fichier de test SQLite. Build et NSIS réussis. Après un premier essai pendant la création du paquet, deux parcours Electron validés sur le paquet complet. Persistance sur deux lancements, extraction, migration et manifeste vérifiés. Installateur local non signé et non publié. SHA-256 E249CE2DB8C1E3405043EA871C143379FB39481FF6DD98C271715F17A509E356
- Publication 1.2.0 demandée sur le dépôt public de L’Atelier. Visibilité PUBLIC confirmée, 50 tests réussis, manifeste et empreinte de l’installateur vérifiés.
- Version 1.2.0 publiée sur https://github.com/Romanusony/L-Atelier/releases/tag/v1.2.0. Commit b5b2bc5 et tag vérifiés sur GitHub. Dernière version stable confirmée, tailles et SHA-256 des trois fichiers identiques aux originaux avant et après publication.

- 1.2.1 · Refonte de la liste des projets dans le thème Registre et correction des anciennes factures qui masquaient le coût du montage manuel.

- Calcul · Les pièces manuelles restent comptées avant assemblage et avec les anciennes factures. Les frais divers restent séparés de JLCPCB.

- Interface · Fiches adaptatives avec photo ou circuit, état, priorité, échéance, avancement et ventilation des prix commune au détail et à la liste.

- Recette 1.2.1 · 50 tests réussis, build validé et scénario Electron réussi avec rendu logiciel après une erreur de capture GPU. Contrôle visuel sur deux projets fictifs.
- Version locale 1.2.1 non signée, non publiée. Parcours Electron sur archive, contrôle de l’installateur, migration et persistance validés. SHA-256 3011B0A6C75479E6FF0690CE96255C14740657CA82C010D6DF917719165F64F0
- Publication 1.2.1 demandée sur GitHub. Dépôt public vérifié, 50 tests réussis et archive contrôlée.
- Version 1.2.1 publiée sur https://github.com/Romanusony/L-Atelier/releases/tag/v1.2.1. Tag au commit bb283e3 et dernière version stable confirmés. Tailles et SHA-256 des trois fichiers vérifiés avant et après publication.

## Évolution de l’atelier · 27 décembre 2026

- Lecture des consignes, documents, maquettes, modules, scripts et tests de la 1.2.1. La note de revue préexistante reste en place. Référence locale de départ validée avec 50 tests et compilation réussie, deux avertissements Lucide.
- Maquette indépendante dans docs/maquettes/integration.html. Comparaison A Registre compact et B Priorité à l’établi, en clair et sombre. Choix demandé avant intégration React. Aucun accès à une base personnelle ni envoi.
- Schéma 010 additif, sauvegarde distincte avant chaque migration de base existante. Contrôle des copies 008 et 009 et adaptation du banc d’extraction. Tests ciblés, npm test (51 réussis), npm run build et vérification du diff réussis.
- Choix reçu pour les nouveaux écrans · A, Registre compact avec tableaux détaillés et montage à droite.
- Capacité par projet, limite, manques, simulation répartie, fiche et accueil. Tests ciblés, npm test (52 réussis), npm run build et vérification du diff réussis.
- Seuils hérités ou explicites, états et suspension de sept jours, indicateur et filtre réservés aux projets en cours. Tests ciblés, npm test (53 réussis), npm run build et vérification du diff réussis.
- Achats groupés par fiche, marge, historique, réception atomique, simulations et CSV protégé. Tests ciblés, npm test (54 réussis), npm run build et vérification du diff réussis.
- Sauvegardes automatiques locales désactivées par défaut, contrôle de la copie extraite, rotation sélective et restauration sur profil fictif. Tests ciblés, npm test (55 réussis), npm run build et vérification du diff réussis.
- Lots partiels transactionnels, annulation ciblée par contre-écritures, historique et réservation du reliquat uniquement. Tests ciblés, npm test (56 réussis), npm run build et vérification du diff réussis.
- Montage guidé à droite avec reprise, contrôle des manques, journal, retour sur les groupes ignorés et création du lot sur confirmation. Tests ciblés, npm test (57 réussis), npm run build et vérification du diff réussis.
- QR locaux version 1-L, codes texte, douchette clavier et inventaire physique, trois formats imprimables. Décodage des octets et parité testés. Tests ciblés, npm test (58 réussis), npm run build et vérification du diff réussis.
- Kits avec marge, projets compatibles, réservation protégée, consommation et retour, duplication et export CSV. Tests ciblés, npm test (59 réussis), npm run build et vérification du diff réussis.
- Mesures sur fiche, carte ou projet, unités contrôlées, statut manuel et photo facultative chargée à la demande. Tests ciblés, npm test (60 réussis), npm run build et vérification du diff réussis.
- Pièces techniques multiples, notes et brochages stockés en base, lecture contrôlée et restauration des octets vérifiée. Tests ciblés, npm test (61 réussis), npm run build et vérification du diff réussis.
- Doublons possibles par attributs normalisés, écarts visibles et classement manuel invalidé après édition. Tests ciblés, npm test (62 réussis), npm run build et vérification du diff réussis.
- Équivalences par caractéristiques ou valeur, réseaux série et parallèle. Remplacement individuel uniquement après confirmation. Tests ciblés, npm test (63 réussis), npm run build et vérification du diff réussis.
- Statistiques par période sur journal complet, montants en millionièmes par devise et graphiques avec libellés et valeurs. Tests ciblés, npm test (64 réussis), npm run build et vérification du diff réussis.
- Plan par meuble et tiroir, repérage, déplacement partiel ou complet, sorties multi-cases et contre-écritures. Tests ciblés, npm test (65 réussis), npm run build et vérification du diff réussis.
- Carte SVG hors ligne issue de la nomenclature, pistes et positions fictives, flèche réversible, trois intensités et modes statique, animé ou désactivé. Tests ciblés, npm test (66 réussis), npm run build et vérification du diff réussis.
- Bilan daté et coût réel saisi, archivage des documents, restitution des réservations inutilisées sans double entrée, réouverture et conservation des lots. Tests ciblés, npm test (67 réussis), npm run build et vérification du diff réussis.
- Contraste du thème sombre et navigation adaptative. Banc Electron hors ligne prêt pour vérification visuelle. Tests ciblés, npm test (67 réussis), npm run build et vérification du diff réussis.
- Correction après captures Electron de clés React partagées entre sections et ajout du contrôle contre les restes de fiche après navigation. Correction du retour de fonction non sérialisable dans le scénario. Tests ciblés, npm test (67 réussis), npm run build et vérification du diff réussis.
- Relecture des captures après correction. Accueil étroit, inventaire, montage, achats, circuit, kits, statistiques et plan validés. Scénario Electron sans requête réseau réussi. Tests ciblés, npm test (67 réussis), npm run build et vérification du diff réussis.
- Neuf raccourcis documentés dans Paramètres, navigation guidée sans validation implicite et dialogues HTML locaux pour prix, quantités et incidents. Tests ciblés, npm test (68 réussis), npm run build et vérification du diff réussis.
- Recette Electron des sources réussie. Parcours historique, inventaire, Registre, fonctionnement hors réseau avec raccourcis et réception, persistance sur deux lancements et restauration validés. Le banc de mise à jour en boucle locale doit simuler le consentement dans son profil jetable.
- Regroupement des anciens repères, révision affichée obligatoire pour les lots, passage en cours sans stock complet, seuil hérité en CSV et bilan du parcours historique. Les deux tests de migration historiques, les anciennes maquettes et la mise à jour simulée ont réussi. Tests ciblés, npm test (71 réussis), npm run build et vérification du diff réussis.
- Cible locale 1.3.0. Banc de migration depuis le code livré 1.2.1 réussi sur les 16 tables avec copie 009 et seconde ouverture. Banc de persistance étendu aux sauvegardes de démarrage et de fermeture, réussi. Contrôle SHA-256 des 65 fichiers de sources et rendu à inclure dans l’ASAR.
- Préparation des étiquettes jusqu’à la fin de l’impression, besoins couverts en option et détail des manques et projections dès l’accueil. Tests ciblés, npm test (71 réussis), npm run build et vérification du diff réussis.
- Six étiquettes QR de cases vérifiées dans la mise en page d’impression avec PDF virtuel. Guide d’utilisation, README, journal des versions et documentation d’architecture actualisés. Aucune dépendance ajoutée.
- Documentation de la version 1.3.0 et dernier contrôle des scénarios métier avant validation Electron et revue Git. Tests ciblés, npm test (71 réussis), npm run build et vérification du diff réussis.
- Avant commit · 71/71 tests, TypeScript et Vite avec les deux avertissements Lucide connus, scénarios Electron historique, Registre et Atelier hors ligne, captures, migration depuis la 1.2.1, sauvegardes et restauration sur deux lancements réussis. SHA-256 relus pour les 65 fichiers de sources et rendu. Installation native, signature et matériel physique hors recette.

## Recette locale 1.3.0

- Commit local 8c736ab créé sous une identité fictive. Diff des 77 fichiers contrôlé, aucun fichier binaire ni secret détecté dans les ajouts. La note de revue préexistante reste hors commit.
- La première construction par npm run release:local s’est arrêtée pendant NSIS sur un refus de connexion du proxy local. Reprise avec Electron Builder sur win-unpacked et publication désactivée. Le contrôle séparé a révélé une incompatibilité de chemins ASAR sous Windows. Après normalisation des séparateurs dans le vérificateur, les 65 fichiers sont identiques avant et après recompilation. npm test (71 sur 71), npm run build et vérification du diff réussis.
- NSIS terminé sur la version empaquetée. Installateur local non signé Atelier-1.3.0-x64.exe, 124 629 198 octets, SHA-256 3f80b22ae7ca348053e9f6dfca81832a8466740ccc63dbe0b94164560c6d2f3a. Manifeste 1.3.0 avec SHA-512 validé, carte de 5 965 blocs couvrant la taille complète, contrôle de contenu ASAR et quatre empreintes SHA-256 consignées puis relues dans release/v1.3.0/SHA256SUMS.txt. Aucun changement de canal.
- Après extraction des installateurs 0.0.4 et 1.3.0, les ASAR sont identiques aux copies de référence. Les 22 lignes des 11 tables historiques, les quatre sauvegardes avant migration et la réouverture sont vérifiées. Migration directe de 1.2.1 vers 1.3.0 sur 16 tables réussie, avec intégrité et copie préalable 009.
- Parcours Electron sur l’archive réussis pour le catalogue, l’inventaire, le Registre et l’atelier. Deux thèmes, 17 captures, impression virtuelle et zéro requête HTTP ou HTTPS dans le scénario Atelier. Pas d’essai sur matériel réel ni d’installation dans le profil Windows. Version strictement locale, sans publication, synchronisation ou vérification distante.

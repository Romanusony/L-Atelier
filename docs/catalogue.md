# Catalogue facultatif · étude du 24 décembre 2026

[Components API](https://api.jlcpcb.com/) annonce un accès gratuit sur demande. [JLCPCB examine les candidatures](https://jlcpcb.com/help/article/jlcpcb-online-api-available-now) et [exige des clés](https://api.jlcpcb.com/docs/configure-api-key). Aucun accès anonyme confirmé. Avant intégration, vérifier les droits de cache et d’affichage dans l’accord obtenu et les [conditions générales](https://jlcpcb.com/help/article/terms-conditions). Aucun secret embarqué. Aucun appel de commande.

[jlcparts](https://github.com/yaqwsx/jlcparts) publie du code MIT et documente des caches SQLite. Cette licence ne suffit pas à établir les droits de redistribution des données fournisseur. Le [workflow](https://github.com/yaqwsx/jlcparts/blob/master/.github/workflows/update_components.yaml) est planifié trois fois par jour. [Dernier succès observé](https://github.com/yaqwsx/jlcparts/actions/runs/50941544409) le 22 décembre 2026 à 02 h 26 UTC. Cela ne garantit pas la fraîcheur de chaque référence.

## Décision proposée

V1 sans dépendance fournisseur. Accepter les CSV autorisés et la saisie manuelle. Prévoir un adaptateur SQLite séparé, en lecture seule, indexé par LCSC, MPN, fabricant et catégorie. Import local par famille, ou téléchargement à la demande uniquement si les droits sont confirmés. Taille non vérifiée. Afficher taille compressée et espace requis puis attendre accord avant tout gros transfert. Valider le schéma et l’intégrité avant remplacement, conserver le cache précédent en cas d’échec.

Champs à prévoir par offre : source, date source, date de synchronisation, valeur, tolérance, tension, empreinte, Basic/Extended, fiche, stock fournisseur et paliers de prix avec devise. Marquer prix et disponibilité indicatifs. Copier seulement la fiche vers l’inventaire ou la BOM. Demander la quantité personnelle séparément. Aucun scraping ni endpoint privé.

## Format local implémenté

L’application n’interroge aucune API fournisseur. L’adaptateur distant refuse les demandes tant que l’accès, les conditions d’usage, le droit de mise en cache et la durée de conservation ne sont pas établis. Les boutons externes ouvrent le navigateur uniquement sur demande, en HTTPS sur les domaines lcsc.com ou jlcpcb.com et leurs sous-domaines.

Utiliser uniquement des fichiers autorisés. Les imports CSV acceptent UTF-8, les séparateurs virgule ou point-virgule et les champs entre guillemets. Plafond de 2 Mo et 5 000 lignes par import. Les colonnes sont associées par nom, dans un ordre libre. Exemple fictif avec les colonnes reconnues.

```csv
lcsc;name;category;maker;mpn;footprint;value;specs;tier;prices;currency;stock;datasheet;url;source;date
C987654;Capteur fictif;Essais;Démo;TEST-01;XY;5 V;Exemple;Basic;1:1,20|10:0,80;EUR;300;;;Fiction;2026-01-01
```

Obligatoires pour le catalogue CSV et la saisie manuelle, les champs lcsc, name, category, source et date décrivent l’offre. La date ISO concerne le stock et les prix indicatifs. Les paliers sont croissants, en unités monétaires par pièce avec six décimales au plus. Devise sur trois lettres majuscules si un prix est fourni. Le champ tier est vide, Basic ou Extended. Les fichiers SQLite autonomes de 16 Mo maximum doivent contenir une table catalogue avec toutes les colonnes ci-dessus en TEXT. Les valeurs facultatives peuvent être vides. L’application ouvre la source en lecture seule, vérifie son intégrité et copie les offres validées après confirmation. Toute erreur annule la transaction. Un import valide actualise les références correspondantes et conserve les autres.

## BOM

```csv
nom;lcsc;mpn;quantite;prix;devise
Capteur fictif;C987654;TEST-01;10;0,80;EUR
```

Nom et quantité entière positive obligatoires. Le prix est unitaire. Les correspondances utilisent une référence LCSC unique dans le stock, ou le MPN en son absence. Les lignes sans correspondance se modifient avec le crayon pour associer une fiche avant réservation. Les prix explicites sont conservés, les prix calculés selon le palier sont réévalués lors de la modification de la ligne. Les totaux séparent les devises et indiquent les prix manquants. Les imports ajoutent des lignes et refusent les doublons. Les formats natifs des logiciels de CAO nécessitent une conversion préalable.

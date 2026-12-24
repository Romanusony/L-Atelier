# Catalogue facultatif · étude du 24 décembre 2026

[Components API](https://api.jlcpcb.com/) annonce un accès gratuit sur demande. [JLCPCB examine les candidatures](https://jlcpcb.com/help/article/jlcpcb-online-api-available-now) et [exige des clés](https://api.jlcpcb.com/docs/configure-api-key). Aucun accès anonyme confirmé. Avant intégration, vérifier les droits de cache et d’affichage dans l’accord obtenu et les [conditions générales](https://jlcpcb.com/help/article/terms-conditions). Aucun secret embarqué. Aucun appel de commande.

[jlcparts](https://github.com/yaqwsx/jlcparts) publie du code MIT et documente des caches SQLite. Cette licence ne suffit pas à établir les droits de redistribution des données fournisseur. Le [workflow](https://github.com/yaqwsx/jlcparts/blob/master/.github/workflows/update_components.yaml) est planifié trois fois par jour. [Dernier succès observé](https://github.com/yaqwsx/jlcparts/actions/runs/50941544409) le 22 décembre 2026 à 02 h 26 UTC. Cela ne garantit pas la fraîcheur de chaque référence.

## Décision proposée

V1 sans dépendance fournisseur. Accepter les CSV autorisés et la saisie manuelle. Prévoir un adaptateur SQLite séparé, en lecture seule, indexé par LCSC, MPN, fabricant et catégorie. Import local par famille, ou téléchargement à la demande uniquement si les droits sont confirmés. Taille non vérifiée. Afficher taille compressée et espace requis puis attendre accord avant tout gros transfert. Valider le schéma et l’intégrité avant remplacement, conserver le cache précédent en cas d’échec.

Champs à prévoir par offre : source, date source, date de synchronisation, valeur, tolérance, tension, empreinte, Basic/Extended, fiche, stock fournisseur et paliers de prix avec devise. Marquer prix et disponibilité indicatifs. Copier seulement la fiche vers l’inventaire ou la BOM. Demander la quantité personnelle séparément. Aucun scraping ni endpoint privé.

# Optimum Entreprise — storefront statique

Les pages HTML générées sont versionnées et servies sans backend ni dépendance CDN. Le catalogue et les modèles communs sont dans `tools/build_site.py`. Pour modifier une offre ou un prix, éditer les données de ce script puis exécuter `python tools/build_site.py` à la racine. Les montants fixes proviennent des anciennes pages; les offres dont le tarif n'était pas publié restent sur devis.

- `frontend/css/main.css` : styles communs et thèmes.
- `frontend/js/catalog.js` : catalogue public généré à partir des offres.
- `frontend/js/main.js` : navigation, stockage local du thème, recherche, sélection des formules et aperçu de la demande.
- Aucune demande n'est envoyée automatiquement ni aucun paiement accepté. Le formulaire prépare des liens WhatsApp et e-mail pour un envoi manuel par le visiteur.
- Les URLs existantes et les ancres du catalogue sont conservées, y compris les trois routes de formation auparavant vides. Les pages d'alias pointent vers leurs URL canoniques.
- Test local : démarrer `python -m http.server 8879 --bind 127.0.0.1` puis `python tools/test_storefront.py` avec Playwright, lxml et Chromium installés. `CHROMIUM_PATH` peut sélectionner un navigateur de test. Aucun message n'est envoyé pendant le test.

## Photographies originales
Les 12 visuels dans `frontend/images/illustrations/` ont été créés pour cette refonte avec génération d'images, puis optimisés en WebP. Les personnes et établissements illustrés sont fictifs; les références client réelles restent les captures de leurs sites, séparées des photos d'ambiance. Aucune licence de stock externe n'est nécessaire.

Chaque formule comporte deux actions distinctes : **Commander** (parcours de commande / inscription à confirmer) et **Demander un devis**. La query `intent` initialise le mode de demande, en plus du service et de la formule. Le récapitulatif et le sujet du message sont adaptés à la démarche ; les offres sur devis ne sont jamais présentées comme des achats déjà confirmés.

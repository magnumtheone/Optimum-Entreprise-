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

## Parcours commercial — 2027
- Chaque bouton **Commander** ouvre le panier et ajoute la formule (un exemplaire par couple offre/formule). Le lien de devis reste indépendant. Un produit sur devis n'est jamais comptabilisé comme gratuit ; le total est indicatif.
- Le comparateur utilise exclusivement les prestations figurant dans le catalogue. La mention « Tout le pack X » hérite des prestations de X. Les autres cases sont « À confirmer », pas des exclusions inventées. Les détails des trois réalisations reposent sur les captures existantes et les fonctions documentées.
- Le bon de demande est imprimable ou enregistrable en PDF. La référence est un identifiant aléatoire de demande, **pas** un numéro de commande accepté. Le client transmet le message via son propre WhatsApp ou e-mail.
- Le panier et les références sont conservés localement, sans coordonnées, détails libres ni données de paiement dans localStorage. Le client peut déclarer l'envoi, ce qui ne prouve pas la réception. Le suivi ouvre une demande de statut par le canal choisi. Il n'y a pas de serveur de commandes ni de synchronisation multi-appareils.
- Procédure interne : après réception effective, reporter la référence dans un registre privé, noter le canal, la date, les prestations, le responsable et le statut (reçue / à préciser / devis envoyé / confirmée / en cours / livrée / clôturée / annulée). Répondre au client lors d'une demande de suivi. Ne jamais inscrire des brouillons comme commandes reçues, ni stocker le registre sur GitHub.
- Une consultation automatique du statut réel et un espace administrateur nécessitent un backend authentifié et un stockage privé ; aucune donnée client n'est ajoutée au dépôt public.

## Grille tarifaire validée le 1er janvier 2027
Les prix de départ sont centralisés dans `PRICE_FLOORS` (USD) dans le générateur. Le catalogue, les comparateurs, les formulaires et le panier reprennent la même source. Toutes les formules affichent un prix minimum. Le panier inclut les minima des formules sur devis ; le montant total définitif n'est jamais garanti. Les anciens liens de mentorat (formation programmation) et d'IA (conseil IA) continuent de présélectionner la nouvelle offre ; les routes historiques sont conservées.

## Sélection de formule interactive
Sur chaque fiche, la formule recommandée (ou la première si aucune recommandation) est présélectionnée. Un clic sur la carte, sur son bouton de sélection, ou une navigation au clavier déplace l'unique contour actif. Les deux liens Commander et Demander un devis restent indépendants et conservent la formule associée. Animations désactivées lorsque le navigateur demande une réduction des mouvements.

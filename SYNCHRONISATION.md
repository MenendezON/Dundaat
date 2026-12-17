# Dundaat · Connexion du catalogue

## Préparer la préproduction

1. Sélectionnez le projet Supabase dédié à Dundaat. Vérifiez les migrations déjà appliquées et sauvegardez une base existante.
2. Appliquez les migrations manquantes de supabase/migrations dans l’ordre numérique de 001 à 009. La neuvième attribue des numéros publics à partir de 10001. Elle conserve les identifiants internes. L’espace de stockage arrivages reste privé.
3. Configurez les variables ci-dessous dans l’environnement de déploiement avant la compilation. Conservez les valeurs locales dans .env.local hors du dépôt.

| Variable | Utilisation |
| --- | --- |
| SUPABASE_URL | URL HTTPS du projet |
| SUPABASE_PUBLISHABLE_KEY | Clé publique sb_publishable_ pour Auth et Realtime |
| SUPABASE_SECRET_KEY | Clé secrète sb_secret_ réservée au serveur. Ne jamais la placer dans le navigateur, le dépôt ou une variable NEXT_PUBLIC_ |
| NEXT_PUBLIC_SITE_URL | Origine HTTPS exacte du site, y compris le sous-domaine, pour les partages et la vérification des événements |

4. Dans Supabase Realtime, vérifiez que la publication supabase_realtime inclut version_catalogue. Seul un identifiant de version est utile au navigateur. Les fiches, les mouvements de stock et les membres restent privés. Le navigateur vérifie aussi la version toutes les 15 secondes au premier plan et lors de la reconnexion.
5. Configurez les comptes et les rôles selon README.md. Lancez npm ci puis npm run build et npm start avec Node 24. Utilisez une URL spécifique pour chaque environnement.

## Parcours de recette

- [ ] Créer une boutique de test avec des coordonnées complètes et un membre autorisé. L’activer.
- [ ] Soumettre une fiche avec deux photos. Contrôler son absence avant validation, puis sa présence sur l’accueil, dans le catalogue, dans la boutique et sur sa fiche après validation.
- [ ] Vérifier dans un deuxième navigateur les transitions disponible, réservé et vendu. Tester aussi un lot et une vente partielle. Une fiche vendue conserve son lien et quitte les résultats disponibles.
- [ ] Contrôler une vue à l’ouverture et un clic lors de la demande WhatsApp. Ne pas envoyer de message. Le partage social ne compte pas comme une commande. Les statistiques comptent des événements, sans déduplication par personne.
- [ ] Suspendre la boutique. Vérifier que son adresse publique, celles des fiches et les nouvelles demandes de photos renvoient une erreur 404. Réactiver la boutique et vérifier la réapparition des fiches publiées.
- [ ] Couper puis rétablir le réseau. Vérifier le rafraîchissement sans nouvelle vue. Vérifier également une liste vide.
- [ ] Avant une ouverture publique, configurer une limitation de débit sur /api/evenement et /media, surveiller les abus et vérifier les coûts de trafic. Le catalogue est chargé en une seule réponse pour le MVP.

## Tests inclus

Le script tests/moderation.mjs utilise PGlite et des schémas Auth et Storage simulés. Depuis la racine du projet, installer avec npm install --no-save --package-lock=false @electric-sql/pglite puis lancer node tests/moderation.mjs.

Le test tests/catalogue.py utilise Playwright et un faux service HTTP local sur le port 3310. Installer Playwright et Chromium dans un environnement Python de test. Après compilation, démarrer Next.js sur le port 3100 avec SUPABASE_URL=http://127.0.0.1:3310, SUPABASE_SECRET_KEY=sb_secret_mock et NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3100. Omettre la clé publique pour ce test du mécanisme de secours. Lancer python tests/catalogue.py depuis la racine. Aucune clé réelle n’est nécessaire.

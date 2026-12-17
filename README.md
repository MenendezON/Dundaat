# Dundaat

Accueil de démonstration en français. Données fictives dans `app/demo.ts`, illustrations générées dans `public/demo`. Remplacer les visuels par des photos du stock avant publication. L’indexation est désactivée dans `app/layout.tsx`.

## Exécution locale

Avec Node.js 24 et npm, lancer `npm ci`, puis `npm run dev`. Ouvrir http://localhost:3000. Pour vérifier la production, lancer `npm run build` puis `npm start`.

## Configuration facultative

Garder ces variables publiques absentes en démonstration pour éviter les prises de contact réelles.

- NEXT_PUBLIC_WHATSAPP — numéro de contact Dundaat vérifié, format +2217XXXXXXXX.
- NEXT_PUBLIC_FACEBOOK_PAGE — URL officielle de Déco Addict à confirmer.
- NEXT_PUBLIC_SITE_URL — origine HTTPS de déploiement pour les métadonnées.

La navigation ouvre le catalogue dédié avec ses filtres dans l’URL. Les arrivages utilisent l’ordre des données de démonstration. En mode connecté, les publications les plus récentes apparaissent en premier.

## Fiches produit

Les fiches sont rendues à la demande. La galerie reçoit un tableau de photos (une illustration par article en démo). Les contacts des boutiques fictives restent nuls. Le composant accepte des numéros sénégalais vérifiés distincts pour le téléphone et WhatsApp. Les demandes de livraison restent en mémoire jusqu’au départ de la fiche. Pour tester les aperçus sociaux réels, configurer NEXT_PUBLIC_SITE_URL avant la compilation et rendre les images accessibles sur une adresse publique.

## Boutiques partenaires

La route /boutiques présente les trois boutiques de démonstration. Les pages individuelles /boutiques/[slug] affichent uniquement le stock disponible. Le lien Filtrer conserve la boutique dans le catalogue. La carte Leaflet charge les tuiles OpenStreetMap sur demande. En cas de connexion lente, les fiches restent accessibles par la liste. Le calcul d’itinéraire s’ouvre dans Google Maps.

Avant publication, remplacer les données fictives, vérifier les repères, coordonnées GPS, horaires et numéros +221, puis retirer les mentions de simulation. Vérifier le rendu cartographique sur le réseau cible et la capacité du fournisseur de tuiles avant montée en charge.

## Conditions de vente — projet avant lancement

La page /conditions-de-vente décrit le parcours envisagé. Faire examiner le texte et le parcours WhatsApp par un juriste au Sénégal avant toute vente réelle. Pour chaque partenaire, documenter et afficher l’identité légale et les immatriculations applicables, l’adresse physique, les contacts et l’adresse de retour. Confirmer les conditions de réservation, les taxes, délais, frais, garanties, retours, remboursements et réclamations. Prévoir un récapitulatif rectifiable et une confirmation que le client peut conserver. Compléter les mentions de l’éditeur et les informations sur les données personnelles. Vérifier la version en vigueur des textes avant de remplacer la mention de démonstration.

## Contact

La page /contact prépare un message dans le navigateur sans l’enregistrer en base. Sans numéro WhatsApp valide, la prévisualisation et la copie restent accessibles. Après vérification du numéro de Dundaat, définir NEXT_PUBLIC_WHATSAPP au format +2217XXXXXXXX et reconstruire le site. Le bouton d’ouverture transmet le brouillon à WhatsApp via son lien prérempli. L’utilisateur confirme ensuite l’envoi dans WhatsApp. Cette variable active aussi le bouton flottant de l’accueil. Ne pas utiliser de numéro réel en démonstration.

## Connexion des boutiques

La route /connexion utilise Supabase Auth par lien ou code e-mail. Sans configuration, le formulaire reste désactivé. Voir le guide de synchronisation en fin de document.

1. Définir SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY dans les variables serveur locales et dans Vercel. Utiliser la clé publique sb_publishable_, jamais une clé secrète ou de service.
2. Activer l’authentification par e-mail, fermer les inscriptions publiques et autoriser l’URL exacte NEXT_PUBLIC_SITE_URL/connexion/retour dans Supabase Auth. Pour la connexion par lien, utiliser le même navigateur. Pour les codes de six ou huit chiffres, inclure {{ .Token }} dans le modèle Magic Link quand la personnalisation est disponible. Vérifier le SMTP et les limites d’envoi avant lancement.
3. Créer les comptes autorisés dans Supabase Auth, créer les boutiques avec active=true, puis affecter les utilisateurs dans membres avec actif=true et le rôle gerant ou editeur. Les invitations et affectations sont manuelles à cette étape. Tester sur HTTPS.
4. Vérifier avec deux comptes que chacun ne voit que ses affectations. Désactiver un membre et vérifier la disparition de ses accès au prochain chargement. Chaque future action métier doit contrôler la boutique visée et appliquer ses propres règles RLS.

Le test local tests/access.mjs utilise un PostgreSQL éphémère. Depuis la racine du dépôt, installer la dépendance de test avec npm install --no-save @electric-sql/pglite puis lancer node tests/access.mjs.

## Tableau de bord boutique

Ouvrir /espace/demo pour tester les trois boutiques fictives. Les modifications de stock restent dans le stockage local du navigateur, séparées par boutique. Elles ne changent ni les données Supabase ni les pages publiques. Le bouton de réinitialisation restaure uniquement la boutique sélectionnée.

La route /espace est privée. Appliquer les deux migrations SQL dans l’ordre sur un projet dédié après revue. La seconde définit le premier schéma d’inventaire, les règles de lecture et de modification de disponibilité, et les agrégats sur sept jours. Les gérants et éditeurs ne voient que les fiches de leurs boutiques actives. Le tableau ne liste que les pièces publiées. La modification vérifie aussi le statut précédent pour détecter un changement concurrent. Les rôles clients ne peuvent pas modifier les prix ni les compteurs par cette interface.

Les statistiques de démonstration sont fictives. La vue SQL agrège les événements existants. Aucun message WhatsApp privé n’est lu.

## Ajouter un article

Depuis le tableau de bord, choisir « Ajouter un article ». Un brouillon par utilisateur et boutique est enregistré dans IndexedDB sur l’appareil, photos incluses. Il dépend du navigateur et de son espace disponible. Le bouton de sauvegarde force une écriture. La première photo est la couverture. La démo garde les fiches soumises dans une liste locale indépendante du catalogue.

Appliquer les trois migrations SQL dans l’ordre. Le compartiment privé arrivages reçoit jusqu’à cinq photos par soumission. Formats sources JPEG, PNG et WebP, 12 Mo par fichier au maximum. Le navigateur réduit les photos à 1 200 pixels sur le plus grand côté et 450 000 octets par image. Le serveur vérifie et réencode les fichiers avant dépôt. La soumission utilise un identifiant stable pour les reprises. Prévoir la purge des fichiers isolés après abandon d’un transfert, sans supprimer les photos liées aux fiches. Les demandes en attente restent hors du stock publié jusqu’à validation par l’administration.

## Quantités et ensembles séparables

Appliquer également la migration 202612170004_shared_stock.sql après les trois premières. L’offre définit le mode de vente, le nombre initial, le minimum, un tarif de groupe facultatif et la composition éventuelle. Un groupe de quatre tabourets coûte 50 000 FCFA, cinq coûtent 64 000 FCFA et huit coûtent 100 000 FCFA dans la démo. Les lots indivisibles se comptent par lot. Pour des pièces de même modèle dont l’état diffère, créer des fiches distinctes.

Dans /espace/demo choisir Atelier Baobab, puis Gérer le stock du salon en cuir. Réserver un fauteuil et vérifier /article/5-salon-en-cuir dans le même navigateur. Libérer ce fauteuil pour rétablir l’ensemble. Les mouvements de quantités de démonstration sont partagés dans ce navigateur entre le tableau, les fiches, les boutiques et le catalogue. Ils ne sont pas synchronisés entre appareils. La démonstration reste dissociée de la base partenaire.

Les mouvements sur les offres multiples utilisent un journal par fiche. Réserver et vendre prélèvent sur le disponible, confirmer une vente prélève sur le réservé, libérer rend le réservé et remettre en stock annule une vente. Les mouvements sont agrégés, sans identité de client. Les mêmes pièces peuvent être proposées dans un ensemble ou séparément. Pour plusieurs ensembles identiques, les pièces sont interchangeables. La quantité d’ensembles disponibles est le minimum des quantités entières encore réalisables. Une mise à jour concurrente utilisant une ancienne révision est refusée. La collecte des commandes et la synchronisation du catalogue public réel restent à intégrer. Les soumissions en attente ne sont pas publiées automatiquement.

## Import Excel et CSV

Appliquer la migration 202612170005_import.sql après les quatre précédentes. Elle garantit une référence unique par boutique. Depuis le tableau de bord, choisir Importer. Les modèles publics se trouvent dans public/modeles. Les quatre lignes d’exemple servent à tester la démonstration avec les quatre images du même dossier. Remplacer ces exemples avant utilisation réelle.

Le lecteur accepte la feuille sheet1 du modèle XLSX et les CSV UTF-8 séparés par des points-virgules, des virgules ou des tabulations. Utiliser des valeurs simples, sans formules, dans les colonnes fournies. Limite de 200 fiches, 2 Mo de fichier et 4 Mo de XML utiles. Les colonnes peuvent être déplacées sans modifier leurs intitulés. Entrer les références en texte et garder une référence stable par fiche. Les références ne distinguent pas majuscules et minuscules.

Les fichiers photo sont fournis séparément et numérotés de 1 à 5 par référence. Remplacer une photo en ajoutant un fichier de même numéro. Les images des lignes valides sont reprises lors du remplacement du fichier à référence identique. Vérifier la correspondance avant confirmation. Un brouillon est conservé sur cet appareil par compte et boutique, dans la limite du stockage disponible. La démonstration conserve les soumissions dans le navigateur. Les fiches prêtes sont envoyées séparément pour modération. Après une interruption, vérifier les statuts puis relancer les fiches restantes.

## Publication rapide

Depuis le tableau de bord, ouvrez `/espace/publication-rapide`. Collez une annonce autorisée par fiche après avoir retiré les coordonnées personnelles. Le navigateur analyse le texte localement sans accéder à Facebook. Les règles peuvent manquer des formulations inhabituelles. Vérifiez le prix, le stock, le contenu des lots et les défauts avant de joindre les photos et de soumettre la fiche. Le brouillon prérempli est distinct de celui de la saisie manuelle. La démonstration ne publie rien.

Tests des règles avec Node 24 via `node tests/quick.mjs`.

## Administration · validation des articles

La démonstration locale est accessible depuis /espace/demo ou /admin?demo=1. Cinq exemples complètent les fiches soumises dans ce navigateur. Les décisions de démonstration restent dans IndexedDB.

Pour /admin, appliquez les migrations dans l’ordre jusqu’à 202612170006_moderation.sql. Attribuez via un outil d’administration Supabase de confiance la propriété dundaat_role avec la valeur admin dans app_metadata du compte autorisé. Conservez les autres propriétés existantes. Après connexion par code, ce compte arrive sur /admin. Retirez la propriété pour révoquer les droits.

Les 25 fiches les plus anciennes sont proposées en premier. Le filtre porte sur cette sélection. Les liens privés des photos expirent après 30 minutes. Rechargez la page pour les renouveler. Une décision met à jour la fiche seulement si elle est encore en attente et conserve le compte et la date. Les dix derniers refus apparaissent avec leur motif dans le tableau de bord. Les validations alimentent l’inventaire.

Pour exécuter le test PostgreSQL local, installez @electric-sql/pglite en développement puis lancez node tests/moderation.mjs depuis la racine. Les schémas Auth et Storage sont simulés pour ce test.

## Administration des boutiques

Appliquez la migration 202612170007_boutiques.sql après les six précédentes. Depuis /admin, ouvrez Boutiques partenaires. Les nouvelles boutiques sont inactives. Renseignez leurs coordonnées, associez des comptes Supabase Auth existants par e-mail puis activez la boutique. Aucune invitation automatique. Les deux rôles gardent les permissions de stock prévues par les politiques existantes. Une suspension bloque les accès boutique sans supprimer les membres. Elle ne retire pas les privilèges d’un administrateur global. Rechargez en cas de modification concurrente.

La simulation /admin/boutiques?demo=1 stocke les données dans le navigateur indépendamment du catalogue et des autres écrans de démonstration. Utilisez uniquement des informations fictives. Le lien OpenStreetMap ouvre le dernier repère enregistré ou Dakar par défaut. Les coordonnées sont saisies manuellement.

## Statistiques administrateur

Appliquez la migration 202612170008_statistiques.sql après les sept précédentes. Depuis /admin, ouvrez Statistiques. Le mode /admin/statistiques?demo=1 utilise une simulation indépendante et reproductible. Le compte administrateur est obligatoire pour consulter les agrégats réels.

Les indicateurs de stock comptent les fiches actuellement publiées par statut, toutes boutiques confondues. Les fiches sous le minimum ne figurent dans aucun des trois indicateurs de disponibilité. Les ventes ne sont pas datées par ces compteurs. La période de 7, 30 ou 90 jours comprend la journée en cours à Dakar. Les classements utilisent les vues, puis les clics pour départager les égalités. Ils incluent les événements historiques des boutiques désormais inactives. Le détail quotidien est accessible sous le graphique.

La fonction lit les lignes existantes de public.evenements. Le catalogue statique de démonstration ne produit aucun événement réel. Le mode connecté enregistre les vues et les clics de contact des fiches. Aucun contenu WhatsApp n’est collecté.

## Étape 9 · Catalogue connecté

Sans variables Supabase, le site conserve son mode démonstration. Une configuration partielle échoue explicitement pour éviter de substituer des données fictives au stock. Le guide SYNCHRONISATION.md précise les variables à fournir avant la compilation, les migrations et les contrôles à effectuer sur une préproduction.

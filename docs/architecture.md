# Dundaat · Architecture du MVP

Proposition à valider avant développement. Dakar, prix en FCFA, fuseau Africa/Dakar. Catalogue de boutiques invitées uniquement. Aucun compte acheteur obligatoire.

## 1. Navigation mobile

Quatre entrées en bas d’écran — Accueil, Catalogue, Favoris, Boutiques. Les pages d’aide et la connexion professionnelle restent dans le pied de page. Le retour depuis une fiche restitue la position, la recherche et les filtres du catalogue.

| Route | Contenu et action principale |
| --- | --- |
| / | Logo et sous-titre, « Rien n'est fini, tout recommence ici. », recherche, arrivages, catégories, bons plans, partenaires, « Suivez Déco Addict ». WhatsApp flottant vers le contact Dundaat configuré. |
| /catalogue | Recherche et filtres cumulables dans l’URL. Panneau mobile avec nombre de résultats, réinitialisation et tri par date ou prix. |
| /catalogue/meubles et /catalogue/decoration | Pages indexables « Meubles d’occasion à Dakar » et « Décoration d’occasion à Dakar ». Sous-catégories accessibles par filtre. |
| /article/[slug] | Galerie, « Pièce unique », prix, disponibilité, état, dimensions, défauts, boutique et quartier. WhatsApp fixe, appel, favori, partage Facebook et WhatsApp, demande de livraison. |
| /favoris | Identifiants stockés sur l’appareil. Relire les disponibilités à chaque ouverture. |
| /boutiques et /boutiques/[slug] | Liste puis carte OpenStreetMap sur demande avec attribution. Horaires, quartier, repère, pin, itinéraire, téléphone, WhatsApp et sélection de la boutique. |
| /notre-histoire, /faq, /conditions-de-vente, /contact | Origine wolof, seconde vie, paiement, retrait, livraison et contacts. Conditions à faire valider avant diffusion. |
| /connexion, /espace | Connexion sur invitation, inventaire, changement de disponibilité en une action avec possibilité d’annuler. |
| /espace/nouveau, /espace/articles/[id], /espace/import, /espace/publication-rapide | Saisie mobile, édition, import CSV/XLSX et préparation depuis du texte collé. |
| /admin, /admin/boutiques, /admin/validation | Vues et clics WhatsApp par période et boutique, invitations, suspension, file de validation et motif de refus. |

**Parcours en deux gestes.** Touchez la carte « Buffet en teck », puis « Commander sur WhatsApp ». Le téléphone ouvre la conversation avec la boutique. Exemple de message prérempli —

> Bonjour, le buffet en teck à 45 000 FCFA est-il toujours disponible ? [lien public de la fiche]

Le client décide de l’envoi. Aucune réservation automatique. Pour une livraison, ajouter zone et repère au message après prévisualisation. Ne pas enregistrer l’adresse dans la base, les URL du site ou les statistiques. La boutique confirme le tarif. Paiement à la livraison ou au retrait en magasin. Sur une pièce réservée, proposer de vérifier sa disponibilité. Sur une pièce vendue, afficher des alternatives et retirer la commande.

**Catalogue.** Meubles — salon, chambre, cuisine, bureau, rangement. Décoration — miroirs, luminaires, tableaux, tapis, vaisselle, objets. Électroménager désactivé au départ. États — comme neuf, très bon, bon, à rénover. Filtres par catégorie, prix min/max, état, boutique, quartier et disponibilité. Afficher les disponibles par défaut. Raccourcis stricts sous 25 000 ou 50 000 FCFA. Proposition pour les bons plans — disponibles sous 25 000 FCFA, sans remise inventée.

## 2. Schéma relationnel proposé

Supabase Postgres. PK = clé primaire, FK = référence, U = unique. Identifiants UUID, dates en timestamptz. Les flèches indiquent les références via les colonnes FK.

```mermaid
erDiagram
  utilisateurs ||--o{ membres : rejoint
  boutiques ||--o{ membres : autorise
  quartiers ||--o{ boutiques : situe
  boutiques ||--o{ articles : propose
  categories ||--o{ articles : classe
  articles ||--o{ photos : illustre
  articles ||--o{ validations : recoit
  articles ||--o{ evenements : mesure
  boutiques ||--o{ imports : charge
  imports o|--o{ articles : produit
```

| Table | Colonnes clés et contraintes |
| --- | --- |
| auth.users | Identité Supabase Auth. Source des utilisateurs du diagramme. |
| administrateurs | user_id PK/FK auth.users. Gestion exclusivement privilégiée. |
| membres | boutique_id FK, user_id FK auth.users, rôle gérant ou éditeur, actif. PK composée des deux références. |
| quartiers | id PK, nom, commune, U(commune, nom). |
| boutiques | id PK, slug U, nom, quartier_id FK, adresse, repere, latitude, longitude, horaires JSONB, telephone, whatsapp, active. Coordonnées obligatoires avant activation. |
| categories | id PK, parent_id FK categories facultatif, slug U, libelle_fr, active, ordre. |
| articles | id PK, boutique_id FK, categorie_id FK, import_id FK facultatif, reference, slug stable U, titre, description, defauts, prix_fcfa entier positif, etat, dimensions_cm JSONB, moderation, disponibilite, revision, created_at, updated_at, published_at. U(boutique_id, reference). |
| photos | id PK, article_id FK, chemin U, position, texte_alt, largeur, hauteur. U(article_id, position). La première sert de couverture. |
| validations | id PK, article_id FK, revision, admin_id FK administrateurs, decision, motif, date. Historique append-only. |
| imports | id PK, boutique_id FK, auteur_id FK auth.users, empreinte, statut, erreurs JSONB, date. U(boutique_id, empreinte). |
| evenements | id PK, article_id FK, type vue ou clic_whatsapp, date. Aucun texte de message, numéro ou adresse. |

**Règles métier.** Brouillon → en attente → publié ou refusé. Un refus motivé retourne à la boutique pour correction. Toute modification éditoriale incrémente la révision et remet la fiche en attente après soumission. L’administrateur valide uniquement la révision consultée. La disponibilité (disponible, réservé, vendu) évolue séparément. Un changement invalide immédiatement les listes et la fiche. Exclure les vendus des arrivages, conserver leurs liens avec le statut. Verrouiller les transitions concurrentes par contrôle de version.

**Accès.** Activer les politiques par ligne sur toutes les tables et le stockage. Public limité aux champs publics des boutiques actives et de leurs articles publiés. Membre actif limité à ses boutiques. Fonctions transactionnelles pour changer le statut et valider, sans droit de modifier son propre rôle. Originaux privés, dérivés publics uniquement après validation, suppression à la dépublication. Secrets privilégiés exclusivement côté serveur. Tester les accès croisés entre deux boutiques et l’accès anonyme aux brouillons. Endpoint serveur limité en fréquence pour les événements, agrégats réservés à l’administration. Un clic ne mesure ni l’envoi ni une vente.

**Recherche et index.** Normaliser accents et casse dans une colonne de recherche entretenue à l’écriture. Index GIN pg_trgm sur titre et termes de catégorie, préfixes pour requêtes courtes. Tester « canape », « canpaé » et « mirroir ». Index partiels des publiés par disponibilité et date, catégorie et prix, boutique et disponibilité. Pagination par curseur avec id comme second critère. Indexer aussi les FK et les événements par article et date.

## 3. Mise en œuvre prévue

- Next.js App Router sur Vercel, Tailwind CSS, TypeScript. Composants serveur pour listes et fiches. Composants interactifs limités aux filtres, favoris, galerie, carte et formulaires. Dictionnaires fr, wo, en avec repli fr, libellés par clé et formatage fr-SN. Validation native des expressions wolof avant diffusion.
- Supabase Auth, Postgres et Storage. Téléphones normalisés au format +221 suivi de neuf chiffres commençant par 7. Accepter les espaces, afficher +221 7X XXX XX XX. Liens wa.me en chiffres seuls. Vérifier manuellement les numéros partenaires avant activation.
- Saisie en moins d’une minute à tester sur Android. Photos multiples, titre, catégorie, prix, état, dimensions et défauts ou confirmation explicite de leur absence. Boutique préremplie, brouillon local en cas de coupure. Vérifier format et taille au serveur, retirer les métadonnées GPS. Reprise des envois interrompus.
- Import CSV/XLSX avec modèle, aperçu et erreurs par ligne. Référence boutique pour éviter les doublons, photos associées par référence. Créer des brouillons si incomplets. Publication rapide par extraction locale du prix, titre et dimensions du texte fourni, ajout manuel des photos, relecture puis validation habituelle. Aucun scraping. Charger le plugin Facebook Page officiel sur demande avec lien direct de secours après confirmation de l’URL de Déco Addict.
- PWA avec manifeste, icônes, service worker et écran hors connexion. Cache des ressources statiques et miniatures uniquement. Hors ligne, signaler que le stock est à reconfirmer. Ne jamais cacher les pages privées. WebP via Next Image, tailles adaptées, première photo prioritaire et autres différées. Cibles de 44 px minimum, focus visible, statuts en toutes lettres. Mesurer Lighthouse mobile > 85 sur accueil, catalogue et fiche, puis tester sur Android en 3G et après coupure.
- SEO en rendu serveur. Titre d’accueil « Dundaat | Meubles et déco de seconde main à Dakar ». Description avec sous-titre et slogan. URL canonique par catégorie et article, sitemap des pages publiques, filtres et pages privées hors index. JSON-LD Product avec offre XOF et disponibilité fidèle, LocalBusiness pour chaque boutique. Open Graph dynamique avec photo réelle, titre, prix et Dundaat. Visuel de marque par défaut.
- Démonstration isolée de la production. Prévoir 20 articles et 3 boutiques fictives, différents états et statuts, prix aux seuils de filtre. Désactiver tout envoi vers des numéros non vérifiés. Ne jamais présenter les photos de démonstration comme preuves de stock réel.

## 4. Ordre de livraison

Validation de la charte et du schéma → accueil avec jeu de démonstration → catalogue → fiche et favoris → boutiques → pages d’information → espace boutique → administration → contrôles, guide Vercel et checklist. Présenter chaque page séparément pour accord avant la suivante.

Phase 2 seulement — rattacher ultérieurement commandes et paiements à l’article et au vendeur, isoler les adaptateurs PayTech/CinetPay, étendre les profils aux particuliers et ajouter alertes, avis, abonnements, mises en avant et intégration Meta sous accord. Aucun de ces modules dans le MVP.

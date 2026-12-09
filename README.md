# SONEB – Gestion commerciale

Application web de gestion commerciale de la Société Nationale d'Eau de Benichab (Nouakchott) : clients, fournisseurs, produits, devis, factures, bons de livraison, avoirs, règlements, relevés, stock, inventaire et situation générale.

Tout tient dans **`index.html`** (un seul fichier). Les données sont enregistrées dans **Supabase** (projet `lthyhnifgjwxpyvoragw`), dans les tables préfixées `soneb_`.

## Mettre en ligne avec GitHub Pages

1. Déposez `index.html` à la racine de ce dépôt (bouton **Add file → Upload files**, puis **Commit changes**).
2. Ouvrez **Settings → Pages**. Dans *Build and deployment*, choisissez **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
3. Après une à deux minutes, l'application est disponible à l'adresse :
   **https://nkthitech-dotcom.github.io/soneb-gestion/**

Pour une mise à jour, déposez simplement le nouveau `index.html` à la place de l'ancien.

## Comptes et accès

- La connexion se fait par email et mot de passe (Supabase Auth). Les inscriptions libres ne sont pas utilisées.
- Pour ajouter une personne :
  1. dans Supabase, **Authentication → Users → Add user** (email + mot de passe) ;
  2. dans l'application, **Paramètres → Comptes ayant accès**, saisir son email et choisir le rôle.
- Seuls les comptes listés dans `soneb_membres` voient les données (sécurité au niveau des lignes).
- Rôle *Administrateur* : gère les comptes, voit le journal des modifications, peut tout supprimer.

## Base de données

| Table | Contenu |
| --- | --- |
| `soneb_records` | une ligne par client, facture, règlement, mouvement de stock… (`collection`, `id`, `data` en JSON) |
| `soneb_settings` | compteurs de numérotation, paramètres société, seuils de stock |
| `soneb_membres` | comptes autorisés et leur rôle |
| `soneb_journal` | historique de chaque création, modification et suppression (ancienne et nouvelle valeur) |

Vues lisibles dans l'éditeur de tables Supabase : `soneb_v_clients`, `soneb_v_factures`, `soneb_v_reglements_clients`, `soneb_v_fournisseurs`, `soneb_v_factures_fournisseurs`, `soneb_v_produits`.

Le schéma SQL complet a été fourni à part (`SONEB_installation_Supabase.sql`).

## Sauvegarde

- Les données sont enregistrées en continu dans Supabase ; le journal permet de retrouver une valeur modifiée ou supprimée.
- Le bouton **Sauvegarder** du menu télécharge en plus une copie complète (JSON). **Restaurer une sauvegarde** recharge un tel fichier, y compris une sauvegarde faite avec l'ancienne version locale de l'application.
- Sans connexion Internet, les saisies restent en attente dans le navigateur et partent dès le retour du réseau (indicateur en haut à droite).

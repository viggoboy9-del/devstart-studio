# DevStart Studio

Studio web de création et de gestion de projets HTML, CSS et JavaScript.

## Espace de publication

- Import de fichiers, dossiers et archives ZIP.
- Création de portfolios, pages événement et catalogues à partir de modèles.
- Analyse du projet et aperçu avant publication.
- Recherche, tri, duplication et export ZIP des sites.
- Éditeur avec brouillons locaux, historique et restauration des versions.
- Import d’un ZIP dans un brouillon en fusionnant ou en remplaçant ses fichiers.
- Publication automatique facultative après dix secondes d’inactivité dans l’éditeur.

## Stockage

La version web déployée conserve les sites et brouillons dans IndexedDB sur l’appareil utilisé. Les liens de sites locaux ne rendent pas leurs fichiers accessibles aux autres appareils.

Le modèle relationnel Supabase se trouve dans `supabase/devstart-schema.sql`. Il contient les comptes, projets, versions, fichiers, événements, modèles et brouillons. Le modèle a été appliqué au projet DevStart Studio et trois modèles ont été ajoutés.

`server/devstart-repository.js` fournit les opérations de données pour un pool PostgreSQL fourni par le serveur. Ce module n’est pas relié aux pages web déployées. La synchronisation des comptes et l’hébergement partagé restent à intégrer.

## Déploiement

Vercel utilise le dossier `public` comme sortie statique. Les routes de sites locaux sont redirigées vers le lecteur de sites.

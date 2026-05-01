# Document d’architecture « CT 1-13 » (référence PDF)

Le fichier source [`data/Architecture et outils administration CT V2.pdf`](../data/Architecture%20et%20outils%20administration%20CT%20V2.pdf) est une exportation Google Docs (titre d’origine : *Architecture et outils administration CT 1-13.docx*). Il complète le cahier des charges fonctionnel côté **bornes / cartels** et **outils d’administration**.

## Intégration dans ce dépôt

Lorsque une version **texte** ou **DOCX** du même contenu est disponible, croiser les points suivants avec le code et ajuster si besoin :

- Champs obligatoires des **cartels** (libellé, numéro, MAC, IP, statut, mode kiosque/test, langue par défaut).
- Règles d’**identification** des bornes (numéro vs MAC) et politique de **sécurité réseau**.
- **Workflows** d’administration (rôles, validations, journaux) au-delà de l’historique déjà stocké sur chaque cartel.
- Exigences **CT 1-13** spécifiques (plages numériques, intégrations tierces, formats d’export).

## État actuel de l’application

L’implémentation couvre les flux principaux décrits dans le plan produit : CRUD espèces (sections multilingues), CRUD cartels, liaison many-to-many, médias, auth JWT (cookie), dashboard statistiques, export/import JSON (espèces + cartels), kiosque PWA, OpenAPI.

Les détails exclusivement présents dans le PDF (schémas, listes CT numérotées) doivent être **repris manuellement** ici ou dans des tickets une fois le texte extractible.

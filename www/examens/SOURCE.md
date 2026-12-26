# Sujets d'examen national (physique-chimie, 2BAC PC)

## Ce que contient ce dossier

- `examens.json` : la liste des sujets (année, session, fichier, pages, poids). L'app la lit.
- Les PDF eux-mêmes ne sont pas ici : ils sont dans `sujets/` à la racine du dépôt, donc
  **hors de `www/`**, pour ne pas être embarqués dans l'APK (36 sujets, 66 Mo).

## Comment un sujet arrive sur le téléphone

1. L'élève ouvre un sujet depuis l'écran « Examens ».
2. L'app le télécharge depuis
   `https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/sujets/<fichier>`
   et l'enregistre dans le dossier de données de l'application (Capacitor Filesystem).
3. À la deuxième ouverture, le fichier est lu sur le téléphone : ça marche sans réseau.
   La pastille de la liste passe de « à télécharger » à « déjà sur le téléphone ».

Le fichier gardé est le PDF d'origine, octet pour octet. Aucune recompression, aucune conversion
en texte : ce sont des pages image, elles se lisent, elles ne se cherchent pas.

## Ajouter une session (sans reconstruire l'APK)

1. Déposer le PDF dans `sujets/`, nommé `spc-<année>-<normale|rattrapage>.pdf`.
2. Ajouter un objet dans `sujets` de `examens.json` :

```json
{ "id": "spc-2026-normale", "year": 2026, "session": "normale",
  "file": "spc-2026-normale.pdf", "pages": 7, "bytes": 1900000 }
```

3. Mettre à jour `meta.updated_at`, puis publier. L'app lit aussi la liste sur `main` : un nouveau
   sujet apparaît chez les élèves sans reconstruire l'APK, puisqu'il est téléchargé à l'ouverture.

## Réglages utiles

- `meta.base` : l'adresse où les PDF sont servis. À changer seulement si les fichiers déménagent.
- L'ordre d'affichage est l'année décroissante ; les deux sessions d'une même année sont côte à côte.
- Filtres de l'écran : « Toutes les années » / une année, et « Les deux sessions » / normale /
  rattrapage.

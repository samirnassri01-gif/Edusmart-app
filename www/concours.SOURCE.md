# Concours après le bac (section de l'écran Examens)

## Ce que contient ce dossier

- `concours.js` : l'écran. Il s'affiche dans la vue « Examens », juste après les sujets
  d'examen national. Il ne remplace rien : il ajoute une section.
- `concours.json` : la seule source des données (écoles, dates, sujets). Aucun chiffre n'est
  recopié dans le code.

## Ce que l'écran montre

- Onglet « Les écoles » : huit écoles qui recrutent après un bac scientifique, avec les dates de
  la campagne 2026-2027, ce qu'il faut réviser, et une réserve quand une information manque.
- Onglet « Les sujets » : pour chaque école, les sessions depuis 2020 avec un statut honnête
  (sujet disponible, une seule matière, application seulement, non trouvé, pas d'écrit).

## Ce que l'écran ne montre jamais

Aucun corrigé, aucun barème détaillé, aucune valeur de résultat. La règle vaut pour le dépôt
comme pour l'APK : ce qui est publié ici est ce que l'élève peut voir.

## D'où viennent les données

- Les dates viennent des notices officielles des écoles (ENSA, ENSAM, ENCG, FST, EST, ISCAE, ENS),
  chacune ouverte et lue. La campagne 2026-2027 est la dernière publiée : l'écran le dit en haut,
  et renvoie vers enssup.gov.ma et cursussup.gov.ma pour la campagne suivante.
- Les sujets viennent de sites d'annales privés, jamais des écoles. Les liens marqués
  `lien_pdf_origine: "annales"` sont des PDF ouverts et vérifiés ; les autres années n'ont pas de
  lien, pour ne pas faire croire à un document qu'on n'a pas ouvert.
- Le format ENSAM 2026 (deux épreuves de 1 h 45) vient d'un site tiers : il est signalé comme non
  officiel dans le texte, jamais présenté comme la règle de l'école.
- ISPITS n'a aucune source officielle retrouvée : l'école est affichée avec cette réserve.

## Mettre à jour sans reconstruire l'APK

1. Modifier `concours.json` (écoles, dates, statuts, liens).
2. Changer `meta.updated_at` : l'app relit la version publiée sur `main` au démarrage et remplace
   la copie embarquée si la date diffère.
3. Publier sur `main`. Rien à reconstruire : l'écran lit le JSON local puis la version à jour.

## Ajouter une année de sujets

Ajouter un objet dans `sujets` avec `annee`, `ecole`, `statut`, `detail`, `lien_pdf` (ou `null`),
`lien_annales` et `source`. Les statuts attendus : « Sujet disponible », « Une seule matière »,
« Application seulement », « Non trouvé », « Pas d'écrit », « Pas d'épreuve ».

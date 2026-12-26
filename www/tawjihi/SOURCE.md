# Tawjihi : écoles, seuils et calculateur

## Ce que contient ce dossier

- `tawjihi.json` : la seule source des chiffres (écoles, seuils, formules, frais, sources).
  L'app ne recopie aucun chiffre dans son code : tout est lu ici.
- `../tawjihi.js` : l'écran (liste des écoles + calculateur). Il lit `formula_id` de chaque école
  et applique la formule correspondante du JSON.

## Mettre à jour un seuil (sans reconstruire l'APK)

1. Ouvrir `tawjihi.json`, section `schools`, chercher l'école par son `id`.
2. Dans `thresholds`, la ligne de la filière concernée : changer `value`, `year`, `source_id`,
   `confidence`. Les quatre champs sont obligatoires : un seuil sans `year` ou sans `source_id`
   n'est **pas** affiché par l'app (elle bascule sur « ne publie pas de seuil »).
3. Ajouter la source dans `sources` si elle est nouvelle (`publisher`, `title`, `url`, `date`, `read`).
4. Mettre à jour `meta.updated_at` (date du jour) : l'app affiche cette date sous le titre.
5. Publier le fichier. L'app lit la copie embarquée **et** la même adresse sur `main`
   (`https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/tawjihi/tawjihi.json`) :
   une correction de seuil arrive chez les élèves sans reconstruire l'APK.

Quand les seuils de la campagne suivante tombent (entre le 14 et le 25 juillet), on garde l'ancienne
valeur avec `year` inchangé : l'app affiche alors « Seuil de {année}. Celui de {campagne} n'est pas
encore publié. » Elle ne bascule jamais sur une valeur non sourcée.

## Retirer ou marquer une école

- Retirer sans effacer l'entrée : ajouter `"hidden": true` à l'école. Elle disparaît de l'écran,
  la donnée reste dans le fichier.
- Marquer une entrée à vérifier : ajouter `"verification": "à vérifier"` ; le champ est prévu pour
  un futur badge. La liste des privés en cours d'accréditation pourra ainsi être signalée sans
  toucher au code.

## Formules (déjà décrites dans le JSON)

- `F1` : 0,75 × N + 0,25 × R (écoles sélectives)
- `F2` : 0,50 × N + 0,25 × R + 0,25 × CC (moyenne du bac, facultés à accès ouvert)
- `F3` : 0,75 × N + 0,25 × R, coefficient `k` non publié : l'app affiche la note de base et refuse
  de comparer.

Une nouvelle formule se décrit dans `formulas` et s'applique en ajoutant sa ligne dans le calcul de
`tawjihi.js` (une seule fonction, `computeNote`).

## Ce que l'écran n'affiche jamais

Une probabilité d'admission, un seuil sans année, un seuil sans source, une comparaison avec une
autre filière que celle de l'élève, un résultat partiel quand une note manque, un montant de frais
présenté comme fixe quand la source donne une fourchette.

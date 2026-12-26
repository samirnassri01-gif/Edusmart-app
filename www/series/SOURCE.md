# Séries d'exercices (PDF) — provenance et mode d'emploi

## Ce que contient ce dossier

- `series.json` : la liste des séries affichées dans la section « Séries d'exercices » de l'app.
- `pdf.min.js`, `pdf.worker.min.js` : lecteur PDF pdf.js 3.11.174 (build « legacy »), Apache-2.0,
  Mozilla. Récupéré depuis `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/legacy/build/`.
  - `pdf.min.js` sha256 `978fd1b2d134a98e98966186a97777bebf87d8e770dadab1ece3687e21a5aa6c` (377 116 octets)
  - `pdf.worker.min.js` sha256 `38cde5311957b86bc3669f93e7d2566de333a90055ed6635bef60d9bf00e96f2` (1 133 660 octets)
  Il sert uniquement à afficher le PDF à l'écran ; il ne modifie jamais le fichier.

## Les PDF

Les fichiers sont ici, tels quels, sans recompression : `rc-16-exercices.pdf`,
`rc-ordre-correction.pdf`, `rl-16-exercices.pdf`, `rl-ordre-correction.pdf`.
L'app les affiche avec pdf.js : dans l'APK ils sont lus depuis l'app (hors ligne), et pour une
série ajoutée après l'installation, depuis la même adresse sur `main`
(`https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/series/<fichier>`).
Une copie de secours existe aussi sur Google Drive (partage « toute personne disposant du lien »).

| Série | Fichier d'origine | Taille | md5 | ID Drive |
| --- | --- | --- | --- | --- |
| RC, 16 exercices | `serie_RC_16_exercices.pdf` | 1 468 739 | `44532b897b569555077d905a83ccdca6` | `1R3bTGWT-eKSqzWwQVu-jRD_CZ6pyx8g_` |
| RC, ordre de correction | `ordre_correction.pdf` | 83 457 | `020d7c0501b600220a3bd4afc885b95a` | `1IV_OjSB3PNbvU7k_fD-E2lCpe8iWyYzC` |
| RL, 16 exercices | `serie_RL_16_exercices.pdf` | 1 445 626 | `fe7c46c54d370980f20333e5dc3c8904` | `1_dGEKXjyjD-gg5l07oKUaXKrEV_IKmq5` |
| RL, ordre de correction | `rl_ordre_correction_dipole_rl.pdf` | 66 463 | `bfd5a9ac84699ad27f9f166dbe550b94` | `1F5TNL38pqk37IPfaMY4SJ6iTbwDpg-8s` |

Les quatre PDF ont été téléchargés depuis Drive après dépôt et comparés octet par octet aux originaux :
md5 identiques. Aucune recompression, aucune retouche.

## Ajouter une série (sans toucher au code)

1. Déposer les deux PDF sur Drive, clic droit > Partager > Toute personne disposant du lien > Lecteur.
2. Récupérer l'ID de chaque fichier dans son lien : `https://drive.google.com/file/d/<ID>/view`.
3. Ajouter un objet dans `series` de `series.json` :

```json
{
  "id": "rlc",
  "title": "Série RLC",
  "subtitle": "12 exercices",
  "level": "2BAC",
  "subject": "Physique",
  "chapter": "Oscillations libres — RLC",
  "pages": 12,
  "pdfUrl": "https://drive.usercontent.google.com/download?id=<ID serie>&export=download",
  "driveUrl": "https://drive.google.com/file/d/<ID serie>/view",
  "fixUrl": "https://drive.usercontent.google.com/download?id=<ID correction>&export=download",
  "fixDriveUrl": "https://drive.google.com/file/d/<ID correction>/view",
  "fixPages": 1
}
```

4. Publier. L'app lit `series.json` embarqué et, si le réseau répond, la même liste sur `main` :
   une série ajoutée sur `main` apparaît sans reconstruire l'APK, parce que `pdfUrl` pointe vers
   `raw.githubusercontent.com` (qui répond en `Access-Control-Allow-Origin: *`).

À éviter pour `pdfUrl` : un lien Drive `drive.usercontent.google.com/download?...&export=download`
renvoie `Content-Disposition: attachment`, que le navigateur refuse de lire en fetch (testé : échec
CORS côté page). Un lien Drive `/view` ne s'affiche pas non plus dans le lecteur intégré : il ne
sert que de secours « Ouvrir dans Drive » (`driveUrl` / `fixDriveUrl`).

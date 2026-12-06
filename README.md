# EduSmart — Prof Samir (2BAC PC)

App d'élèves (Firebase Auth + Firestore), empaquetée en APK avec Capacitor via GitHub Actions.
AppId: `com.bachsam.edusmart` (séparé d'EduGen: `com.bachsam.edugen`).

## Fichiers
- `www/index.html` — page unique, charge les scripts dans l'ordre.
- `www/css/app.css` — styles.
- `www/js/firebase-config.js` (1) config Firebase + ADMIN_EMAIL
- `www/js/data.js` (2) chapitres, packs, types
- `www/js/util.js` (3) fonctions utilitaires
- `www/js/auth.js` (4) inscription / connexion
- `www/js/contents.js` (5) contenus, j'aime, commentaires, favoris, progression
- `www/js/pack.js` (6) Pack (Firestore `packContents`) + import EduGen
- `www/js/groups.js` (7) groupes
- `www/js/teacher.js` (8) espace professeur
- `www/js/app.js` (9) démarrage et navigation
- `firestore.rules` — règles Firestore (à copier dans la console Firebase)
- `.github/workflows/build.yml` — Actions > Build Android APK (EduSmart) > Run workflow. APK dans Artifacts.

## Import EduGen
Espace prof > « Import EduGen »: colle un JSON `{"items":[{"subject":"Physique","chapter":"Dipôle RC","contentType":"exercice","title":"...","description":"...","body":"...","link":"https://..."}]}`.
Les éléments arrivent « pending »; tu les approuves dans l'onglet Pack.
contentType: cours, resume, video, exercice, correction, national, quiz.

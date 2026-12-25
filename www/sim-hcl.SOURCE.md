# sim-hcl.js — provenance

Ne pas modifier ce fichier à la main.

- Source unique : dépôt `samirnassri01-gif/edugen-ai`, fichier `index.html`, bloc `<script>` intitulé
  « Simulation : acide chlorhydrique et métaux ».
- Commit de référence : `5446ca819ea6a99ea5f083168a8d72bd3969fab8` (branche `main`, 25 décembre 2026).
- Bloc extrait : 13 533 octets, sha256 `926acdf65419128feb5607deda23cd79e20f33c05fb5098afdc5b6b42e193332`.
  Le même bloc est celui livré dans l'APK EduGen build 246, validé par Bach : empreinte identique.
- Copie dans EduSmart : `www/sim-hcl.js`, identique octet pour octet (md5 `84be2981ce0f04f3520f6b0ff013b4bb`).

## Mettre à jour

```bash
curl -s -o /tmp/eg-index.html \
  "https://raw.githubusercontent.com/samirnassri01-gif/edugen-ai/<COMMIT>/index.html"
python3 - <<'EOF'
src = open('/tmp/eg-index.html', encoding='utf-8').read()
i = src.find('/* ===== Simulation : acide chlorhydrique et métaux =====')
a = src.rfind('<script', 0, i); b = src.find('</script>', i)
open('/downloads/labo-hcl/www/sim-hcl.js', 'w', encoding='utf-8').write(src[a + len('<script>'):b])
EOF
sha256sum /downloads/labo-hcl/www/sim-hcl.js
```

Puis remplacer `www/sim-hcl.js` dans le dépôt et vérifier que l'empreinte a changé.

## Ce qu'EduSmart ajoute autour (dans www/index.html)

- un objet `window.__egSims` minimal (`{list, open, inject}`), que le module utilise pour s'enregistrer ;
- `renderLabo()` : l'écran « Laboratoire », qui monte la simulation dans `#laboHost` ;
- `laboCard()` : la carte posée dans le chapitre 3AC « Réactions de quelques métaux avec les solutions
  acides et basiques » et l'entrée « Laboratoire » du menu Plus ;
- une feuille de style `#laboHost` pour les classes `card`, `cardh`, `mu`, `sec`, `btn` du module ;
- le film de l'expérience est livré dans `www/hcl-film.mp4` (10 255 919 octets, sha256
  `575c5d0b3b4c1dd22e2f9e7448e9ded228e9c30ec11c5c3535d6dcb56959d950`), identique à celui du build 246
  d'EduGen ; le bouton « Voir le film de l'expérience » du module le lit en relatif.

#!/bin/sh
# Import du chapitre « Acides et bases » (2BAC PC) et rattrapage des six documents
# qui n'ont pas de champ level. A lancer depuis Cloud Shell, avec le compte
# proprietaire du projet :
#   sh -c "$(curl -s https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/import_acides.sh)"
# Le jeton vient du serveur de metadonnees de Cloud Shell (aucun secret ici).
set -e
PROJ=edusmart-957f9
BASE="https://firestore.googleapis.com/v1/projects/$PROJ/databases/(default)/documents"

echo "== 1. jeton"
TOKEN=$(curl -s -H "Metadata-Flavor: Google" http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token | python3 -c "import sys,json;print(json.load(sys.stdin).get('access_token',''))")
if [ -z "$TOKEN" ]; then echo "ARRET : pas de jeton"; exit 1; fi
echo "jeton recu (${#TOKEN} caracteres)"

echo "== 2. document de la serie (pack eleve 2BAC)"
cat > /tmp/doc.json <<'JSON'
{"fields":{
 "title":{"stringValue":"Serie — Acides et bases — 16 exercices"},
 "description":{"stringValue":"Seize exercices d'entrainement sur les acides et les bases, un par page, avec les donnees et les questions. Le corrige n'est pas dans le pack eleve."},
 "contentType":{"stringValue":"exercice"},
 "chapter":{"stringValue":"Acides et bases"},
 "subject":{"stringValue":"Physique"},
 "level":{"stringValue":"2BAC"},
 "packId":{"stringValue":"pack-2bac-pc"},
 "link":{"stringValue":"https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/sujets/acides-bases-2bac-pc-16-exercices.pdf"},
 "status":{"stringValue":"approved"},
 "accessType":{"stringValue":"approved"},
 "source":{"stringValue":"manuel"},
 "allowedGroups":{"arrayValue":{}},
 "allowedUsers":{"arrayValue":{}},
 "createdBy":{"stringValue":"import-acides-bases"},
 "createdAt":{"timestampValue":"2026-12-29T20:30:00Z"}
}}
JSON
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" \
  -d @/tmp/doc.json "$BASE/packContents?documentId=acides-bases-serie-16" -o /tmp/out.json
python3 - <<'PY'
import json
d = json.load(open('/tmp/out.json'))
if 'error' in d:
    print('ECHEC creation :', str(d)[:400])
else:
    print('document cree :', d.get('name'))
PY

echo "== 3. rattrapage des six documents sans level"
for ID in 0G1luN7vMSNt2iRD52gs 9Ls2vrOWm01PM1l21Ln6 AMujFgHLqReCLnby7zdy FiQnZJxAhiD4rHyEB0ga c8q9WSkfvySdvRMyby9U n0qypX8VagD8kMkxoUQn; do
  curl -s -X PATCH -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" \
    -d '{"fields":{"level":{"stringValue":"2BAC"}}}' \
    "$BASE/packContents/$ID?updateMask.fieldPaths=level" -o /tmp/u.json
  python3 - "$ID" <<'PY'
import json, sys
d = json.load(open('/tmp/u.json'))
print(sys.argv[1], '->', 'ok' if 'error' not in d else ('ECHEC ' + str(d)[:200]))
PY
done

echo "TERMINE"

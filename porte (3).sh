#!/bin/sh
# Porte des corrections, en une commande depuis Cloud Shell :
#   sh -c "$(curl -s https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/porte.sh)"
# 1) deploie firestore.rules du depot comme jeu de regles actif
# 2) depose les trois pages d'ordre de correction dans Firestore (collection corrections)
# Le jeton vient du serveur de metadonnees de Cloud Shell (aucun secret ecrit ici).
set -e
RAW=https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main
PROJ=edusmart-957f9

echo "== 1. jeton"
if [ -z "$TOKEN" ]; then TOKEN=$(gcloud auth print-access-token 2>/dev/null || true); fi
if [ -z "$TOKEN" ]; then TOKEN=$(curl -s -H "Metadata-Flavor: Google" http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token | python3 -c "import sys,json;print(json.load(sys.stdin).get('access_token',''))" || true); fi
echo "longueur du jeton : ${#TOKEN}"
if [ -z "$TOKEN" ]; then echo "ARRET : pas de jeton"; exit 1; fi

echo "== 2. regles"
curl -s "$RAW/firestore.rules" -o /tmp/firestore.rules
python3 -c "import json;c=open('/tmp/firestore.rules').read();json.dump({'source':{'files':[{'name':'firestore.rules','content':c}]}},open('/tmp/rs.json','w'));print('octets de regles :',len(c))"
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" -d @/tmp/rs.json "https://firebaserules.googleapis.com/v1/projects/$PROJ/rulesets" -o /tmp/rs_out.json
RS=$(python3 -c "import json;print(json.load(open('/tmp/rs_out.json')).get('name',''))")
echo "jeu de regles : $RS"
if [ -z "$RS" ]; then echo "ECHEC creation du jeu de regles :"; head -c 600 /tmp/rs_out.json; echo; exit 1; fi
printf '{"release":{"name":"projects/%s/releases/cloud.firestore","rulesetName":"%s"}}' "$PROJ" "$RS" > /tmp/rel.json
curl -s -X PATCH -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" -d @/tmp/rel.json "https://firebaserules.googleapis.com/v1/projects/$PROJ/releases/cloud.firestore" -o /tmp/rel_out.json
python3 -c "import json;d=json.load(open('/tmp/rel_out.json'));print('release :', d.get('name'), '->', d.get('rulesetName'))" || head -c 600 /tmp/rel_out.json
echo "REGLES_DEPLOYEES"

echo "== 3. depot des corrections"
curl -s "$RAW/deposit_corrections.py" -o /tmp/dep.py
TOKEN=$TOKEN python3 /tmp/dep.py
echo "PORTE_TERMINEE"

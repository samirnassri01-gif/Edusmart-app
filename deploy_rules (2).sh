#!/bin/sh
# Deploie firestore.rules du depot comme jeu de regles actif du projet edusmart-957f9.
# A lancer depuis Cloud Shell, dans un clone du depot : sh deploy_rules.sh
set -e
cd /tmp/app
git pull -q origin main
python3 - <<'PY'
import json
c = open('firestore.rules').read()
json.dump({'source': {'files': [{'name': 'firestore.rules', 'content': c}]}}, open('/tmp/rs.json', 'w'))
print('rules bytes', len(c))
PY
TOKEN=$(curl -s -H "Metadata-Flavor: Google" http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token | python3 -c "import sys,json;print(json.load(sys.stdin).get('access_token',''))")
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" -d @/tmp/rs.json https://firebaserules.googleapis.com/v1/projects/edusmart-957f9/rulesets > /tmp/rs_out.json
RS=$(python3 -c "import json;print(json.load(open('/tmp/rs_out.json')).get('name',''))")
echo "ruleset: $RS"
if [ -z "$RS" ]; then head -c 500 /tmp/rs_out.json; echo; exit 1; fi
printf '{"release":{"name":"projects/edusmart-957f9/releases/cloud.firestore","rulesetName":"%s"}}' "$RS" > /tmp/rel.json
curl -s -X PATCH -H "Authorization: Bearer $TOKEN" -H "content-type: application/json" -d @/tmp/rel.json https://firebaserules.googleapis.com/v1/projects/edusmart-957f9/releases/cloud.firestore > /tmp/rel_out.json
head -c 400 /tmp/rel_out.json
echo
echo "token len: ${#TOKEN}"
echo DEPLOY_DONE

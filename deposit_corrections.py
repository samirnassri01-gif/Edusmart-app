#!/usr/bin/env python3
"""Depot des pages d'ordre de correction dans Firestore (collection "corrections").

A executer avec un jeton OAuth de proprietaire/editeur du projet, par exemple depuis
Cloud Shell :
    TOKEN=$(gcloud auth print-access-token) python3 tools/deposit_corrections.py

Les PDF sont lus depuis l'historique du depot (commit 2a28d704, celui d'avant leur retrait),
leur empreinte SHA-256 est verifiee avant tout ecrit, puis le contenu est decoupe en
morceaux de texte encode (c0, c1, c2...) dans un document par page.

Aucun secret ici : le jeton vient de l'environnement.
"""
import base64
import hashlib
import json
import os
import sys
import urllib.request

PROJECT = "edusmart-957f9"
COMMIT = "2a28d7049f475975c5a3dd5f81f3d9a2a023ccf4"
RAW = "https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/%s/www/series/" % COMMIT
DOCS = "https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/corrections" % PROJECT
CHUNK = 60000

ITEMS = [
    {
        "id": "rc",
        "titre": "Série RC · ordre de correction",
        "matiere": "Physique",
        "chapitre": "Dipôle RC",
        "ordre": 1,
        "file": "rc-ordre-correction.pdf",
        "sha256": "d87f95661cef7847b3b5143efbedb856f0cd984f1b7435a8bf5f767d92efbb7a",
    },
    {
        "id": "rl",
        "titre": "Série RL · ordre de correction",
        "matiere": "Physique",
        "chapitre": "Dipôle RL",
        "ordre": 2,
        "file": "rl-ordre-correction.pdf",
        "sha256": "4bcfa4e3b73fa2505b56653eee003ad2afcfeece20710ff4cf3f24ad56a320e8",
    },
    {
        "id": "ondes",
        "titre": "Série Ondes · ordre de correction",
        "matiere": "Physique",
        "chapitre": "Ondes",
        "ordre": 3,
        "file": "ondes-ordre-correction.pdf",
        "sha256": "34899410d2b6b2fb51734d0667fce273da3e4ad2f5ecfcd436dea94e38dcf230",
    },
]


def http(url, method="GET", body=None, token=None):
    data = None
    headers = {}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["content-type"] = "application/json"
    if token:
        headers["authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        raw = r.read().decode("utf-8")
        return r.status, (json.loads(raw) if raw.strip() else {})


def load_items():
    """La liste vient de corrections_manifest.json quand il est present : ajouter une page
    ne demande alors aucune modification de code."""
    here = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(here, "corrections_manifest.json")
    if not os.path.exists(path):
        return ITEMS, COMMIT
    with open(path, encoding="utf-8") as f:
        man = json.load(f)
    return man.get("items", ITEMS), man.get("commit", COMMIT)


def main():
    token = os.environ.get("TOKEN", "").strip()
    if not token:
        print("ERREUR : variable TOKEN absente")
        return 2
    items, commit = load_items()
    base = RAW if commit == COMMIT else "https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/%s/www/series/" % commit
    results = []
    for it in items:
        url = it.get("url") or (base + it["file"])
        with urllib.request.urlopen(url, timeout=60) as r:
            blob = r.read()
        got = hashlib.sha256(blob).hexdigest()
        if got != it["sha256"]:
            print("ARRET %s : empreinte %s au lieu de %s, rien ecrit" % (it["id"], got, it["sha256"]))
            return 3
        b64 = base64.b64encode(blob).decode("ascii")
        parts = [b64[i:i + CHUNK] for i in range(0, len(b64), CHUNK)]
        fields = {
            "titre": {"stringValue": it["titre"]},
            "matiere": {"stringValue": it["matiere"]},
            "chapitre": {"stringValue": it["chapitre"]},
            "ordre": {"integerValue": str(it["ordre"])},
            "bytes": {"integerValue": str(len(blob))},
            "chunks": {"integerValue": str(len(parts))},
        }
        for i, p in enumerate(parts):
            fields["c%d" % i] = {"stringValue": p}
        mask = "&".join("updateMask.fieldPaths=" + k for k in fields)
        url = "%s/%s?%s" % (DOCS, it["id"], mask)
        status, _ = http(url, method="PATCH", body={"fields": fields}, token=token)
        results.append({"id": it["id"], "status": status, "bytes": len(blob), "chunks": len(parts), "sha256": got})
        print("ecrit %s : HTTP %s, %d octets, %d morceaux" % (it["id"], status, len(blob), len(parts)))
    print(json.dumps(results, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())

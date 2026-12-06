/* FICHIER 6 — Pack: contenus en attente / approuvés, stockés dans Firestore (collection packContents).
   (Avant: localStorage, donc invisible pour les élèves.) */
let packItems = [];

async function loadPack(){
  const col = db.collection("packContents");
  try{
    const snap = profile.role === "teacher"
      ? await col.get()
      : await col.where("status", "==", "approved").where("accessType", "in", ["public", "approved"]).get();
    packItems = snap.docs.map(d => ({id: d.id, ...d.data()}));
  }catch(e){ console.warn("packContents", e); packItems = []; }
  packItems.sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
}
const typeLabel = id => (CONTENT_TYPES.find(t => t.id === id) || {label: id}).label;
const packName = id => (PACK_CATALOG.find(p => p.id === id) || {name: id}).name;

function renderPacks(){
  const approved = packItems.filter(x => x.status === "approved");
  const byChapter = {};
  approved.forEach(x => { const k = x.chapter || "Autres"; (byChapter[k] = byChapter[k] || []).push(x); });
  const keys = Object.keys(byChapter);
  $("packs").innerHTML = '<div class="hero"><h1>📦 Pack Prof Samir</h1><p>Contenus approuvés par le professeur.</p></div>' +
    (profile.role === "teacher" ? packAdminHtml() : "") +
    (keys.length ? keys.map(k => '<div class="section-title"><h2>' + esc(k) + '</h2></div><div class="grid">' +
      byChapter[k].map(packCard).join("") + '</div>').join("") : '<div class="empty">Aucun contenu approuvé pour le moment.</div>');
}
function packCard(x){
  const link = safeUrl(x.link);
  return '<div class="pack-card"><h3>' + esc(x.title) + '</h3><div class="meta">' + esc(typeLabel(x.contentType)) + ' • ' + esc(x.subject || "") + '</div>' +
    (x.description ? '<p>' + esc(x.description) + '</p>' : '') +
    '<div class="pack-actions">' + (link ? '<a class="btn primary" href="' + esc(link) + '" target="_blank" rel="noopener">Ouvrir</a>' : '') +
    (x.body ? '<button class="btn light" onclick="openPackBody(\'' + esc(x.id) + '\')">Lire</button>' : '') + '</div></div>';
}
function openPackBody(id){
  const x = packItems.find(v => v.id === id); if(!x) return;
  openModal('<div class="modalhead"><h2>' + esc(x.title) + '</h2><button class="close" onclick="closeModal()">×</button></div><div class="content-body">' + esc(x.body) + '</div>');
}

/* ---- Partie professeur ---- */
function packAdminHtml(){
  const packs = PACK_CATALOG.map(p => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join("");
  const types = CONTENT_TYPES.map(t => '<option value="' + t.id + '">' + esc(t.label) + '</option>').join("");
  const pending = packItems.filter(x => x.status !== "approved");
  return '<div class="pack-workflow"><h3>➕ Ajouter au Pack</h3><div class="pack-grid">' +
    '<label>Pack</label><select id="pa_pack">' + packs + '</select>' +
    '<label>Matière</label><select id="pa_subject" onchange="packSubjectChanged()"><option>Physique</option><option>Chimie</option></select>' +
    '<label>Chapitre</label><select id="pa_chapter">' + chapterOptions("Physique") + '</select>' +
    '<label>Type</label><select id="pa_type">' + types + '</select>' +
    '<label>Titre</label><input id="pa_title" maxlength="180">' +
    '<label>Description</label><input id="pa_desc">' +
    '<label>Lien (Drive, PDF, vidéo)</label><input id="pa_link" type="url" placeholder="https://...">' +
    '<label><input id="pa_publish" type="checkbox" checked style="width:auto;min-height:0"> Publier directement</label>' +
    '<button class="btn primary" onclick="packAdd()">Enregistrer</button></div></div>' +
    '<div class="pack-workflow"><h3>🔐 Approbation (' + pending.length + ' en attente)</h3>' +
    (packItems.length ? packItems.map(packAdminRow).join("") : '<p class="muted">Aucun contenu.</p>') + '</div>';
}
function chapterOptions(subject){
  return CHAPTERS_2BAC_PC.filter(c => c[1] === subject).map(c => '<option value="' + esc(c[2]) + '">' + c[0] + ' — ' + esc(c[2]) + '</option>').join("");
}
function packSubjectChanged(){ $("pa_chapter").innerHTML = chapterOptions($("pa_subject").value); }
function packAdminRow(x){
  const st = x.status || "pending";
  return '<div class="pack-card"><b>' + esc(x.title) + '</b> <span class="pack-status pack-' + esc(st) + '">' + esc(st) + '</span>' +
    '<div class="meta">' + esc(packName(x.packId)) + ' • ' + esc(x.chapter || "") + ' • ' + esc(typeLabel(x.contentType)) + '</div>' +
    '<div class="pack-actions"><button class="btn-approve" onclick="packSetStatus(\'' + esc(x.id) + '\',\'approved\')">Approuver</button>' +
    '<button class="btn-reject" onclick="packSetStatus(\'' + esc(x.id) + '\',\'rejected\')">Refuser</button>' +
    '<button class="btn-reject" onclick="packDelete(\'' + esc(x.id) + '\')">Supprimer</button></div></div>';
}
async function packAdd(){
  const title = $("pa_title").value.trim();
  if(!title) return alert("Le titre est obligatoire.");
  const item = {
    packId: $("pa_pack").value, subject: $("pa_subject").value, chapter: $("pa_chapter").value,
    contentType: $("pa_type").value, title, description: $("pa_desc").value.trim(), link: $("pa_link").value.trim(),
    status: $("pa_publish").checked ? "approved" : "pending",
    accessType: "approved", allowedGroups: [], allowedUsers: [],
    createdBy: currentUser.uid, createdAt: TS()
  };
  try{ await db.collection("packContents").add(item); await loadPack(); renderPacks(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}
async function packSetStatus(id, status){
  try{ await db.collection("packContents").doc(id).update({status, updatedAt: TS()}); await loadPack(); renderPacks(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}
async function packDelete(id){
  if(!confirm("Supprimer ce contenu du Pack ?")) return;
  try{ await db.collection("packContents").doc(id).delete(); await loadPack(); renderPacks(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}

/* ---- Import EduGen: colle le JSON exporté par EduGen. Tout arrive "pending" (à approuver). ----
   Format attendu: {"source":"edugen","items":[{"subject":"Physique","chapter":"Dipôle RC","contentType":"exercice",
   "title":"...","description":"...","body":"texte","link":"https://..."}]}  (aussi accepté: simple tableau) */
function openEdugenImport(){
  openModal('<div class="modalhead"><h2>📥 Import EduGen</h2><button class="close" onclick="closeModal()">×</button></div>' +
    '<div class="notice">Colle le JSON exporté par EduGen. Les contenus arrivent « en attente »: tu les approuves ensuite dans l\'onglet Pack.</div>' +
    '<div class="field"><textarea id="edugenJson" rows="10" placeholder="{&quot;items&quot;:[...]}"></textarea></div>' +
    '<div id="edugenMsg"></div><button class="btn primary full" onclick="importEdugen()">Importer</button>');
}
async function importEdugen(){
  const out = $("edugenMsg");
  let data;
  try{ data = JSON.parse($("edugenJson").value); }catch(e){ out.innerHTML = msg("JSON invalide.", "error"); return; }
  const items = Array.isArray(data) ? data : (data && data.items);
  if(!Array.isArray(items) || !items.length){ out.innerHTML = msg("Aucun élément dans 'items'.", "error"); return; }
  const validChapters = CHAPTERS_2BAC_PC.map(c => slug(c[2]));
  const types = CONTENT_TYPES.map(t => t.id);
  const batch = db.batch(); let n = 0, warn = [];
  items.slice(0, 400).forEach((it, i) => {
    const title = String((it && it.title) || "").trim().slice(0, 180);
    if(!title){ warn.push("#" + (i + 1) + " sans titre, ignoré"); return; }
    const chapter = String(it.chapter || "").trim();
    const found = CHAPTERS_2BAC_PC.find(c => slug(c[2]) === slug(chapter));
    if(!found) warn.push("#" + (i + 1) + " chapitre inconnu: classé « Autres »");
    const link = String(it.link || "").trim();
    const ref = db.collection("packContents").doc();
    batch.set(ref, {
      packId: PACK_CATALOG.some(p => p.id === it.packId) ? it.packId : "pack-2bac-pc",
      subject: found ? found[1] : (it.subject === "Chimie" ? "Chimie" : "Physique"),
      chapter: found ? found[2] : "",
      contentType: types.includes(it.contentType) ? it.contentType : "cours",
      title, description: String(it.description || "").slice(0, 500), body: String(it.body || "").slice(0, 200000),
      link: /^https?:\/\//i.test(link) ? link.slice(0, 2048) : "",
      status: "pending", accessType: "approved", allowedGroups: [], allowedUsers: [],
      source: "edugen", createdBy: currentUser.uid, createdAt: TS()
    });
    n++;
  });
  try{
    await batch.commit(); await loadPack(); renderPacks();
    out.innerHTML = msg(n + " contenu(s) importé(s) en attente." + (warn.length ? " Avertissements: " + warn.slice(0, 5).join("; ") : ""), "success");
  }catch(e){ out.innerHTML = msg(firebaseError(e), "error"); }
}

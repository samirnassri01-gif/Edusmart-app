/* FICHIER 5 — Contenus (cours, exercices, vidéos, examens), j'aime, commentaires, favoris, progression. */
let allContents = [];
const accessible = c => {
  if(profile.role === "teacher") return true;
  if(c.accessType === "public") return true;
  if(c.accessType === "approved") return !!profile.approved;
  if(c.accessType === "group") return (c.allowedGroups || []).some(g => (profile.groupIds || []).includes(g));
  if(c.accessType === "users") return (c.allowedUsers || []).includes(profile.id);
  return false;
};

// IMPORTANT: les règles Firestore ne filtrent pas. Une requête qui pourrait renvoyer un document
// interdit est refusée en entier. Un élève fait donc une requête par type d'accès, comme les règles.
async function loadContents(){
  const col = db.collection("contents");
  let docs = [];
  if(profile.role === "teacher"){
    docs = (await col.get()).docs;
  }else{
    const queries = [col.where("accessType", "in", ["public", "approved"]).get()];
    (profile.groupIds || []).slice(0, 10).forEach(g =>
      queries.push(col.where("accessType", "==", "group").where("allowedGroups", "array-contains", g).get()));
    queries.push(col.where("accessType", "==", "users").where("allowedUsers", "array-contains", profile.id).get());
    const results = await Promise.allSettled(queries);
    results.forEach((r, i) => {
      if(r.status === "fulfilled") docs = docs.concat(r.value.docs);
      else console.warn("Requête contenus refusée/échouée (#" + i + ")", r.reason);
    });
  }
  const seen = new Set();
  allContents = docs.map(d => ({id: d.id, ...d.data()})).filter(c => !seen.has(c.id) && seen.add(c.id));
  allContents.sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
}

function contentCard(c){
  const lock = !accessible(c);
  return '<div class="card"><h3>' + (lock ? "🔒 " : "") + esc(c.title) + '</h3>' +
    '<p><span class="badge">' + esc(c.level || "") + '</span><span class="badge">' + esc(c.subject || "") + '</span>' +
    '<span class="badge ' + diffBadge(c.difficulty) + '">' + esc(c.difficulty || "") + '</span></p>' +
    (c.chapter ? '<p>' + esc(c.chapter) + '</p>' : '') +
    '<div class="actions"><button class="btn primary" onclick="openContent(\'' + esc(c.id) + '\')">Ouvrir</button></div></div>';
}

function renderTypeView(view, type, title){
  const items = allContents.filter(c => c.type === type);
  $(view).innerHTML = '<div class="section-title"><h2>' + esc(title) + '</h2></div>' +
    '<div class="toolbar"><input class="search" id="' + view + 'Search" placeholder="🔍 Rechercher..." oninput="filterView(\'' + view + '\',\'' + type + '\')">' +
    '<select id="' + view + 'Subject" onchange="filterView(\'' + view + '\',\'' + type + '\')"><option value="">Matière</option><option>Physique</option><option>Chimie</option></select></div>' +
    '<div class="grid" id="' + view + 'Grid">' + (items.length ? items.map(contentCard).join("") : '<div class="empty">Aucun contenu.</div>') + '</div>';
}
function filterView(view, type){
  const q = ($(view + "Search").value || "").toLowerCase(), s = $(view + "Subject").value;
  const data = allContents.filter(c => c.type === type && (!s || c.subject === s) &&
    (c.title + " " + (c.description || "") + " " + (c.chapter || "")).toLowerCase().includes(q));
  $(view + "Grid").innerHTML = data.length ? data.map(contentCard).join("") : '<div class="empty">Aucun résultat.</div>';
}

async function openContent(id){
  const c = allContents.find(x => x.id === id); if(!c) return;
  if(!accessible(c)){
    return openModal('<div class="lockbox"><div style="font-size:40px">🔒</div><h2>Contenu verrouillé</h2><p>Accès : ' + esc(lockLabel(c)) + '</p></div>');
  }
  let likes = 0, liked = false, fav = false;
  try{
    const ls = await db.collection("contents").doc(id).collection("likes").get();
    likes = ls.size; liked = ls.docs.some(d => d.id === profile.id);
  }catch(e){ console.warn("likes", e); }
  try{ fav = (await db.collection("users").doc(profile.id).collection("favorites").doc(id).get()).exists; }catch(e){}
  const drive = safeUrl(c.driveUrl || c.fileUrl || c.pdfUrl || c.link);
  const video = safeUrl(c.videoUrl);
  let body = '<div class="modalhead"><h2>' + esc(c.title) + '</h2><button class="close" onclick="closeModal()">×</button></div>' +
    '<p><span class="badge">' + esc(c.level || "") + '</span><span class="badge">' + esc(c.subject || "") + '</span></p>';
  if(c.description) body += '<p>' + esc(c.description) + '</p>';
  if(video) body += '<iframe class="video" src="' + esc(video) + '" allowfullscreen></iframe>';
  if(drive) body += '<div class="card" style="margin-top:12px"><p>📁 <b>Document</b></p><div class="actions"><a class="btn primary" href="' + esc(drive) + '" target="_blank" rel="noopener">📂 Ouvrir le document</a></div></div>';
  if(c.body) body += '<div class="content-body">' + esc(c.body) + '</div>';
  body += '<div class="actions"><button class="btn light" onclick="toggleLike(\'' + esc(id) + '\')">' + (liked ? "❤️" : "🤍") + ' ' + likes + '</button>' +
    '<button class="btn light" onclick="toggleFavorite(\'' + esc(id) + '\')">' + (fav ? "🔖 Retirer" : "🔖 Favori") + '</button>' +
    '<button class="btn success" onclick="markDone(\'' + esc(id) + '\')">✅ Terminé</button></div><hr>' +
    '<h3>💬 Commentaires</h3><div id="commentList"></div>' +
    '<div class="field"><textarea id="commentInput" rows="2" maxlength="3000" placeholder="Votre commentaire"></textarea></div>' +
    '<button class="btn primary" onclick="addComment(\'' + esc(id) + '\')">Envoyer</button>';
  openModal(body);
  renderComments(id);
}

async function renderComments(cid){
  try{
    const s = await db.collection("contents").doc(cid).collection("comments").get();
    const docs = s.docs.sort((a, b) => ((b.data().createdAt && b.data().createdAt.seconds) || 0) - ((a.data().createdAt && a.data().createdAt.seconds) || 0)).slice(0, 50);
    $("commentList").innerHTML = docs.length ? docs.map(d => {
      const x = d.data();
      return '<div class="comment"><b>' + esc(x.name || "Élève") + '</b><p>' + esc(x.text) + '</p>' +
        (profile.role === "teacher" ? '<button class="btn danger" onclick="deleteComment(\'' + esc(cid) + '\',\'' + esc(d.id) + '\')">Supprimer</button>' : '') + '</div>';
    }).join("") : '<p class="muted">Aucun commentaire.</p>';
  }catch(e){ $("commentList").innerHTML = msg(firebaseError(e), "error"); }
}
async function addComment(cid){
  const text = $("commentInput").value.trim(); if(!text) return;
  try{
    await db.collection("contents").doc(cid).collection("comments").add({
      uid: profile.id, name: (profile.firstName || "") + " " + (profile.lastName || ""), text, createdAt: TS()
    });
    $("commentInput").value = ""; renderComments(cid);
  }catch(e){ alert("❌ " + firebaseError(e)); }
}
async function deleteComment(cid, id){
  if(!confirm("Supprimer ce commentaire ?")) return;
  await db.collection("contents").doc(cid).collection("comments").doc(id).delete(); renderComments(cid);
}
// J'aime: un document likes/{uid}. Plus de compteur à mettre à jour (les règles interdisent aux élèves de modifier un contenu).
async function toggleLike(cid){
  const ref = db.collection("contents").doc(cid).collection("likes").doc(profile.id);
  try{
    if((await ref.get()).exists) await ref.delete(); else await ref.set({uid: profile.id, createdAt: TS()});
    openContent(cid);
  }catch(e){ alert("❌ " + firebaseError(e)); }
}
async function toggleFavorite(cid){
  const ref = db.collection("users").doc(profile.id).collection("favorites").doc(cid);
  try{
    if((await ref.get()).exists) await ref.delete(); else await ref.set({contentId: cid, createdAt: TS()});
    openContent(cid);
  }catch(e){ alert("❌ " + firebaseError(e)); }
}
async function markDone(cid){
  try{
    await db.collection("users").doc(profile.id).collection("progress").doc(cid).set({completed: true, completedAt: TS()});
    closeModal(); renderProgress();
  }catch(e){ alert("❌ " + firebaseError(e)); }
}
async function renderProgress(){
  let done = 0, favs = [];
  try{ done = (await db.collection("users").doc(profile.id).collection("progress").get()).size; }catch(e){ console.warn(e); }
  try{
    const s = await db.collection("users").doc(profile.id).collection("favorites").get();
    favs = s.docs.map(d => allContents.find(c => c.id === d.id)).filter(Boolean);
  }catch(e){ console.warn(e); }
  const total = allContents.length;
  $("progress").innerHTML = '<div class="section-title"><h2>📊 Ma progression</h2></div><div class="statgrid">' +
    '<div class="stat"><b>' + done + '</b><span class="muted">Contenus terminés</span></div>' +
    '<div class="stat"><b>' + (total ? Math.round(done / total * 100) : 0) + '%</b><span class="muted">Progression globale</span></div></div>' +
    '<div class="section-title"><h2>🔖 Favoris</h2></div><div class="grid">' +
    (favs.length ? favs.map(contentCard).join("") : '<div class="empty">Aucun favori.</div>') + '</div>';
}

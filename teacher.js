/* FICHIER 8 — Espace professeur: élèves, groupes, contenus. */
async function renderTeacher(){
  if(!profile || profile.role !== "teacher"){ $("teacher").innerHTML = msg("Accès réservé au professeur.", "error"); return; }
  try{ await loadStudents(); }catch(e){ console.warn(e); }
  const students = allStudents.map(u => '<div class="card"><h3>' + esc((u.firstName || "") + " " + (u.lastName || "")) + '</h3><p>' + esc(u.email || "") + '</p>' +
    '<p><span class="pill">' + (u.approved ? "✅ Approuvé" : "⏳ En attente") + '</span></p>' +
    (u.approved ? '<button class="btn light" onclick="setApproved(\'' + esc(u.id) + '\',false)">Suspendre</button>' : '<button class="btn success" onclick="setApproved(\'' + esc(u.id) + '\',true)">✅ Approuver</button>') + '</div>').join("");
  const groups = allGroups.map(g => '<div class="card"><h3>👥 ' + esc(g.name) + '</h3><p>' + (g.memberIds || []).length + ' élève(s)</p><div class="actions">' +
    '<button class="btn light" onclick="membersForm(\'' + esc(g.id) + '\')">Membres</button><button class="btn danger" onclick="deleteGroup(\'' + esc(g.id) + '\')">🗑️</button></div></div>').join("");
  const contents = allContents.map(c => '<div class="card"><h3>' + esc(c.title) + '</h3><p>' + esc(c.type) + ' • ' + esc(lockLabel(c)) + '</p><div class="actions">' +
    '<button class="btn light" onclick="contentForm(\'' + esc(c.id) + '\')">✏️ Modifier</button><button class="btn danger" onclick="deleteContent(\'' + esc(c.id) + '\')">🗑️</button></div></div>').join("");
  $("teacher").innerHTML = '<div class="section-title"><h2>👨‍🏫 Gestion professeur</h2></div>' +
    '<div class="statgrid"><div class="stat"><b>' + allStudents.length + '</b><span class="muted">Élèves</span></div><div class="stat"><b>' + allGroups.length + '</b><span class="muted">Groupes</span></div><div class="stat"><b>' + allContents.length + '</b><span class="muted">Contenus</span></div></div>' +
    '<div class="actions"><button class="btn primary" onclick="contentForm()">➕ Contenu</button><button class="btn gold" onclick="groupForm()">➕ Groupe</button><button class="btn light" onclick="openEdugenImport()">📥 Import EduGen</button></div>' +
    '<div class="section-title"><h2>Élèves</h2></div><div class="grid">' + (students || '<div class="empty">Aucun élève inscrit.</div>') + '</div>' +
    '<div class="section-title"><h2>Groupes</h2></div><div class="grid">' + (groups || '<div class="empty">Aucun groupe.</div>') + '</div>' +
    '<div class="section-title"><h2>Contenus</h2></div><div class="grid">' + (contents || '<div class="empty">Aucun contenu.</div>') + '</div>';
}
async function setApproved(uid, value){
  try{ await db.collection("users").doc(uid).update({approved: value}); await renderTeacher(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}

function contentForm(id){
  const c = id ? (allContents.find(x => x.id === id) || {}) : {};
  const sel = (v, cur) => v === cur ? "selected" : "";
  const subject = c.subject || "Physique";
  const types = [["course","Cours"],["video","Vidéo"],["exercise","Exercice"],["exam","Examen"]]
    .map(t => '<option value="' + t[0] + '" ' + sel(t[0], c.type) + '>' + t[1] + '</option>').join("");
  const access = ACCESS_TYPES.map(a => '<option value="' + a.id + '" ' + sel(a.id, c.accessType || "public") + '>' + esc(a.label) + '</option>').join("");
  const chapters = CHAPTERS_2BAC_PC.filter(x => x[1] === subject).map(x => '<option value="' + esc(x[2]) + '" ' + sel(x[2], c.chapter) + '>' + x[0] + ' — ' + esc(x[2]) + '</option>').join("");
  const groups = allGroups.map(g => '<option value="' + esc(g.id) + '" ' + ((c.allowedGroups || []).includes(g.id) ? "selected" : "") + '>' + esc(g.name) + '</option>').join("");
  const users = allStudents.map(u => '<option value="' + esc(u.id) + '" ' + ((c.allowedUsers || []).includes(u.id) ? "selected" : "") + '>' + esc((u.firstName || "") + " " + (u.lastName || "") + " — " + (u.email || "")) + '</option>').join("");
  openModal('<div class="modalhead"><h2>' + (id ? "Modifier" : "Nouveau") + ' contenu</h2><button class="close" onclick="closeModal()">×</button></div>' +
    '<div class="row"><div class="field"><label>Titre</label><input id="ctTitle" value="' + esc(c.title || "") + '"></div>' +
    '<div class="field"><label>Type</label><select id="ctType">' + types + '</select></div></div>' +
    '<div class="row"><div class="field"><label>Matière</label><select id="ctSubject" onchange="updateChapterList()"><option ' + sel("Physique", subject) + '>Physique</option><option ' + sel("Chimie", subject) + '>Chimie</option></select></div>' +
    '<div class="field"><label>Chapitre</label><select id="ctChapter">' + chapters + '</select></div></div>' +
    '<div class="row"><div class="field"><label>Difficulté</label><select id="ctDiff"><option ' + sel("Facile", c.difficulty) + '>Facile</option><option ' + sel("Moyen", c.difficulty) + '>Moyen</option><option ' + sel("Difficile", c.difficulty) + '>Difficile</option></select></div>' +
    '<div class="field"><label>Accès</label><select id="ctAccess" onchange="toggleAccessLists()">' + access + '</select></div></div>' +
    '<div class="field" id="ctGroupField"><label>Groupes</label><select id="ctGroups" multiple>' + groups + '</select></div>' +
    '<div class="field" id="ctUserField"><label>Élèves</label><select id="ctUsers" multiple>' + users + '</select></div>' +
    '<div class="field"><label>Description</label><textarea id="ctDesc" rows="2">' + esc(c.description || "") + '</textarea></div>' +
    '<div class="field"><label>Texte du cours</label><textarea id="ctBody" rows="6">' + esc(c.body || "") + '</textarea></div>' +
    '<div class="field"><label>URL vidéo (embed)</label><input id="ctVideo" value="' + esc(c.videoUrl || "") + '"></div>' +
    '<div class="field"><label>📁 Lien Google Drive</label><input id="ctDrive" type="url" value="' + esc(c.driveUrl || c.fileUrl || "") + '"><small class="muted">Drive: Partager, Toute personne disposant du lien, Lecteur.</small></div>' +
    '<button class="btn primary full" onclick="saveContent(\'' + esc(id || "") + '\')">💾 Enregistrer</button>');
  toggleAccessLists();
}
function updateChapterList(){
  const subject = $("ctSubject").value;
  $("ctChapter").innerHTML = CHAPTERS_2BAC_PC.filter(x => x[1] === subject).map(x => '<option value="' + esc(x[2]) + '">' + x[0] + ' — ' + esc(x[2]) + '</option>').join("");
}
function toggleAccessLists(){
  const m = $("ctAccess").value;
  $("ctGroupField").style.display = m === "group" ? "block" : "none";
  $("ctUserField").style.display = m === "users" ? "block" : "none";
}
async function saveContent(id){
  const title = $("ctTitle").value.trim(); if(!title) return alert("Titre obligatoire.");
  const data = {
    title, type: $("ctType").value, subject: $("ctSubject").value, chapter: $("ctChapter").value, level: "2BAC",
    difficulty: $("ctDiff").value, accessType: $("ctAccess").value,
    allowedGroups: Array.from($("ctGroups").selectedOptions).map(o => o.value),
    allowedUsers: Array.from($("ctUsers").selectedOptions).map(o => o.value),
    description: $("ctDesc").value.trim(), body: $("ctBody").value, videoUrl: $("ctVideo").value.trim(),
    driveUrl: $("ctDrive").value.trim(), updatedAt: TS()
  };
  try{
    if(id) await db.collection("contents").doc(id).set(data, {merge: true});
    else await db.collection("contents").add({...data, createdBy: currentUser.uid, createdAt: TS()});
    closeModal(); await loadContents(); renderAll(); await renderTeacher();
  }catch(e){ alert("❌ " + firebaseError(e)); }
}
async function deleteContent(id){
  if(!confirm("Supprimer ce contenu ?")) return;
  try{ await db.collection("contents").doc(id).delete(); await loadContents(); renderAll(); await renderTeacher(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}

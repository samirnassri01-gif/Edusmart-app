/* FICHIER 7 — Groupes (professeur seulement: les règles refusent la lecture aux élèves).
   Le lien d'un élève avec un groupe est stocké à 2 endroits: groups.memberIds et users.groupIds. On met les deux à jour dans un même batch. */
let allGroups = [], allStudents = [];

async function loadGroups(){
  if(profile.role !== "teacher"){ allGroups = []; return; }
  try{ allGroups = (await db.collection("groups").get()).docs.map(d => ({id: d.id, ...d.data()})); }
  catch(e){ console.warn("groups", e); allGroups = []; }
}
async function loadStudents(){
  const s = await db.collection("users").where("role", "==", "student").get();
  allStudents = s.docs.map(d => ({id: d.id, ...d.data()}));
}
function groupForm(){
  openModal('<div class="modalhead"><h2>Nouveau groupe</h2><button class="close" onclick="closeModal()">×</button></div>' +
    '<div class="field"><label>Nom du groupe</label><input id="groupName"></div><button class="btn primary full" onclick="saveGroup()">Créer</button>');
}
async function saveGroup(){
  const name = $("groupName").value.trim(); if(!name) return alert("Nom obligatoire.");
  try{
    await db.collection("groups").add({name, createdBy: currentUser.uid, memberIds: [], createdAt: TS(), updatedAt: TS()});
    closeModal(); await loadGroups(); await renderTeacher();
  }catch(e){ alert("❌ " + firebaseError(e)); }
}
function membersForm(gid){
  const g = allGroups.find(x => x.id === gid); if(!g) return;
  const set = new Set(g.memberIds || []);
  const rows = allStudents.map(u => '<label style="display:block;margin:6px 0"><input type="checkbox" class="memberChk" value="' + esc(u.id) + '" ' + (set.has(u.id) ? "checked" : "") + '> ' +
    esc((u.firstName || "") + " " + (u.lastName || "")) + ' <span class="muted">' + esc(u.email || "") + '</span></label>').join("");
  openModal('<div class="modalhead"><h2>Membres: ' + esc(g.name) + '</h2><button class="close" onclick="closeModal()">×</button></div>' +
    (rows || '<div class="empty">Aucun élève.</div>') + '<button class="btn primary full" onclick="saveMembers(\'' + esc(gid) + '\')">Enregistrer</button>');
}
async function saveMembers(gid){
  const g = allGroups.find(x => x.id === gid); if(!g) return;
  const now = Array.from(document.querySelectorAll(".memberChk:checked")).map(c => c.value);
  const before = g.memberIds || [];
  const batch = db.batch();
  batch.update(db.collection("groups").doc(gid), {memberIds: now, updatedAt: TS()});
  now.filter(x => !before.includes(x)).forEach(uid => batch.update(db.collection("users").doc(uid), {groupIds: firebase.firestore.FieldValue.arrayUnion(gid)}));
  before.filter(x => !now.includes(x)).forEach(uid => batch.update(db.collection("users").doc(uid), {groupIds: firebase.firestore.FieldValue.arrayRemove(gid)}));
  try{ await batch.commit(); closeModal(); await loadGroups(); await loadStudents(); await renderTeacher(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}
async function deleteGroup(gid){
  const g = allGroups.find(x => x.id === gid); if(!g) return;
  if(!confirm("Supprimer le groupe « " + g.name + " » ?")) return;
  const batch = db.batch();
  (g.memberIds || []).forEach(uid => batch.update(db.collection("users").doc(uid), {groupIds: firebase.firestore.FieldValue.arrayRemove(gid)}));
  batch.delete(db.collection("groups").doc(gid));
  try{ await batch.commit(); await loadGroups(); await loadStudents(); await renderTeacher(); }
  catch(e){ alert("❌ " + firebaseError(e)); }
}

/* FICHIER 9 — Démarrage, navigation, pages principales. */
async function startApp(){
  $("teacherNavBtn").classList.toggle("hidden", profile.role !== "teacher");
  await Promise.all([loadContents(), loadPack(), loadGroups()]);
  renderAll(); go("home");
}
function renderAll(){
  renderHome();
  renderCourses();
  renderPacks();
  renderTypeView("exercises", "exercise", "📝 Exercices");
  renderTypeView("videos", "video", "🎥 Vidéos");
  renderTypeView("exams", "exam", "📑 Examens");
  renderProfile();
}
function go(view){
  if(view === "teacher" && (!profile || profile.role !== "teacher")) return alert("Page réservée au professeur.");
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".navbtn").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  $(view).classList.add("active");
  if(view === "progress") renderProgress();
  if(view === "teacher") renderTeacher();
  window.scrollTo(0, 0);
}
function renderHome(){
  $("home").innerHTML = '<div class="hero"><h1>Bonjour ' + esc(profile.firstName) + ' 👋</h1><p>Bienvenue sur EduSmart: cours, exercices et progression.</p></div>' +
    '<div class="section-title"><h2>Derniers contenus</h2></div><div class="grid">' +
    (allContents.length ? allContents.slice(0, 6).map(contentCard).join("") : '<div class="empty">Aucun contenu pour le moment.</div>') + '</div>';
}
// Cours: par chapitre. Les contenus sans chapitre vont dans « Autres ».
function renderCourses(){
  const items = allContents.filter(c => c.type === "course");
  const groups = {};
  items.forEach(c => { const k = (c.subject || "Physique") + " — " + (c.chapter || "Autres"); (groups[k] = groups[k] || []).push(c); });
  const keys = Object.keys(groups);
  $("courses").innerHTML = '<div class="section-title"><h2>📚 Cours 2BAC PC</h2></div>' +
    (keys.length ? keys.map(k => '<div class="section-title"><h3>' + esc(k) + '</h3></div><div class="grid">' + groups[k].map(contentCard).join("") + '</div>').join("") : '<div class="empty">Aucun cours.</div>');
}
function renderProfile(){
  $("profile").innerHTML = '<div class="section-title"><h2>👤 Profil</h2></div><div class="card"><h3>' + esc(profile.firstName) + ' ' + esc(profile.lastName) + '</h3><p>' + esc(profile.email) + '</p>' +
    '<p><span class="pill">' + (profile.role === "teacher" ? "👨‍🏫 Professeur" : "👨‍🎓 Élève") + '</span></p>' +
    '<div class="actions"><button class="btn danger" onclick="logout()">Déconnexion</button></div></div>';
}

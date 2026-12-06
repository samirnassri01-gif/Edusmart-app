/* FICHIER 3 — Petites fonctions utilitaires. */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
const slug = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const msg = (text, type) => '<div class="notice ' + (type || "") + '">' + esc(text) + '</div>';
function openModal(html){ $("modalBox").innerHTML = html; $("modal").classList.add("show"); }
function closeModal(){ $("modal").classList.remove("show"); $("modalBox").innerHTML = ""; }
function safeUrl(u){ return /^https?:\/\//i.test(u || "") ? u : ""; }
function firebaseError(e){
  const m = {
    "auth/invalid-credential":"Email ou mot de passe incorrect.",
    "auth/wrong-password":"Mot de passe incorrect.",
    "auth/user-not-found":"Compte introuvable.",
    "auth/email-already-in-use":"Cet email est déjà utilisé.",
    "auth/weak-password":"Mot de passe trop faible.",
    "auth/invalid-email":"Email invalide.",
    "auth/too-many-requests":"Trop de tentatives. Réessayez plus tard.",
    "auth/network-request-failed":"Problème de connexion internet.",
    "permission-denied":"Accès refusé par les règles de sécurité Firebase."
  };
  return m[e && e.code] || ((e && e.message) || "Erreur inconnue");
}
function lockLabel(c){
  return ({public:"Public", approved:"Élèves approuvés", group:"Groupe", users:"Élèves sélectionnés"})[c.accessType] || "Public";
}
function diffBadge(d){ d = String(d || "").toLowerCase(); return d.startsWith("fac") ? "easy" : d.startsWith("dif") ? "hard" : "medium"; }

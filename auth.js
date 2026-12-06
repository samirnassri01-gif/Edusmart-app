/* FICHIER 4 — Connexion, inscription, profil. Le rôle réel est protégé par firestore.rules. */
let currentUser = null, profile = null, registrationInProgress = false;

function showAuthTab(tab){
  $("loginForm").classList.toggle("hidden", tab !== "login");
  $("registerForm").classList.toggle("hidden", tab !== "register");
  $("loginTab").classList.toggle("active", tab === "login");
  $("registerTab").classList.toggle("active", tab === "register");
  $("authMsg").innerHTML = "";
}
function showMsg(text, type){ $("authMsg").innerHTML = msg(text, type); }
const isAdminEmail = e => String(e || "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

async function register(){
  const first = $("regFirst").value.trim(), last = $("regLast").value.trim();
  const email = $("regEmail").value.trim(), pass = $("regPassword").value;
  if(!first || !last || !email || pass.length < 6) return showMsg("Remplissez tous les champs (mot de passe: 6 caractères minimum).", "error");
  registrationInProgress = true;
  try{
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    // Le compte admin n'écrit rien ici: les règles exigent un email vérifié. Son profil est créé à la première connexion.
    if(!isAdminEmail(cred.user.email)){
      await db.collection("users").doc(cred.user.uid).set({
        firstName: first, lastName: last, email: cred.user.email,
        role: "student", approved: false, verified: false, groupIds: [], createdAt: TS()
      });
    }
    try{ await cred.user.sendEmailVerification(); }catch(e){ console.warn("verification mail", e); }
    await auth.signOut();
    registrationInProgress = false;
    showAuthTab("login");
    showMsg("Compte créé. Vérifiez votre email puis connectez-vous. Un élève reste en attente d'approbation.", "success");
  }catch(e){
    registrationInProgress = false;
    showMsg(firebaseError(e), "error");
  }
}
async function login(){
  const email = $("loginEmail").value.trim(), pass = $("loginPassword").value;
  if(!email || !pass) return showMsg("Entrez email et mot de passe.", "error");
  try{ await auth.signInWithEmailAndPassword(email, pass); }
  catch(e){ showMsg(firebaseError(e), "error"); }
}
async function resetPassword(){
  const email = $("loginEmail").value.trim();
  if(!email) return showMsg("Entrez votre email d'abord.", "error");
  try{ await auth.sendPasswordResetEmail(email); showMsg("Email de réinitialisation envoyé.", "success"); }
  catch(e){ showMsg(firebaseError(e), "error"); }
}
async function resendVerification(){
  const email = $("loginEmail").value.trim(), pass = $("loginPassword").value;
  if(!email || !pass) return showMsg("Entrez email et mot de passe, puis réessayez.", "error");
  registrationInProgress = true;
  try{
    const cred = await auth.signInWithEmailAndPassword(email, pass);
    await cred.user.sendEmailVerification();
    await auth.signOut();
    showMsg("Email de vérification renvoyé.", "success");
  }catch(e){ showMsg(firebaseError(e), "error"); }
  registrationInProgress = false;
}
async function logout(){ await auth.signOut(); }

auth.onAuthStateChanged(async u => {
  if(registrationInProgress) return;
  currentUser = u; profile = null;
  if(!u){
    $("appView").classList.add("hidden"); $("authView").classList.remove("hidden");
    return;
  }
  try{
    if(!u.emailVerified){
      await auth.signOut();
      return showMsg("Vérifiez votre email avant de vous connecter (utilisez « Renvoyer l'email » si besoin).", "error");
    }
    if(isAdminEmail(u.email)){
      // Crée ou met à jour le profil professeur (autorisé par les règles seulement si email vérifié).
      await db.collection("users").doc(u.uid).set({
        firstName: "Samir", lastName: "Prof", email: u.email,
        role: "teacher", approved: true, verified: true, updatedAt: TS()
      }, {merge: true});
      profile = {id: u.uid, firstName: "Samir", lastName: "Prof", email: u.email, role: "teacher", approved: true, groupIds: []};
    }else{
      const snap = await db.collection("users").doc(u.uid).get();
      if(!snap.exists){ await auth.signOut(); return showMsg("Profil introuvable. Recréez le compte ou contactez le professeur.", "error"); }
      profile = {id: u.uid, ...snap.data()};
      if(profile.role === "student" && !profile.approved){
        await auth.signOut();
        return showMsg("Votre compte est en attente d'approbation par le professeur.", "error");
      }
      if(!profile.verified){ // marque l'email comme vérifié (champ protégé: seul le prof peut le changer, donc on ne l'écrit pas)
        profile.verified = true;
      }
    }
    $("authView").classList.add("hidden"); $("appView").classList.remove("hidden");
    await startApp();
  }catch(e){
    console.error(e);
    showMsg(firebaseError(e), "error");
  }
});

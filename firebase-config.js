/* FICHIER 1 — Configuration Firebase (publique par nature; la sécurité vient de firestore.rules). */
const firebaseConfig = {
  apiKey: "AIzaSyC4sEj-3q_6yELKm7FpQeZaMWfH56Lsb7c",
  authDomain: "edusmart-957f9.firebaseapp.com",
  projectId: "edusmart-957f9",
  storageBucket: "edusmart-957f9.firebasestorage.app",
  messagingSenderId: "72269199007",
  appId: "1:72269199007:web:502ac9bc8bffcbe25194aa",
  measurementId: "G-C4JR1STH7K"
};
// Sert seulement à l'interface. Les droits réels sont dans firestore.rules (même email, email vérifié).
const ADMIN_EMAIL = "samirbachkar11@gmail.com";
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const TS = () => firebase.firestore.FieldValue.serverTimestamp();

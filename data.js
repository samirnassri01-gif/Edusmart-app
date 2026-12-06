/* FICHIER 2 — Données fixes: chapitres, packs, types. */
const CHAPTERS_2BAC_PC = [["01","Physique","Ondes mécaniques progressives"],["02","Physique","Ondes mécaniques périodiques"],["03","Physique","Propagation de la lumière"],["04","Physique","Décroissance radioactive"],["05","Physique","Noyaux, masse et énergie"],["06","Physique","Dipôle RC"],["07","Physique","Dipôle RL"],["08","Physique","Oscillations libres — RLC"],["09","Physique","RLC en régime sinusoïdal forcé"],["10","Physique","Modulation d’amplitude"],["11","Physique","Lois de Newton"],["12","Physique","Chute libre et mouvement avec frottement"],["13","Physique","Mouvements plans"],["14","Physique","Satellites et planètes"],["15","Physique","Rotation d’un solide"],["16","Physique","Oscillateurs mécaniques"],["17","Physique","Aspects énergétiques des oscillations"],["18","Physique","Atome et mécanique de Newton"],["19","Chimie","Transformations rapides et lentes"],["20","Chimie","Suivi temporel et vitesse de réaction"],["21","Chimie","Transformations dans les deux sens"],["22","Chimie","État d’équilibre d’un système chimique"],["23","Chimie","Réactions acido-basiques et pH"],["24","Chimie","Dosages acido-basiques"],["25","Chimie","Évolution spontanée d’un système chimique"],["26","Chimie","Piles et transformation de l’énergie"],["27","Chimie","Transformations forcées — électrolyse"],["28","Chimie","Estérification et hydrolyse"],["29","Chimie","Contrôle de l’évolution d’un système chimique"]];
const PACK_CATALOG = [
  {id:"pack-2bac-pc", name:"Pack 2BAC PC — Physique & Chimie"},
  {id:"pack-2bac-physique", name:"Pack 2BAC — Physique"},
  {id:"pack-2bac-chimie", name:"Pack 2BAC — Chimie"},
  {id:"pack-national-2bac", name:"Pack National — 2BAC PC"}
];
// Types du Pack (EduGen utilise ces mêmes ids dans son JSON d'export).
const CONTENT_TYPES = [
  {id:"cours",label:"📘 Cours"},{id:"resume",label:"📝 Résumé"},{id:"video",label:"🎥 Vidéo"},
  {id:"exercice",label:"✏️ Exercice"},{id:"correction",label:"✅ Correction"},
  {id:"national",label:"🏆 Exercice type National"},{id:"quiz",label:"🧠 Quiz"}
];
// Type du Pack -> type de contenu (onglets Cours / Exercices / Vidéos / Examens)
const PACK_TYPE_TO_APP = {cours:"course",resume:"course",video:"video",exercice:"exercise",correction:"exercise",national:"exam",quiz:"exercise"};
const ACCESS_TYPES = [
  {id:"public",label:"🔓 Public"},{id:"approved",label:"🔐 Élèves approuvés"},
  {id:"group",label:"👥 Groupe(s)"},{id:"users",label:"👨‍🎓 Élèves sélectionnés"}
];

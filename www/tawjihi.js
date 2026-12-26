/* ===== Tawjihi : écoles, seuils et calculateur de moyenne =====
   Données : www/tawjihi/tawjihi.json (seule source des chiffres, jamais recopiée dans le code).
   Règles suivies : aucun chiffre inventé, chaque seuil porte son année et sa source,
   aucun résultat partiel, jamais de probabilité d'admission.
   Mise à jour d'un seuil : modifier le JSON, sans reconstruire l'APK (voir www/tawjihi/SOURCE.md). */
(function(){
  var BASE = 'tawjihi/';
  var REMOTE = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/tawjihi/tawjihi.json';
  var DATA = null, remoteDone = false, styled = false;
  var FILIERES = [["PC","Sciences physiques (PC)"],["SM","Sciences maths (SM)"],["SVT","SVT"],["TECH","Sciences et technologies (STE/STM)"],["SGC","Sciences gestion-comptabilité"],["ECO","Sciences économiques"],["ETRANGER","Bac étranger"]];
  var state = { filiere: "PC", N: null, R: null, CC: null, error: "" };

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }
  function fr(n){ return (Math.round(n * 100) / 100).toFixed(2).replace('.', ','); }
  function frDate(d){
    var m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : String(d || '');
  }
  function frDelta(n){ var v = Math.round(n * 100) / 100; return (v > 0 ? '+' : '') + v.toFixed(2).replace('.', ','); }
  function modeText(mode){
    if(mode === 'dossier') return 'la sélection sur dossier';
    if(mode === 'concours') return 'le concours';
    if(mode === 'preinscription') return 'la préinscription : aucune note minimale, mais elle est obligatoire';
    return 'les conditions publiées par l\'établissement';
  }
  function confBadge(c){
    var map = {official:'officiel', official_relayed:'officiel relayé', relayed:'relayé', unverified:'non vérifié'};
    return map[c] || c || '';
  }

  /* ---------- styles ---------- */
  function injectStyle(){
    if(styled || document.getElementById('egtwStyle')) return;
    styled = true;
    var css = ''
      + '.egtw-lead{color:#64748b;margin:-4px 2px 10px;font-size:13px;line-height:1.5}'
      + '.egtw-card{background:#fff;border:1px solid #e5e9f2;border-radius:16px;padding:16px;box-shadow:0 1px 2px rgba(15,23,42,.05),0 6px 20px rgba(15,23,42,.06)}'
      + '.egtw-card h3{font-size:16px;font-weight:700;margin:0 0 10px}'
      + '.egtw-grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
      + '.egtw-field{margin:0 0 10px}'
      + '.egtw-field label{display:block;font-size:12px;font-weight:700;color:#475569;margin-bottom:4px}'
      + '.egtw-field input,.egtw-field select{width:100%;border:1.5px solid #e5e9f2;border-radius:12px;padding:11px 12px;font-size:15px;background:#fff}'
      + '.egtw-field input:focus,.egtw-field select:focus{outline:0;border-color:#2563eb}'
      + '.egtw-hint{font-size:12px;color:#64748b;margin-top:6px}'
      + '.egtw-err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600;margin-top:6px}'
      + '.egtw-row{display:flex;gap:12px;align-items:flex-start;background:#fff;border:1px solid #e5e9f2;border-radius:14px;padding:13px;margin-bottom:9px}'
      + '.egtw-row .nm{font-weight:800;font-size:14.5px;line-height:1.25}'
      + '.egtw-row .st{font-size:13px;margin-top:5px;line-height:1.45}'
      + '.egtw-row .sub{font-size:12px;color:#64748b;margin-top:4px}'
      + '.egtw-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;margin-right:5px}'
      + '.egtw-ok{background:#ecfdf5;color:#047857}.egtw-below{background:#fef2f2;color:#b91c1c}.egtw-eq{background:#eff6ff;color:#1d4ed8}'
      + '.egtw-neutral{background:#f4f6fb;color:#475569}.egtw-warn{background:#fff7ed;color:#c2410c}'
      + '.egtw-note{font-weight:800;font-size:15px;white-space:nowrap}'
      + '.egtw-warnbox{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;font-size:12.5px;color:#92400e;margin-top:8px;line-height:1.45}'
      + '.egtw-src{font-size:11.5px;color:#64748b;margin-top:6px}'
      + '.egtw-src a{color:#2563eb;text-decoration:none}'
      + '.egtw-sec{font-size:13px;font-weight:800;color:#334155;margin:18px 2px 8px;text-transform:uppercase;letter-spacing:.04em}'
      + '.egtw-tbl{width:100%;border-collapse:collapse;font-size:13px}'
      + '.egtw-tbl th,.egtw-tbl td{text-align:left;padding:7px 6px;border-bottom:1px solid #eef1f6}'
      + '.egtw-tbl th{font-size:11.5px;color:#64748b;text-transform:uppercase}'
      + '.egtw-rec{margin-top:8px;border-top:1px dashed #e5e9f2;padding-top:8px}'
      + '.egtw-back{background:#f4f6fb;border-radius:12px;padding:9px 13px;font-weight:700;font-size:13.5px;margin-bottom:12px}';
    var st = document.createElement('style');
    st.id = 'egtwStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- données ---------- */
  function valid(j){ return j && Array.isArray(j.schools) && j.schools.length > 0 && j.formulas && j.meta; }
  function loadRemote(){
    if(remoteDone) return;
    remoteDone = true;
    try{
      var ctrl = window.AbortController ? new AbortController() : null;
      var t = ctrl ? setTimeout(function(){ ctrl.abort(); }, 4000) : null;
      fetch(REMOTE + '?t=' + Date.now(), ctrl ? {signal: ctrl.signal, cache:'no-store'} : {cache:'no-store'})
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(j){
          if(t) clearTimeout(t);
          if(!valid(j)) return;
          if(DATA && j.meta && DATA.meta && j.meta.updated_at === DATA.meta.updated_at && j.schools.length === DATA.schools.length) return;
          DATA = j;
          paint();
        }).catch(function(){ if(t) clearTimeout(t); });
    }catch(e){}
  }
  function load(cb){
    if(DATA){ cb(); return; }
    fetch(BASE + 'tawjihi.json', {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ DATA = valid(j) ? j : null; cb(); loadRemote(); })
      .catch(function(){ DATA = null; cb(); });
  }

  /* ---------- calcul (fidèle à la spécification) ---------- */
  function num(v){ return (v === null || v === undefined || v === '' || isNaN(v)) ? null : Number(v); }
  function computeNote(school){
    var f = DATA.formulas[school.formula_id];
    if(!f) return {state:'no_formula'};
    var missing = [];
    (f.inputs || []).forEach(function(k){ if(num(state[k]) === null) missing.push(k); });
    if(missing.length) return {state:'incomplete', missing: missing};
    var N = num(state.N), R = num(state.R), CC = num(state.CC), note;
    if(f.id === 'F1') note = 0.75 * N + 0.25 * R;
    else if(f.id === 'F2') note = 0.5 * N + 0.25 * R + 0.25 * CC;
    else if(f.id === 'F3') note = 0.75 * N + 0.25 * R;
    else return {state:'no_formula'};
    return {state:'ok', note: Math.round(note * 100) / 100, formula: f};
  }
  function compare(school, note){
    var list = school.thresholds || [];
    var t = null;
    for(var i = 0; i < list.length; i++){
      var x = list[i];
      // Contrat de données : un seuil sans année ou sans source ne s'affiche pas.
      if(x && x.filiere === state.filiere && x.value != null && x.year && x.source_id){ t = x; break; }
    }
    if(!t) return {state:'no_threshold'};
    var delta = Math.round((note - t.value) * 100) / 100;
    var st = Math.abs(note - t.value) < 0.005 ? 'equal' : (note > t.value ? 'above' : 'below');
    return {state: st, delta: delta, threshold: t};
  }
  function verdict(school){
    var c = computeNote(school);
    if(c.state === 'incomplete') return {state:'incomplete', missing:c.missing};
    if(c.state === 'no_formula') return {state:'no_formula'};
    if(c.formula && c.formula.id === 'F3') return {state:'no_formula_est', note:c.note};
    var cmp = compare(school, c.note);
    return {state: cmp.state, note: c.note, threshold: cmp.threshold, delta: cmp.delta};
  }

  /* ---------- reconnaissance des établissements privés ---------- */
  // On affiche le statut, le décret, l'année et la réserve. Jamais un verdict, jamais une pastille verte.
  function recStatusLabel(st){
    if(st === 'reconnu') return 'Reconnu par l\'État';
    if(st === 'hors_registre_prive') return 'Hors registre privé (statut dérogatoire)';
    if(st === 'autorise_non_reconnu') return 'Autorisé, mais non reconnu';
    return st ? String(st) : 'Statut non renseigné';
  }
  function recTone(st){ return st === 'reconnu' ? 'egtw-neutral' : 'egtw-warn'; }
  function recExpired(v){
    if(!v) return false;
    var m = String(v).match(/^(\d{4})/);
    return m ? Number(m[1]) <= 2025 : false;
  }
  function recognitionHtml(s, short){
    var r = s.recognition;
    if(!r) return '';
    var out = '<div class="egtw-rec">'
      + '<div><span class="egtw-pill ' + recTone(r.status) + '">' + esc(recStatusLabel(r.status)) + '</span>'
      + '<span style="font-size:12px;color:#475569"> · ' + (r.valid_until ? 'valable jusqu\'à <b>' + esc(r.valid_until) + '</b>' : 'aucune échéance au tableau') + '</span>'
      + '</div>'
      + (r.decree ? '<div class="egtw-src">Décret ' + esc(r.decree) + '</div>' : '')
      + (r.note ? '<div class="egtw-warnbox">' + esc(r.note) + '</div>' : '')
      + (recExpired(r.valid_until) ? '<div class="egtw-warnbox">Reconnaissance valable jusqu\'à ' + esc(r.valid_until) + ' : à vérifier avant de payer une inscription.</div>' : '')
      + '</div>';
    return out;
  }

  /* ---------- rendu ---------- */
  function chipYear(t){
    return 'seuil ' + fr(t.value) + ' / 20 · ' + t.year + ' · source ' + esc(t.source_id);
  }
  function rowHtml(s){
    var v = verdict(s);
    var tone = 'egtw-neutral', label = '', text = '', noteHtml = '';
    var srcLine = '';
    if(v.state === 'above' || v.state === 'below' || v.state === 'equal'){
      var t = v.threshold;
      srcLine = '<div class="egtw-src">' + chipYear(t) + ' · fiabilité : ' + esc(confBadge(t.confidence)) + '</div>';
      noteHtml = '<div class="egtw-note">' + fr(v.note) + '</div>';
      if(v.state === 'above'){
        tone = 'egtw-ok'; label = 'Au-dessus du seuil';
        text = 'Au-dessus du seuil ' + t.year + ' : ' + fr(v.note) + '/20 contre ' + fr(t.value) + '/20, soit ' + frDelta(v.delta) + ' points.';
      }else if(v.state === 'below'){
        tone = 'egtw-below'; label = 'En dessous du seuil';
        text = 'En dessous du seuil ' + t.year + ' : ' + fr(v.note) + '/20 contre ' + fr(t.value) + '/20, soit ' + frDelta(v.delta) + ' points.';
      }else{
        // Le seuil est un minimum à atteindre (sources : « moyenne minimale requise » du ministère
        // pour la médecine, « moyenne minimale des présélectionnés » pour l'ISCAE) : à la note exacte,
        // l'élève est présélectionné, pas recalé.
        tone = 'egtw-ok'; label = 'Pile au seuil : tu passes';
        text = 'Pile au seuil ' + t.year + ' : ' + fr(v.note) + '/20 pour un seuil de ' + fr(t.value) + '/20. Le seuil est un minimum à atteindre, donc tu es présélectionné.';
      }
      if(t.year < Number(DATA.meta.campaign_reference)){
        text += '<div class="egtw-warnbox">Seuil de ' + t.year + '. Celui de ' + DATA.meta.campaign_reference + ' n\'est pas encore publié.</div>';
      }
    }else if(v.state === 'no_threshold'){
      label = 'Seuil non publié';
      text = 'Ta note est de ' + fr(v.note) + '/20. Cette école ne publie pas de seuil : on ne peut pas te dire si tu es au-dessus. Ce qui décide ici : ' + esc(modeText((s.admission || {}).mode)) + '.';
      noteHtml = '<div class="egtw-note">' + fr(v.note) + '</div>';
    }else if(v.state === 'no_formula_est'){
      label = 'Coefficient non publié';
      text = 'Ta note de base est de ' + fr(v.note) + '/20. L\'EST applique ensuite un coefficient qui dépend de ta série et de la filière ; il n\'est pas publié.';
      noteHtml = '<div class="egtw-note">' + fr(v.note) + '</div>';
    }else if(v.state === 'incomplete'){
      label = 'Notes incomplètes';
      text = 'Il manque ta moyenne du ' + esc(labelInput(v.missing)) + ' pour calculer.';
    }else{
      label = 'Pas de formule publiée';
      text = 'Cette école n\'applique pas de formule de présélection publiée : il n\'y a pas de note à calculer.';
      if(s.threshold_note) text += ' <span style="color:#475569">' + esc(s.threshold_note) + '</span>';
    }
    var extra = '';
    if(v.state === 'above' || v.state === 'equal'){
      extra = '<div class="egtw-warnbox">Le seuil donne le droit de passer le concours, pas l\'admission.</div>';
    }
    if(v.state === 'below' && s.id === 'iscae' && (s.caveats || []).length){
      extra = '<div class="egtw-warnbox">' + esc(s.caveats[0]) + '</div>';
    }
    return '<div class="egtw-row" onclick="EdusmartTawjihi.open(\'' + esc(s.id) + '\')">'
      + '<div style="flex:1;min-width:0">'
      + '<div class="nm">' + esc(s.short_name || s.name) + ' <span class="egtw-pill ' + (s.type === 'privee' ? 'egtw-warn' : 'egtw-neutral') + '">' + (s.type === 'privee' ? 'privé' : 'public') + '</span></div>'
      + '<div class="st"><span class="egtw-pill ' + tone + '">' + esc(label) + '</span></div>'
      + '<div class="st">' + text + '</div>'
      + extra + srcLine
      + (s.type === 'privee' ? recognitionHtml(s) : '')
      + '</div>' + noteHtml + '</div>';
  }
  function labelInput(missing){
    var m = DATA.inputs || {};
    return (missing || []).map(function(k){ return (m[k] && m[k].short_label) || k; }).join(' et ');
  }
  function paint(){
    var box = $('tawjihi'); if(!box) return;
    if(!DATA){
      box.innerHTML = '<div class="hero"><h1><i data-i=cap></i> Tawjihi</h1><p>Les données des écoles ne sont pas disponibles dans cette version.</p></div>';
      return;
    }
    var meta = DATA.meta || {};
    var pub = (DATA.schools || []).filter(function(s){ return s.hidden !== true && s.type === 'publique'; });
    var pri = (DATA.schools || []).filter(function(s){ return s.hidden !== true && s.type === 'privee'; });
    var inputs = DATA.inputs || {};
    var html = '<div class="hero"><h1><i data-i=cap></i> Tawjihi</h1><p>Écoles après le bac, seuils publiés et calcul de ta note.</p></div>'
      + '<p class="egtw-lead">Seuils de la campagne ' + esc(meta.campaign_reference || '') + (meta.campaign_reference_label ? ' (' + esc(meta.campaign_reference_label) + ')' : '') + ', mis à jour le ' + esc(frDate(meta.updated_at)) + '. '
      + 'Chaque seuil porte son année et sa source. Un seuil est une note de présélection : il donne le droit de passer le concours, pas l\'admission.</p>'
      + '<div class="egtw-card"><h3>Calculer ma note</h3>'
      + '<div class="egtw-field"><label>Ma filière</label><select id="egtwFil">' + FILIERES.map(function(f){ return '<option value="' + f[0] + '"' + (f[0] === state.filiere ? ' selected' : '') + '>' + esc(f[1]) + '</option>'; }).join('') + '</select></div>'
      + '<div class="egtw-grid2">'
      + '<div class="egtw-field"><label>' + esc((inputs.N || {}).label || 'Moyenne nationale') + '</label><input id="egtwN" type="number" inputmode="decimal" min="0" max="20" step="0.01" placeholder="sur 20"></div>'
      + '<div class="egtw-field"><label>' + esc((inputs.R || {}).label || 'Moyenne régionale') + '</label><input id="egtwR" type="number" inputmode="decimal" min="0" max="20" step="0.01" placeholder="sur 20"></div>'
      + '</div>'
      + '<div class="egtw-field"><label>' + esc((inputs.CC || {}).label || 'Contrôle continu') + ' <span style="font-weight:500;color:#94a3b8">(seulement pour la moyenne du bac)</span></label><input id="egtwCC" type="number" inputmode="decimal" min="0" max="20" step="0.01" placeholder="sur 20"></div>'
      + '<div class="egtw-hint">Deux décimales acceptées. Rien n\'est calculé tant qu\'une note obligatoire manque.</div>'
      + '<div id="egtwErr"></div>'
      + '</div>'
      + '<div id="egtwResults">' + resultsHtml() + '</div>'
      + metaRecognitionHtml()
      + sourcesLegend()
      + '<p class="egtw-lead" style="margin-top:14px">Un seuil est une note de présélection : il donne le droit de passer le concours, pas l\'admission. Aucune probabilité n\'est affichée ici.</p>';
    box.innerHTML = html;
    var fil = $('egtwFil'); if(fil) fil.onchange = function(){ state.filiere = this.value; repaintResults(); };
    ['N','R','CC'].forEach(function(k){
      var el = $('egtw' + k); if(!el) return;
      el.value = state[k] === null ? '' : String(state[k]);
      el.oninput = function(){
        var raw = this.value.trim();
        var v = raw === '' ? null : Number(raw);
        if(v !== null && (isNaN(v) || v < 0 || v > 20)){
          state.error = 'Une moyenne est comprise entre 0 et 20.';
          state[k] = null;
          var e = $('egtwErr'); if(e) e.innerHTML = '<div class="egtw-err">Une moyenne est comprise entre 0 et 20.</div>';
          repaintResults(); return;
        }
        state.error = ''; state[k] = v;
        var e2 = $('egtwErr'); if(e2) e2.innerHTML = '';
        repaintResults();
      };
    });
  }
  function resultsHtml(){
    var pub = DATA.schools.filter(function(s){ return s.hidden !== true && s.type === 'publique'; });
    var pri = DATA.schools.filter(function(s){ return s.hidden !== true && s.type === 'privee'; });
    return '<div class="egtw-sec">Écoles publiques</div>' + pub.map(rowHtml).join('')
      + '<div class="egtw-sec">Établissements privés</div>' + pri.map(rowHtml).join('');
  }
  function repaintResults(){
    var box = $('egtwResults'); if(!box || !DATA) return;
    box.innerHTML = resultsHtml();
  }
  function metaRecognitionHtml(){
    var mr = (DATA.meta || {}).recognition;
    if(!mr) return '';
    return '<div id="egtwMetaRec"><div class="egtw-sec">Reconnaissance des établissements privés</div>'
      + '<div class="egtw-card"><p class="sub" style="margin:0 0 6px">Vérifié le <b>' + esc(mr.checked_at || '') + '</b> · ' + esc(mr.status || '') + '</p>'
      + '<p class="sub" style="margin:0">' + esc(mr.note || '') + '</p>'
      + ((mr.source_ids || []).length ? '<p class="sub" style="margin:6px 0 0">Sources : ' + esc(mr.source_ids.join(', ')) + '</p>' : '')
      + '</div></div>';
  }
  function sourcesLegend(){
    var srcs = DATA.sources || {};
    var ids = Object.keys(srcs).sort();
    return '<details id="egtwSrcs"><summary class="egtw-sec" style="cursor:pointer">Sources des seuils (' + ids.length + ')</summary><div class="egtw-card"><table class="egtw-tbl">'
      + ids.map(function(id){
          var s = srcs[id] || {};
          return '<tr><td style="white-space:nowrap;font-weight:700">' + esc(id) + '</td><td>' + esc(s.publisher || '') + ' — ' + esc(s.title || '')
            + (s.url ? '<br><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url.replace(/^https?:\/\//,'').slice(0,60)) + '</a>' : '')
            + (s.date ? ' <span style="color:#94a3b8">(' + esc(s.date) + ')</span>' : '') + '</td></tr>';
        }).join('')
      + '</table></div></details>';
  }

  /* ---------- fiche école ---------- */
  function open(id){
    if(!DATA) return;
    var s = null;
    DATA.schools.forEach(function(x){ if(x.id === id) s = x; });
    if(!s) return;
    var v = verdict(s);
    var th = (s.thresholds || []).filter(function(t){ return t.value != null && t.year && t.source_id; });
    var fees = s.fees || {};
    var feesHtml = fees.published
      ? (fees.amount_mad_per_year ? '<b>' + esc(String(fees.amount_mad_per_year).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')) + ' DH / an</b>' : '')
        + (fees.registration_mad ? '<br>Inscription : ' + esc(String(fees.registration_mad).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')) + ' DH' : '')
        + (fees.year ? '<br><span style="color:#94a3b8">' + esc(fees.year) + '</span>' : '')
        + (fees.note ? '<br>' + esc(fees.note) : '')
      : esc(fees.note || 'Frais non publiés.');
    var adm = s.admission || {};
    var steps = (adm.steps || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('');
    var dates = adm.dates && Object.keys(adm.dates).length
      ? '<p class="sub">' + Object.keys(adm.dates).map(function(k){ return esc(k) + ' : ' + esc(String(adm.dates[k])); }).join('<br>') + '</p>' : '';
    var caveats = (s.caveats || []).map(function(c){ return '<li>' + esc(c) + '</li>'; }).join('');
    var srcs = (s.sources || []).map(function(id){
      var x = (DATA.sources || {})[id] || {};
      return '<li>' + esc(id) + ' — ' + esc(x.publisher || '') + ', ' + esc(x.title || '') + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener">lien</a>' : '') + '</li>';
    }).join('');
    var body = '<div class="modalhead"><h2>' + esc(s.name) + '</h2><button class="close" onclick="closeModal()">×</button></div>'
      + '<p><span class="badge">' + (s.type === 'privee' ? 'Privé' : 'Public') + '</span>' + (s.family ? '<span class="badge">' + esc(s.family) + '</span>' : '') + (s.duration_years ? '<span class="badge">' + esc(s.duration_years) + ' ans</span>' : '') + '</p>'
      + (s.diploma ? '<p class="sub">' + esc(s.diploma) + '</p>' : '')
      + (v.note != null ? '<div class="egtw-card" style="margin:10px 0"><div class="egtw-src" style="margin:0">Ma note avec la formule ' + esc((DATA.formulas[s.formula_id] || {}).id || '') + '</div><div class="egtw-note" style="font-size:22px">' + fr(v.note) + ' / 20</div>'
          + (v.threshold ? '<div class="egtw-src">Seuil ' + fr(v.threshold.value) + ' · ' + v.threshold.year + ' · source ' + esc(v.threshold.source_id) + '</div>' : '') + '</div>' : '')
      + (th.length ? '<div class="egtw-sec">Seuils publiés</div><table class="egtw-tbl"><tr><th>Filière</th><th>Seuil</th><th>Année</th><th>Source</th></tr>'
          + th.map(function(t){ return '<tr><td>' + esc(t.filiere) + '</td><td><b>' + fr(t.value) + '</b></td><td>' + esc(t.year) + '</td><td>' + esc(t.source_id) + ' <span style="color:#94a3b8">' + esc(confBadge(t.confidence)) + '</span></td></tr>'; }).join('')
          + '</table>' : '')
      + (s.threshold_note ? '<p class="sub" style="margin-top:8px">' + esc(s.threshold_note) + '</p>' : '')
      + (s.recognition ? '<div class="egtw-sec">Reconnaissance</div><div class="egtw-card">'
          + '<p class="sub" style="margin:0 0 6px"><b>' + esc(recStatusLabel(s.recognition.status)) + '</b>'
          + (s.recognition.valid_until ? ' · valable jusqu\'à ' + esc(s.recognition.valid_until) : '') + '</p>'
          + (s.recognition.official_name ? '<p class="sub" style="margin:0 0 6px">Nom au registre : ' + esc(s.recognition.official_name) + '</p>' : '')
          + (s.recognition.category ? '<p class="sub" style="margin:0 0 6px">Catégorie : ' + esc(s.recognition.category) + '</p>' : '')
          + (s.recognition.decree ? '<p class="sub" style="margin:0 0 6px">Décret : ' + esc(s.recognition.decree) + '</p>' : '')
          + (s.recognition.note ? '<p class="sub" style="margin:0 0 6px">' + esc(s.recognition.note) + '</p>' : '')
          + (recExpired(s.recognition.valid_until) ? '<div class="egtw-warnbox">Reconnaissance valable jusqu\'à ' + esc(s.recognition.valid_until) + ' : à vérifier avant de payer une inscription.</div>' : '')
          + '</div>' : '')
      + '<div class="egtw-sec">Frais</div><div class="egtw-card">' + feesHtml + '</div>'
      + '<div class="egtw-sec">Admission</div><div class="egtw-card"><p class="sub"><b>' + esc(adm.mode || '') + '</b>' + (adm.platform ? ' · ' + esc(adm.platform) : '') + '</p>' + (steps ? '<ol style="margin:8px 0 0 18px;font-size:13px;line-height:1.6">' + steps + '</ol>' : '') + dates + '</div>'
      + (caveats ? '<div class="egtw-sec">À savoir</div><ul style="margin:0 0 0 18px;font-size:13px;line-height:1.6">' + caveats + '</ul>' : '')
      + (srcs ? '<div class="egtw-sec">Sources</div><ul style="margin:0 0 0 18px;font-size:12.5px;line-height:1.6">' + srcs + '</ul>' : '');
    if(typeof window.openModal === 'function') window.openModal(body);
  }

  function render(){
    injectStyle();
    if(DATA){ paint(); return; }
    var box = $('tawjihi');
    if(box) box.innerHTML = '<div class="hero"><h1><i data-i=cap></i> Tawjihi</h1><p>Chargement…</p></div>';
    load(function(){ injectStyle(); paint(); });
  }

  window.EdusmartTawjihi = {render: render, open: open};
})();

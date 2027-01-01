/* ===== Concours et orientation après le bac (2BAC) =====
   Deux choses dans la même section : les écoles qui recrutent après le bac, avec ce que
   chacune demande et ce qu'il faut réviser, puis les sujets de concours publiés.
   Les PDF ne sont pas dans l'APK : ils sont lus à distance depuis le dépôt et gardés sur
   le téléphone au premier téléchargement.
   Liste des écoles : www/concours/ecoles.json. Liste des sujets : www/concours/concours.json.
   Le champ path des sujets est la seule source du chemin : certains fichiers portent un
   suffixe (2) ou (3), imposé par GitHub, et ne doivent jamais être reconstruits. */
(function(){
  var BASE = 'concours/';
  var RAW = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/';
  var REMOTE = RAW + 'www/concours/concours.json';
  var REMOTE2 = RAW + 'www/concours/ecoles.json';
  var PDFJS = 'series/pdf.min.js';
  var WORKER = 'series/pdf.worker.min.js';
  var DATA = null, ECO = null, styled = false, libPromise = null;
  var filt = { q: '', famille: '', acces: '' };
  var openK = {};
  var cache = {};
  var viewer = null; var EXTRA = {};

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }
  function mb(n){ return (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  function fs(){ return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Filesystem) || null; }
  function idOf(it){ return it.ecole + '/' + it.annee + '/' + it.epreuve; }
  function url(it){ return RAW + it.path; }
  function cachePath(it){ return 'concours/' + (it.fichier || String(it.path || it.doc || 'x').split('/').pop()); }
  function norm(s){
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[àâä]/g,'a').replace(/[éèêë]/g,'e').replace(/[îï]/g,'i')
      .replace(/[ôö]/g,'o').replace(/[ùûü]/g,'u').replace(/ç/g,'c');
  }

  function injectStyle(){
    if(styled || document.getElementById('egcoStyle')) return;
    styled = true;
    var css = ''
      + '.egco-lead{color:#64748b;margin:-4px 2px 10px;font-size:13px;line-height:1.5}'
      + '.egco-warn{background:#fff7ed;border:1px solid #fdba74;border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:1.45;color:#7c2d12;margin:0 0 12px}'
      + '.egco-search{width:100%;box-sizing:border-box;border:1.5px solid #e5e9f2;border-radius:12px;padding:11px 12px;font-size:14px;background:#fff;margin:0 0 8px}'
      + '.egco-filters{display:flex;gap:8px;margin:0 0 12px}'
      + '.egco-filters select{flex:1;border:1.5px solid #e5e9f2;border-radius:12px;padding:10px 11px;font-size:13px;background:#fff}'
      + '.egco-fam{font-size:11.5px;font-weight:800;color:#94a3b8;letter-spacing:.05em;margin:16px 2px 6px;text-transform:uppercase}'
      + '.egco-item{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e5e9f2;border-radius:14px;padding:11px 12px;margin-bottom:8px;cursor:pointer}'
      + '.egco-item .sig{font-weight:800;font-size:13px;color:#1e40af;background:#eaf0ff;border-radius:8px;padding:4px 7px;white-space:nowrap}'
      + '.egco-item .mid{flex:1;min-width:0}'
      + '.egco-item .nm{font-weight:700;font-size:13.5px;line-height:1.3}'
      + '.egco-item .vl{font-size:11.5px;color:#64748b;margin-top:2px}'
      + '.egco-item .ar{color:#94a3b8;font-size:16px;font-weight:800}'
      + '.egco-tag{display:inline-block;padding:2px 7px;border-radius:999px;font-size:10.5px;font-weight:800;margin-left:4px}'
      + '.egco-reg{background:#fef3c7;color:#92400e}.egco-ouv{background:#ecfdf5;color:#047857}.egco-pri{background:#ede9fe;color:#5b21b6}'
      + '.egco-det{background:#fff;border:1px solid #e5e9f2;border-top:0;border-radius:0 0 14px 14px;margin:-9px 0 10px;padding:12px}'
      + '.egco-sec{margin:0 0 10px}'
      + '.egco-lbl{font-size:11px;font-weight:800;color:#94a3b8;letter-spacing:.05em;text-transform:uppercase;margin-bottom:4px}'
      + '.egco-txt{font-size:13px;color:#334155;line-height:1.5}'
      + '.egco-li{font-size:12.5px;color:#334155;line-height:1.5;margin:0 0 3px;padding-left:14px;position:relative}'
      + '.egco-li:before{content:"·";position:absolute;left:4px;color:#94a3b8;font-weight:800}'
      + '.egco-dt{display:flex;gap:8px;font-size:12.5px;line-height:1.45;margin-bottom:3px}'
      + '.egco-dt b{min-width:0;flex:1;font-weight:600;color:#0f172a}'
      + '.egco-dt span{color:#64748b;white-space:nowrap}'
      + '.egco-rv{background:#eef4ff;border-left:4px solid #2563eb;border-radius:0 10px 10px 0;padding:10px 11px;font-size:13px;line-height:1.5;color:#0f172a}'
      + '.egco-rs{background:#fffbeb;border:1px dashed #f0c36d;border-radius:10px;padding:10px 11px;font-size:12.5px;line-height:1.5;color:#4b3a12}'
      + '.egco-src{font-size:11.5px;color:#94a3b8;line-height:1.45;margin-top:8px}'
      + '.egco-sj{display:flex;align-items:center;flex-wrap:wrap;gap:10px;border-top:1px solid #eef1f7;padding:9px 0 0;margin-top:10px}'
      + '.egco-sj .t{flex:1;min-width:0;font-size:12.5px;font-weight:600;line-height:1.3}'
      + '.egco-sj .s{font-size:11px;color:#64748b;font-weight:500;margin-top:2px}'
      + '.egco-btn{border-radius:10px;padding:8px 11px;font-size:12.5px;font-weight:700;background:#2563eb;color:#fff;white-space:nowrap}' + '.egco-btn.alt{background:#0f766e;margin-left:6px}'
      + '.egco-ov{position:fixed;inset:0;z-index:240;background:#0b1220;display:flex;flex-direction:column}'
      + '.egco-bar{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;color:#fff}'
      + '.egco-bar button{background:rgba(255,255,255,.14);color:#fff;border-radius:12px;padding:9px 13px;font-size:13.5px;font-weight:700}'
      + '.egco-ttl{flex:1;min-width:0;font-weight:800;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.egco-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 8px 90px}'
      + '.egco-pages{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:10px}'
      + '.egco-page{position:relative;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.45);min-height:320px}'
      + '.egco-page canvas{display:block;width:100%;height:auto}'
      + '.egco-page .ph{position:absolute;inset:0;display:grid;place-items:center;color:#94a3b8;font-size:12.5px}'
      + '.egco-foot{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(11,18,32,.94);color:#e2e8f0;font-size:13px;font-weight:700}'
      + '.egco-foot button{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.16);color:#fff;font-size:20px;font-weight:800;line-height:1}'
      + '.egco-foot .sep{flex:1}'
      + '.egco-msg{color:#cbd5e1;font-size:13.5px;padding:14px 2px;text-align:center}';
    var st = document.createElement('style');
    st.id = 'egcoStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- données ---------- */
  function validJ(j){ return j && Array.isArray(j.items) && j.items.length > 0; }
  function validE(j){ return j && Array.isArray(j.ecoles) && j.ecoles.length > 0; }
  function load(cb){
    if(DATA && ECO){ cb(); return; }
    var n = 0;
    function done(){ n++; if(n >= 2) cb(); }
    fetch(BASE + 'concours.json', {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ DATA = validJ(j) ? j : null; })
      .catch(function(){ DATA = null; })
      .then(done);
    fetch(BASE + 'ecoles.json', {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ ECO = validE(j) ? j : null; })
      .catch(function(){ ECO = null; })
      .then(done);
  }

  /* ---------- liste ---------- */
  function familles(){
    var f = (ECO && ECO.familles) || [];
    return f.slice().sort(function(a, b){ return (a.ordre || 99) - (b.ordre || 99); });
  }
  function ecoles(){
    var list = (ECO && ECO.ecoles) || [];
    var q = norm(filt.q).trim();
    return list.filter(function(e){
      if(filt.famille && e.famille !== filt.famille) return false;
      if(filt.acces && e.acces !== filt.acces) return false;
      if(!q) return true;
      var hay = norm([e.nom, e.sigle, (e.villes || []).join(' '), (e.conditions || []).join(' '), (e.debouches || []).join(' ')].join(' '));
      return hay.indexOf(q) >= 0;
    });
  }
  function itemsOf(k){
    return (DATA && DATA.items || []).filter(function(it){ return it.ecole === k; })
      .sort(function(a, b){ return (Number(b.annee) - Number(a.annee)) || String(a.epreuve).localeCompare(String(b.epreuve)); });
  }
  function tags(e){
    var out = '';
    out += e.acces === 'ouvert' ? '<span class="egco-tag egco-ouv">accès ouvert</span>' : '<span class="egco-tag egco-reg">accès régulé</span>';
    if(e.statut === 'prive_reconnu') out += '<span class="egco-tag egco-pri">privé reconnu</span>';
    return out;
  }
  function itemHtml(e){
    var open = !!openK[e.k];
    var villes = (e.villes || []).slice(0, 3).join(', ');
    var h = '<div class="egco-item" onclick="EdusmartConcours.toggle(\'' + esc(e.k) + '\')">'
      + '<div class="sig">' + esc(e.sigle || e.k.toUpperCase()) + '</div>'
      + '<div class="mid"><div class="nm">' + esc(e.nom) + '</div>'
      + '<div class="vl">' + tags(e) + (villes ? ' · ' + esc(villes) : '') + '</div></div>'
      + '<div class="ar">' + (open ? '▾' : '▸') + '</div></div>';
    if(open) h += detailHtml(e);
    return h;
  }
  function li(arr){
    return (arr || []).map(function(x){ return '<div class="egco-li">' + esc(x) + '</div>'; }).join('');
  }
  function detailHtml(e){
    var h = '<div class="egco-det">';
    if(e.sous_titre) h += '<div class="egco-sec"><div class="egco-txt">' + esc(e.sous_titre) + '</div></div>';
    if(e.texte) h += '<div class="egco-sec"><div class="egco-txt">' + esc(e.texte) + '</div></div>';
    if((e.conditions || []).length){
      h += '<div class="egco-sec"><div class="egco-lbl">Qui peut candidater et à quelles conditions</div>' + li(e.conditions) + '</div>';
    }
    if(e.series && e.series.length){
      h += '<div class="egco-sec"><div class="egco-lbl">Séries de bac</div><div class="egco-txt">' + esc(e.series.join(' · ')) + '</div></div>';
    }
    if(e.candidature && (e.candidature.plateforme || (e.candidature.etapes || []).length)){
      h += '<div class="egco-sec"><div class="egco-lbl">Comment candidater</div>';
      if(e.candidature.plateforme) h += '<div class="egco-txt">' + esc(e.candidature.plateforme) + '</div>';
      h += li(e.candidature.etapes) + '</div>';
    }
    if((e.dates || []).length){
      h += '<div class="egco-sec"><div class="egco-lbl">Dates habituelles' + (e.dates_campagne ? ' (campagne ' + esc(e.dates_campagne) + ')' : '') + '</div>';
      e.dates.forEach(function(d){
        var per = d.periode || '';
        if(d.campagne && per.indexOf(d.campagne) < 0) per = per + ' (' + d.campagne + ')';
        h += '<div class="egco-dt"><b>' + esc(d.label) + '</b><span>' + esc(per) + '</span></div>';
      });
      if(e.reconfirmer) h += '<div class="egco-src">' + esc(e.reconfirmer) + '</div>';
      h += '</div>';
    }
    if(e.reviser) h += '<div class="egco-sec"><div class="egco-lbl">À réviser</div><div class="egco-rv">' + esc(e.reviser) + '</div></div>';
    if((e.debouches || []).length){
      h += '<div class="egco-sec"><div class="egco-lbl">Débouchés</div>' + li(e.debouches) + '</div>';
    }
    if(e.places) h += '<div class="egco-sec"><div class="egco-lbl">Places</div><div class="egco-txt">' + esc(e.places) + '</div></div>';
    if(e.frais) h += '<div class="egco-sec"><div class="egco-lbl">Frais</div><div class="egco-txt">' + esc(e.frais) + '</div></div>';
    if(e.manque){
      h += '<div class="egco-sec"><div class="egco-rs"><div class="egco-lbl">' + esc(e.manque_titre || 'Ce qui manque') + '</div>' + esc(e.manque) + '</div></div>';
    }
    var its = itemsOf(e.k);
    if(its.length){
      h += '<div class="egco-sec"><div class="egco-lbl">Sujets de concours (' + its.length + ')</div>';
      its.forEach(function(it){
        var done = !!cache[idOf(it)];
        h += '<div class="egco-sj"><div class="t">' + esc(it.annee) + ' · ' + esc(String(it.epreuve).replace(/-/g, ' '))
          + '<div class="s">' + (it.pages ? it.pages + ' pages · ' : '') + mb(it.octets || 0) + ' · ' + (done ? 'déjà sur le téléphone' : 'en ligne') + '</div></div>'
          + '<button class="egco-btn" onclick="event.stopPropagation();EdusmartConcours.open(\'' + esc(idOf(it)) + '\')">Ouvrir</button>' + corrigeBtn(it) + '</div>';
      });
      h += '</div>';
    }
    if(e.source) h += '<div class="egco-src">Source : ' + esc(e.source) + (e.verifie_le ? ' · vérifié le ' + esc(e.verifie_le) : '') + '</div>';
    h += '</div>';
    return h;
  }
  function listHtml(){
    if(!ECO) return '<div class="egco-lead">Les fiches ne sont pas disponibles dans cette version.</div>';
    var list = ecoles();
    if(!list.length) return '<div class="egco-lead">Aucune école ne correspond à cette recherche.</div>';
    var out = '';
    familles().forEach(function(f){
      var inFam = list.filter(function(e){ return e.famille === f.k; });
      if(!inFam.length) return;
      out += '<div class="egco-fam">' + esc(f.nom) + '</div>';
      inFam.forEach(function(e){ out += itemHtml(e); });
    });
    return out;
  }
  function counts(){
    var n = (ECO && ECO.ecoles || []).length;
    var s = (DATA && DATA.items || []).length;
    return {n:n, s:s};
  }
  function blockHtml(){
    var c = counts();
    var warn = (ECO && ECO.avertissement) ? '<div class="egco-warn">' + esc(ECO.avertissement) + '</div>' : '';
    var note = (ECO && ECO.note_source) ? '<div class="egco-src">' + esc(ECO.note_source) + '</div>' : '';
    var fams = familles().map(function(f){
      return '<option value="' + esc(f.k) + '"' + (filt.famille === f.k ? ' selected' : '') + '>' + esc(f.nom) + '</option>';
    }).join('');
    return '<div class="section-title"><h2><i data-i=file></i> Concours après le bac</h2></div>'
      + '<p class="egco-lead">' + c.n + ' écoles qui recrutent après le bac : qui peut candidater, les conditions, la candidature, les dates et les débouchés. '
      + 'Et ' + c.s + ' sujets de concours publiés depuis 2020, à ouvrir directement.</p>'
      + warn
      + '<input class="egco-search" id="egcoQ" placeholder="Chercher une école, une ville, une filière..." value="' + esc(filt.q) + '" oninput="EdusmartConcours.setQ(this.value)">'
      + '<div class="egco-filters">'
      + '<select id="egcoFam" onchange="EdusmartConcours.setFamille(this.value)"><option value="">Toutes les familles</option>' + fams + '</select>'
      + '<select id="egcoAcc" onchange="EdusmartConcours.setAcces(this.value)">'
      + '<option value="">Régulé et ouvert</option>'
      + '<option value="regule"' + (filt.acces === 'regule' ? ' selected' : '') + '>Accès régulé</option>'
      + '<option value="ouvert"' + (filt.acces === 'ouvert' ? ' selected' : '') + '>Accès ouvert</option>'
      + '</select></div>'
      + '<div id="egcoList">' + listHtml() + '</div>'
      + note;
  }
  function paint(){
    var host = $('egcoBlock');
    if(!host){ injectStyle(); entry(); return; }
    host.innerHTML = blockHtml();
    refreshCache();
  }
  function entry(){
    var view = $('tawjihi'); if(!view) return;
    injectStyle();
    if($('egcoBlock')) return;
    var box = document.createElement('div');
    box.id = 'egcoBlock';
    box.innerHTML = '<div class="egco-lead">Chargement…</div>';
    view.insertBefore(box, view.firstChild);
    if(DATA && ECO){ paint(); return; }
    load(function(){ paint(); });
  }
  function refreshCache(){
    (DATA && DATA.items || []).forEach(function(it){ isCached(it, function(){}); });
  }
  function repaintList(){
    var l = $('egcoList');
    if(l) l.innerHTML = listHtml();
  }
  function setQ(v){ filt.q = v; repaintList(); }
  function setFamille(v){ filt.famille = v; repaintList(); }
  function setAcces(v){ filt.acces = v; repaintList(); }
  function toggle(k){
    openK[k] = !openK[k];
    var e = null;
    (ECO && ECO.ecoles || []).forEach(function(x){ if(x.k === k) e = x; });
    var l = $('egcoList');
    if(l && e) l.innerHTML = listHtml();
  }

  /* ---------- cache local ---------- */
  function isCached(it, cb){
    var id = idOf(it);
    if(cache[id]) return cb(true);
    var F = fs();
    if(!F) return cb(false);
    F.stat({path: cachePath(it), directory: 'DATA'})
      .then(function(){ cache[id] = true; cb(true); })
      .catch(function(){ cb(false); });
  }
  function saveToCache(it, arrayBuffer, cb){
    var F = fs();
    if(!F) return cb(false);
    try{
      var bytes = new Uint8Array(arrayBuffer), bin = '', chunk = 0x8000;
      for(var i = 0; i < bytes.length; i += chunk){
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      var b64 = btoa(bin);
      F.writeFile({path: cachePath(it), data: b64, directory: 'DATA', recursive: true})
        .then(function(){ cache[idOf(it)] = true; cb(true); })
        .catch(function(e){ console.warn('cache', e); cb(false); });
    }catch(e){ cb(false); }
  }
  function readCache(it, cb){
    var F = fs();
    if(!F) return cb(null);
    F.readFile({path: cachePath(it), directory: 'DATA'})
      .then(function(r){
        var bin = atob(r.data), n = bin.length, bytes = new Uint8Array(n);
        for(var i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
        cb(bytes);
      })
      .catch(function(){ cb(null); });
  }

  /* ---------- lecteur ---------- */
  function loadLib(){
    if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if(libPromise) return libPromise;
    libPromise = new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = PDFJS;
      s.onload = function(){
        if(!window.pdfjsLib) return reject(new Error('pdf.js'));
        try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER; }catch(e){}
        resolve(window.pdfjsLib);
      };
      s.onerror = function(){
        var s2 = document.createElement('script');
        s2.src = RAW + 'www/series/pdf.min.js';
        s2.onload = function(){
          if(!window.pdfjsLib) return reject(new Error('pdf.js'));
          try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc = RAW + 'www/series/pdf.worker.min.js'; }catch(e){}
          resolve(window.pdfjsLib);
        };
        s2.onerror = function(){ reject(new Error('pdf.js')); };
        document.head.appendChild(s2);
      };
      document.head.appendChild(s);
    });
    return libPromise;
  }
  function find(id){
    var out = null;
    if(EXTRA[id]) return EXTRA[id]; (DATA && DATA.items || []).forEach(function(it){ if(idOf(it) === id) out = it; });
    return out;
  }
  function closeViewer(){
    if(viewer){
      if(viewer.io){ try{ viewer.io.disconnect(); }catch(e){} }
      if(viewer.ov && viewer.ov.parentNode) viewer.ov.parentNode.removeChild(viewer.ov);
      viewer = null; document.body.style.overflow = '';
    }
  }
  /* Libellés des sujets : le nom de l'école et le nom de l'épreuve.
     Ces deux fonctions manquaient, et le clic sur « Ouvrir » s'arrêtait sur une
     ReferenceError avant même d'afficher le lecteur. */
  function ecoleMeta(k){
    var out = { n: String(k == null ? '' : k) };
    (ECO && ECO.ecoles || []).forEach(function(e){ if(e.k === k) out = { n: e.nom || e.sigle || e.k, e: e }; });
    return out;
  }
  function epreuveLabel(x){
    var s = String(x == null ? '' : x).replace(/-/g, ' ').trim();
    var map = {
      mathematiques: 'Mathématiques', maths: 'Mathématiques', physique: 'Physique', chimie: 'Chimie',
      svt: 'SVT', informatique: 'Informatique', anglais: 'Anglais', francais: 'Français',
      arabe: 'Arabe', philosophie: 'Philosophie', economie: 'Économie', technique: 'Technique'
    };
    var lab = map[s] || s;
    return lab ? lab.charAt(0).toUpperCase() + lab.slice(1) : '';
  }

  function corrigeBtn(it){ if(!it || !it.corrige || !it.corrige.doc) return ''; return '<button class="egco-btn alt" onclick="event.stopPropagation();EdusmartConcours.openCorrige(' + "'" + esc(idOf(it)) + "'" + ')">Corrigé</button>'; }
  function fetchCorrige(it, start, fail){ var dbh = null; try{ dbh = (typeof db !== 'undefined') ? db : null; }catch(e){} if(!dbh) return fail('Le corrigé demande une connexion à l’application.'); var p = String(it.doc || '').split('/'); if(p.length < 2) return fail('Le corrigé n’est pas encore disponible.'); dbh.collection(p[0]).doc(p[1]).get().then(function(s){ if(!s.exists) return fail('Le corrigé n’est pas encore disponible.'); var d = s.data() || {}; var b64 = d.base64 || d.pdf_base64 || ''; if(!b64) return fail('Le corrigé n’est pas encore disponible.'); var bin = atob(b64); var n = bin.length; var bytes = new Uint8Array(n); for(var i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i); start(bytes); }).catch(function(){ fail('Le corrigé n’est pas accessible avec ce compte.'); }); }
  function openCorrige(id){ var it = find(id); if(!it || !it.corrige || !it.corrige.doc) return; var c = it.corrige; var base = ecoleMeta(it.ecole).n + ' ' + it.annee + ' · ' + epreuveLabel(it.epreuve); var ci = { ecole: it.ecole, annee: it.annee, epreuve: 'corrige', titre: base + ' — corrigé', doc: c.doc, fichier: c.fichier || '', octets: c.octets || 0, pages: c.pages || 0 }; EXTRA[idOf(ci)] = ci; open(idOf(ci)); }
  function open(id){
    var it = find(id); if(!it) return;
    closeViewer();
    var title = it.titre || (ecoleMeta(it.ecole).n + ' ' + it.annee + ' · ' + epreuveLabel(it.epreuve));
    var ov = document.createElement('div');
    ov.className = 'egco-ov';
    ov.innerHTML = '<div class="egco-bar"><button id="egcoBack">‹ Retour</button><div class="egco-ttl">' + esc(title) + '</div></div>'
      + '<div class="egco-scroll" id="egcoScroll"><div class="egco-pages" id="egcoPages"><div class="egco-msg">Chargement du sujet…</div></div></div>'
      + '<div class="egco-foot"><button id="egcoZout">−</button><span id="egcoZoom">100 %</span><button id="egcoZin">+</button><span class="sep"></span><span id="egcoPg">page 1</span></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    viewer = {ov: ov, it: it, pdf: null, zoom: 1, io: null, rendered: {}};
    $('egcoBack').onclick = closeViewer;
    $('egcoZin').onclick = function(){ setZoom(viewer.zoom + 0.25); };
    $('egcoZout').onclick = function(){ setZoom(Math.max(0.5, viewer.zoom - 0.25)); };
    var sc = $('egcoScroll');
    sc.addEventListener('scroll', function(){ pgLabel(); }, {passive: true});

    var msg = $('egcoPages');
    function fail(txt){
      if(!viewer) return;
      var p = $('egcoPages');
      if(p) p.innerHTML = '<div class="egco-msg">' + esc(txt) + '</div>';
    }
    function start(bytes){
      loadLib().then(function(lib){
        return lib.getDocument({data: bytes}).promise;
      }).then(function(pdf){
        if(!viewer) return;
        viewer.pdf = pdf; buildPages(pdf);
      }).catch(function(){ fail('Le sujet n\'a pas pu s\'ouvrir. Vérifie la connexion, puis réessaie.'); });
    }
    readCache(it, function(bytes){
      if(!bytes && it.doc){ fetchCorrige(it, start, fail); return; } if(bytes && bytes.length){ start(bytes); return; }
      if(msg) msg.innerHTML = '<div class="egco-msg">Téléchargement du sujet (' + mb(it.octets || 0) + ')…</div>';
      fetch(url(it)).then(function(r){
        if(!r.ok) throw new Error('http ' + r.status);
        return r.arrayBuffer();
      }).then(function(buf){
        saveToCache(it, buf, function(){ var l = $('egcoList'); if(l) l.innerHTML = listHtml(); });
        start(new Uint8Array(buf));
      }).catch(function(){ fail('Le téléchargement a échoué. Vérifie la connexion, puis réessaie.'); });
    });
  }
  function setZoom(z){
    if(!viewer || !viewer.pdf) return;
    viewer.zoom = Math.min(3, Math.max(0.5, Math.round(z * 4) / 4));
    var lab = $('egcoZoom'); if(lab) lab.textContent = Math.round(viewer.zoom * 100) + ' %';
    buildPages(viewer.pdf, true);
  }
  function buildPages(pdf, keepScroll){
    var host = $('egcoPages'); if(!host) return;
    var prevTop = keepScroll ? (($('egcoScroll') || {}).scrollTop || 0) : 0;
    if(viewer.io){ try{ viewer.io.disconnect(); }catch(e){} viewer.io = null; }
    host.innerHTML = ''; viewer.rendered = {};
    var frag = document.createDocumentFragment();
    for(var n = 1; n <= pdf.numPages; n++){
      var d = document.createElement('div');
      d.className = 'egco-page'; d.dataset.page = String(n);
      d.innerHTML = '<div class="ph">page ' + n + '</div>';
      frag.appendChild(d);
    }
    host.appendChild(frag);
    if(keepScroll){ var sc = $('egcoScroll'); if(sc) sc.scrollTop = prevTop; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        var d = en.target, n = Number(d.dataset.page);
        if(viewer.rendered[n]) return;
        viewer.rendered[n] = true;
        drawPage(pdf, n, d);
      });
    }, {root: $('egcoScroll'), rootMargin: '800px 0px'});
    viewer.io = io;
    Array.prototype.forEach.call(host.children, function(d){ io.observe(d); });
    pgLabel();
  }
  function drawPage(pdf, n, box){
    pdf.getPage(n).then(function(page){
      var sc = $('egcoScroll');
      var avail = Math.max(240, ((sc ? sc.clientWidth : 360) - 16));
      var base = page.getViewport({scale: 1});
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var scale = (avail / base.width) * dpr * (viewer ? viewer.zoom : 1);
      var vp = page.getViewport({scale: scale});
      var cv = document.createElement('canvas');
      cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
      cv.style.width = '100%'; cv.style.height = 'auto';
      var ph = box.querySelector('.ph'); if(ph) ph.parentNode.removeChild(ph);
      box.appendChild(cv); box.style.minHeight = '0';
      page.render({canvasContext: cv.getContext('2d'), viewport: vp}).promise.catch(function(){});
    }).catch(function(){});
  }
  function pgLabel(){
    if(!viewer) return;
    var sc = $('egcoScroll'), lab = $('egcoPg');
    if(!sc || !lab) return;
    var mid = sc.scrollTop + sc.clientHeight * 0.35;
    var kids = $('egcoPages').children, cur = 1, total = kids.length;
    for(var i = 0; i < kids.length; i++){ if(kids[i].offsetTop <= mid) cur = i + 1; }
    lab.textContent = 'page ' + cur + ' / ' + total;
  }

  window.EdusmartConcours = {entry: entry, open: open, openCorrige: openCorrige, toggle: toggle, setQ: setQ, setFamille: setFamille, setAcces: setAcces, close: closeViewer};
})();

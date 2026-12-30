/* ===== Concours post-bac (2BAC) : sujets des écoles =====
   Les PDF ne sont pas dans l'APK. Ils sont servis depuis le dépôt
   (raw.githubusercontent.com) et gardés sur le téléphone au premier téléchargement
   (Capacitor Filesystem, dossier de données de l'app). Un sujet déjà lu s'ouvre hors connexion.
   Liste : www/concours/concours.json. Le champ path est la seule source du chemin :
   certains fichiers portent un suffixe (2) ou (3), imposé par GitHub, et ne doivent
   jamais être reconstruits depuis l'année et l'épreuve. */
(function(){
  var BASE = 'concours/';
  var REMOTE = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/concours/concours.json';
  var RAW = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/';
  var PDFJS = 'series/pdf.min.js';
  var WORKER = 'series/pdf.worker.min.js';
  var DATA = null, remoteDone = false, styled = false, libPromise = null;
  var filt = { ecole: '', annee: '' };
  var cache = {};        // id -> true si le fichier est sur le téléphone
  var viewer = null;

  var ECOLES = [
    { k: 'ensa',   n: 'ENSA',   d: 'Écoles nationales des sciences appliquées' },
    { k: 'ensam',  n: 'ENSAM',  d: 'Arts et Métiers' },
    { k: 'encg',   n: 'ENCG',   d: 'École nationale de commerce et de gestion' },
    { k: 'ispits', n: 'ISPITS', d: 'Institut supérieur des professions infirmières' }
  ];
  var SANS = [
    { k: 'fst',   n: 'FST',   d: 'Facultés des sciences et techniques' },
    { k: 'est',   n: 'EST',   d: 'Écoles supérieures de technologie' },
    { k: 'iscae', n: 'ISCAE', d: 'Institut supérieur de commerce et d administration' },
    { k: 'ens',   n: 'ENS',   d: 'Écoles normales supérieures' }
  ];
  var EPREUVES = {
    'mathematiques': 'Mathématiques',
    'physique-chimie': 'Physique-chimie',
    'physique': 'Physique',
    'chimie': 'Chimie',
    'svt': 'SVT',
    'francais': 'Français',
    'culture-generale': 'Culture générale',
    'tafem': 'TAFEM',
    'tafem-memorisation': 'TAFEM (mémorisation)',
    'svt-variante': 'SVT (variante)',
    'svt-diet-ibo-iar-ind-ism-isusi': 'SVT (DIET, IBO, IAR, IND, ISM, ISUSI)',
    'svt-ergo-ig-inp-isfsc-kine-oph-psm-se': 'SVT (ERGO, IG, INP, ISFSC, KINE, OPH, PSM, SE)',
    'svt-ergo-inf-isfsc-kine-oph-psm-se-sf': 'SVT (ERGO, INF, ISFSC, KINE, OPH, PSM, SE, SF)'
  };

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }
  function mb(n){ return (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  function fs(){ return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Filesystem) || null; }
  function ecoleMeta(k){
    for(var i = 0; i < ECOLES.length; i++) if(ECOLES[i].k === k) return ECOLES[i];
    for(var j = 0; j < SANS.length; j++) if(SANS[j].k === k) return SANS[j];
    return { k: k, n: String(k).toUpperCase(), d: '' };
  }
  function epreuveLabel(e){
    if(EPREUVES[e]) return EPREUVES[e];
    return String(e || '').replace(/-/g, ' ').replace(/^./, function(c){ return c.toUpperCase(); });
  }
  function idOf(it){ return it.ecole + '/' + it.annee + '/' + it.epreuve; }

  function injectStyle(){
    if(styled || document.getElementById('egcoStyle')) return;
    styled = true;
    var css = ''
      + '.egco-lead{color:#64748b;margin:-4px 2px 10px;font-size:13px;line-height:1.5}'
      + '.egco-filters{display:flex;gap:8px;margin:0 0 12px}'
      + '.egco-filters select{flex:1;border:1.5px solid #e5e9f2;border-radius:12px;padding:10px 11px;font-size:14px;background:#fff}'
      + '.egco-ec{margin:0 0 14px}'
      + '.egco-ech{display:flex;align-items:baseline;gap:8px;margin:2px 2px 8px}'
      + '.egco-ech b{font-size:15px}'
      + '.egco-ech span{font-size:12px;color:#64748b}'
      + '.egco-ech i{margin-left:auto;font-style:normal;font-size:11.5px;font-weight:700;color:#1e40af;background:#eaf0ff;border-radius:999px;padding:2px 8px}'
      + '.egco-yr{font-size:11.5px;font-weight:800;color:#94a3b8;margin:8px 2px 5px;letter-spacing:.03em}'
      + '.egco-row{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e5e9f2;border-radius:14px;padding:12px 13px;margin-bottom:8px}'
      + '.egco-row .ttl{flex:1;min-width:0;font-weight:700;font-size:14px;line-height:1.3}'
      + '.egco-row .sub{font-size:12px;color:#64748b;margin-top:3px;font-weight:500}'
      + '.egco-st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}'
      + '.egco-on{background:#ecfdf5;color:#047857}.egco-off{background:#f4f6fb;color:#475569}'
      + '.egco-btn{border-radius:11px;padding:9px 12px;font-size:13px;font-weight:700;background:#2563eb;color:#fff;white-space:nowrap}'
      + '.egco-btn.ghost{background:#eaf0ff;color:#1e40af}'
      + '.egco-soon{background:#f8fafc;border:1px dashed #cbd5e1;border-radius:14px;padding:11px 13px;margin-bottom:8px;font-size:13px;color:#475569}'
      + '.egco-soon b{display:block;font-size:13.5px;color:#0f172a}'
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
  function valid(j){ return j && Array.isArray(j.items) && j.items.length > 0; }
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
          if(DATA && j.items.length === DATA.items.length) return;
          DATA = j; paint();
        }).catch(function(){ if(t) clearTimeout(t); });
    }catch(e){}
  }
  function load(cb){
    if(DATA){ cb(); return; }
    fetch(BASE + 'concours.json', {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ DATA = valid(j) ? j : null; cb(); loadRemote(); })
      .catch(function(){ DATA = null; cb(); });
  }
  function url(it){ return RAW + it.path; }
  function cachePath(it){ return 'concours/' + it.fichier; }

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

  /* ---------- liste ---------- */
  function itemsOf(ecole){
    return (DATA.items || []).filter(function(it){
      if(it.ecole !== ecole) return false;
      if(filt.annee && String(it.annee) !== String(filt.annee)) return false;
      return true;
    }).sort(function(a, b){ return (Number(b.annee) - Number(a.annee)) || a.epreuve.localeCompare(b.epreuve); });
  }
  function rowHtml(it){
    var done = !!cache[idOf(it)];
    return '<div class="egco-row">'
      + '<div class="ttl">' + esc(epreuveLabel(it.epreuve))
      + '<div class="sub">' + (it.pages ? it.pages + ' pages · ' : '') + mb(it.octets || 0) + ' · <span class="egco-st ' + (done ? 'egco-on' : 'egco-off') + '">' + (done ? 'déjà sur le téléphone' : 'à télécharger') + '</span></div></div>'
      + '<button class="egco-btn' + (done ? ' ghost' : '') + '" onclick="EdusmartConcours.open(\'' + esc(idOf(it)) + '\')">' + (done ? 'Ouvrir' : 'Télécharger') + '</button>'
      + '</div>';
  }
  function ecoleHtml(meta){
    var items = itemsOf(meta.k);
    var head = '<div class="egco-ech"><b>' + esc(meta.n) + '</b><span>' + esc(meta.d) + '</span>'
      + (items.length ? '<i>' + items.length + (items.length > 1 ? ' sujets' : ' sujet') + '</i>' : '') + '</div>';
    if(!items.length){
      if(filt.annee) return '';
      return '<div class="egco-ec">' + head + '<div class="egco-soon"><b>Format seulement</b>Aucun sujet public retrouvé. Cette fiche décrit l\'école, les épreuves et les conditions d\'accès.</div></div>';
    }
    var out = '', lastYear = null;
    items.forEach(function(it){
      if(String(it.annee) !== String(lastYear)){ out += '<div class="egco-yr">' + esc(it.annee) + '</div>'; lastYear = it.annee; }
      out += rowHtml(it);
    });
    return '<div class="egco-ec">' + head + out + '</div>';
  }
  function listHtml(){
    if(!DATA) return '<div class="egco-lead">Les sujets ne sont pas disponibles dans cette version.</div>';
    var out = '';
    if(!filt.ecole){
      ECOLES.forEach(function(m){ out += ecoleHtml(m); });
      if(!filt.annee){
        var sans = SANS.map(function(m){ return '<div class="egco-soon"><b>' + esc(m.n) + ' · format seulement</b>' + esc(m.d) + '. Aucun sujet public retrouvé.</div>'; }).join('');
        out += '<div class="egco-ec"><div class="egco-ech"><b>Autres écoles</b><span>sans sujet public</span></div>' + sans + '</div>';
      }
    }else{
      out = ecoleHtml(ecoleMeta(filt.ecole));
    }
    return out || '<div class="empty">Aucun sujet pour ce filtre.</div>';
  }
  function blockHtml(){
    if(!DATA) return '<div class="egco-lead">Chargement…</div>';
    var years = {};
    (DATA.items || []).forEach(function(it){ years[it.annee] = 1; });
    var yl = Object.keys(years).sort(function(a, b){ return Number(b) - Number(a); });
    var total = (DATA.items || []).length;
    return '<div class="section-title"><h2><i data-i=file></i> Concours après le bac</h2></div>'
      + '<p class="egco-lead">' + total + ' sujets de concours post-bac, ' + yl[yl.length - 1] + ' à ' + yl[0] + ', pour les écoles qui recrutent après le bac. '
      + 'Un sujet s\'ouvre au premier clic, puis reste sur le téléphone : il se relit sans connexion.</p>'
      + '<div class="egco-filters">'
      + '<select id="egcoEcole" onchange="EdusmartConcours.setEcole(this.value)"><option value="">Toutes les écoles</option>'
      + ECOLES.map(function(m){ return '<option value="' + m.k + '"' + (filt.ecole === m.k ? ' selected' : '') + '>' + esc(m.n) + '</option>'; }).join('')
      + '</select>'
      + '<select id="egcoAnnee" onchange="EdusmartConcours.setAnnee(this.value)"><option value="">Toutes les années</option>'
      + yl.map(function(y){ return '<option value="' + y + '"' + (String(filt.annee) === String(y) ? ' selected' : '') + '>' + y + '</option>'; }).join('')
      + '</select></div>'
      + '<div id="egcoList">' + listHtml() + '</div>';
  }
  function paint(){
    var host = $('egcoBlock');
    if(!host){ injectStyle(); entry(); return; }
    host.innerHTML = blockHtml();
  }
  function entry(){
    var view = $('tawjihi'); if(!view) return;
    injectStyle();
    if($('egcoBlock')) return;
    var box = document.createElement('div');
    box.id = 'egcoBlock';
    box.innerHTML = '<div class="egco-lead">Chargement…</div>';
    view.insertBefore(box, view.firstChild);
    if(DATA){ paint(); return; }
    load(function(){ paint(); refreshCache(); });
  }
  function refreshCache(){
    (DATA && DATA.items || []).forEach(function(it){ isCached(it, function(){ var l = $('egcoList'); if(l) l.innerHTML = listHtml(); }); });
  }
  function setEcole(v){ filt.ecole = v; var l = $('egcoList'); if(l) l.innerHTML = listHtml(); }
  function setAnnee(v){ filt.annee = v; var l = $('egcoList'); if(l) l.innerHTML = listHtml(); }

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
      s.onerror = function(){ reject(new Error('pdf.js')); };
      document.head.appendChild(s);
    });
    return libPromise;
  }
  function find(id){
    var out = null;
    (DATA && DATA.items || []).forEach(function(it){ if(idOf(it) === id) out = it; });
    return out;
  }
  function closeViewer(){
    if(viewer){
      if(viewer.io){ try{ viewer.io.disconnect(); }catch(e){} }
      if(viewer.ov && viewer.ov.parentNode) viewer.ov.parentNode.removeChild(viewer.ov);
      viewer = null; document.body.style.overflow = '';
    }
  }
  function open(id){
    var it = find(id); if(!it) return;
    closeViewer();
    var title = ecoleMeta(it.ecole).n + ' ' + it.annee + ' · ' + epreuveLabel(it.epreuve);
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
      if(bytes && bytes.length){ start(bytes); return; }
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

  window.EdusmartConcours = {entry: entry, open: open, setEcole: setEcole, setAnnee: setAnnee, close: closeViewer};
})();

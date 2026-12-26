/* ===== Sujets d'examen national (physique-chimie, 2BAC PC) =====
   Les PDF ne sont pas dans l'APK : 36 sujets font 66 Mo. Ils sont servis depuis le dépôt
   (raw.githubusercontent.com) et gardés sur le téléphone au premier téléchargement
   (Capacitor Filesystem, dossier de données de l'app). Un sujet déjà lu s'ouvre hors connexion.
   Liste : www/examens/examens.json (voir SOURCE.md pour ajouter une session). */
(function(){
  var BASE = 'examens/';
  var REMOTE = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/examens/examens.json';
  var PDFJS = 'series/pdf.min.js';
  var WORKER = 'series/pdf.worker.min.js';
  var DATA = null, remoteDone = false, styled = false, libPromise = null;
  var filt = { year: '', session: '' };
  var cache = {};        // id -> true si le fichier est sur le téléphone
  var viewer = null;

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }
  function mb(n){ return (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  function fs(){ return (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Filesystem) || null; }
  function sessionLabel(s){ return s === 'rattrapage' ? 'Session de rattrapage' : 'Session normale'; }

  function injectStyle(){
    if(styled || document.getElementById('egexStyle')) return;
    styled = true;
    var css = ''
      + '.egex-lead{color:#64748b;margin:-4px 2px 10px;font-size:13px;line-height:1.5}'
      + '.egex-filters{display:flex;gap:8px;margin:0 0 12px}'
      + '.egex-filters select{flex:1;border:1.5px solid #e5e9f2;border-radius:12px;padding:10px 11px;font-size:14px;background:#fff}'
      + '.egex-row{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e5e9f2;border-radius:14px;padding:12px 13px;margin-bottom:8px}'
      + '.egex-row .ttl{flex:1;min-width:0;font-weight:700;font-size:14px;line-height:1.3}'
      + '.egex-row .sub{font-size:12px;color:#64748b;margin-top:3px;font-weight:500}'
      + '.egex-st{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}'
      + '.egex-on{background:#ecfdf5;color:#047857}.egex-off{background:#f4f6fb;color:#475569}'
      + '.egex-btn{border-radius:11px;padding:9px 12px;font-size:13px;font-weight:700;background:#2563eb;color:#fff;white-space:nowrap}'
      + '.egex-btn.ghost{background:#eaf0ff;color:#1e40af}'
      + '.egex-ov{position:fixed;inset:0;z-index:240;background:#0b1220;display:flex;flex-direction:column}'
      + '.egex-bar{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;color:#fff}'
      + '.egex-bar button{background:rgba(255,255,255,.14);color:#fff;border-radius:12px;padding:9px 13px;font-size:13.5px;font-weight:700}'
      + '.egex-ttl{flex:1;min-width:0;font-weight:800;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.egex-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 8px 90px}'
      + '.egex-pages{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:10px}'
      + '.egex-page{position:relative;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.45);min-height:320px}'
      + '.egex-page canvas{display:block;width:100%;height:auto}'
      + '.egex-page .ph{position:absolute;inset:0;display:grid;place-items:center;color:#94a3b8;font-size:12.5px}'
      + '.egex-foot{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(11,18,32,.94);color:#e2e8f0;font-size:13px;font-weight:700}'
      + '.egex-foot button{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.16);color:#fff;font-size:20px;font-weight:800;line-height:1}'
      + '.egex-foot .sep{flex:1}'
      + '.egex-msg{color:#cbd5e1;font-size:13.5px;padding:14px 2px;text-align:center}';
    var st = document.createElement('style');
    st.id = 'egexStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- données ---------- */
  function valid(j){ return j && Array.isArray(j.sujets) && j.sujets.length > 0; }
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
          if(DATA && j.sujets.length === DATA.sujets.length && j.meta && DATA.meta && j.meta.updated_at === DATA.meta.updated_at) return;
          DATA = j; paint();
        }).catch(function(){ if(t) clearTimeout(t); });
    }catch(e){}
  }
  function load(cb){
    if(DATA){ cb(); return; }
    fetch(BASE + 'examens.json', {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ DATA = valid(j) ? j : null; cb(); loadRemote(); })
      .catch(function(){ DATA = null; cb(); });
  }
  function url(s){
    var base = (DATA.meta && DATA.meta.base) || '';
    return base + s.file;
  }
  function cachePath(s){ return 'examens/' + s.file; }

  /* ---------- cache local ---------- */
  function isCached(s, cb){
    if(cache[s.id]) return cb(true);
    var F = fs();
    if(!F) return cb(false);
    F.stat({path: cachePath(s), directory: 'DATA'})
      .then(function(r){ cache[s.id] = true; cb(true); })
      .catch(function(){ cb(false); });
  }
  function saveToCache(s, arrayBuffer, cb){
    var F = fs();
    if(!F) return cb(false);
    try{
      var bytes = new Uint8Array(arrayBuffer), bin = '', chunk = 0x8000;
      for(var i = 0; i < bytes.length; i += chunk){
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
      }
      var b64 = btoa(bin);
      F.writeFile({path: cachePath(s), data: b64, directory: 'DATA', recursive: true})
        .then(function(){ cache[s.id] = true; cb(true); })
        .catch(function(e){ console.warn('cache', e); cb(false); });
    }catch(e){ cb(false); }
  }
  function readCache(s, cb){
    var F = fs();
    if(!F) return cb(null);
    F.readFile({path: cachePath(s), directory: 'DATA'})
      .then(function(r){
        var bin = atob(r.data), n = bin.length, bytes = new Uint8Array(n);
        for(var i = 0; i < n; i++) bytes[i] = bin.charCodeAt(i);
        cb(bytes);
      })
      .catch(function(){ cb(null); });
  }

  /* ---------- liste ---------- */
  function filtered(){
    return (DATA.sujets || []).filter(function(s){
      if(filt.year && String(s.year) !== String(filt.year)) return false;
      if(filt.session && s.session !== filt.session) return false;
      return true;
    }).sort(function(a, b){ return (b.year - a.year) || (a.session === 'normale' ? -1 : 1); });
  }
  function rowHtml(s){
    var done = !!cache[s.id];
    return '<div class="egex-row">'
      + '<div class="ttl">Physique-Chimie — ' + s.year + ' — ' + esc(sessionLabel(s.session))
      + '<div class="sub">' + s.pages + ' pages · ' + mb(s.bytes) + ' · <span class="egex-st ' + (done ? 'egex-on' : 'egex-off') + '">' + (done ? 'déjà sur le téléphone' : 'à télécharger') + '</span></div></div>'
      + '<button class="egex-btn' + (done ? ' ghost' : '') + '" onclick="EdusmartExamens.open(\'' + esc(s.id) + '\')">' + (done ? 'Ouvrir' : 'Télécharger') + '</button>'
      + '</div>';
  }
  function listHtml(){
    var items = filtered();
    if(!items.length) return '<div class="empty">Aucun sujet pour ce filtre.</div>';
    return items.map(rowHtml).join('');
  }
  function blockHtml(){
    if(!DATA) return '<div class="egex-lead">Les sujets ne sont pas disponibles dans cette version.</div>';
    var years = {};
    (DATA.sujets || []).forEach(function(s){ years[s.year] = 1; });
    var yl = Object.keys(years).map(Number).sort(function(a, b){ return b - a; });
    var total = (DATA.sujets || []).length;
    return '<div class="section-title"><h2><i data-i=file></i> Sujets d\'examen national</h2></div>'
      + '<p class="egex-lead">' + total + ' sujets de physique-chimie (2BAC PC), 2008 à 2025, sessions normale et rattrapage. '
      + 'Un sujet s\'ouvre au premier clic, puis reste sur le téléphone : il se relit sans connexion.</p>'
      + '<div class="egex-filters">'
      + '<select id="egexYear" onchange="EdusmartExamens.setYear(this.value)"><option value="">Toutes les années</option>'
      + yl.map(function(y){ return '<option value="' + y + '"' + (String(filt.year) === String(y) ? ' selected' : '') + '>' + y + '</option>'; }).join('')
      + '</select>'
      + '<select id="egexSess" onchange="EdusmartExamens.setSession(this.value)"><option value="">Les deux sessions</option>'
      + '<option value="normale"' + (filt.session === 'normale' ? ' selected' : '') + '>Session normale</option>'
      + '<option value="rattrapage"' + (filt.session === 'rattrapage' ? ' selected' : '') + '>Session de rattrapage</option>'
      + '</select></div>'
      + '<div id="egexList">' + listHtml() + '</div>';
  }
  function paint(){
    var host = $('egexBlock');
    if(!host){ injectStyle(); entry(); return; }
    host.innerHTML = blockHtml();
  }
  function entry(){
    var view = $('exams'); if(!view) return;
    injectStyle();
    if($('egexBlock')) return;
    var box = document.createElement('div');
    box.id = 'egexBlock';
    box.innerHTML = '<div class="egex-lead">Chargement…</div>';
    view.insertBefore(box, view.firstChild);
    if(DATA){ paint(); return; }
    load(function(){ paint(); refreshCache(); });
  }
  function refreshCache(){
    (DATA && DATA.sujets || []).forEach(function(s){ isCached(s, function(){ var l = $('egexList'); if(l) l.innerHTML = listHtml(); }); });
  }
  function setYear(v){ filt.year = v; var l = $('egexList'); if(l) l.innerHTML = listHtml(); }
  function setSession(v){ filt.session = v; var l = $('egexList'); if(l) l.innerHTML = listHtml(); }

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
    (DATA && DATA.sujets || []).forEach(function(s){ if(s.id === id) out = s; });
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
    var s = find(id); if(!s) return;
    closeViewer();
    var title = 'Physique-Chimie — ' + s.year + ' — ' + sessionLabel(s.session);
    var ov = document.createElement('div');
    ov.className = 'egex-ov';
    ov.innerHTML = '<div class="egex-bar"><button id="egexBack">‹ Retour</button><div class="egex-ttl">' + esc(title) + '</div></div>'
      + '<div class="egex-scroll" id="egexScroll"><div class="egex-pages" id="egexPages"><div class="egex-msg">Chargement du sujet…</div></div></div>'
      + '<div class="egex-foot"><button id="egexZout">−</button><span id="egexZoom">100 %</span><button id="egexZin">+</button><span class="sep"></span><span id="egexPg">page 1</span></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    viewer = {ov: ov, s: s, pdf: null, zoom: 1, io: null, rendered: {}};
    $('egexBack').onclick = closeViewer;
    $('egexZin').onclick = function(){ setZoom(viewer.zoom + 0.25); };
    $('egexZout').onclick = function(){ setZoom(Math.max(0.5, viewer.zoom - 0.25)); };
    var sc = $('egexScroll');
    sc.addEventListener('scroll', function(){ pgLabel(); }, {passive: true});

    var msg = $('egexPages');
    function fail(txt){
      if(!viewer) return;
      var p = $('egexPages');
      if(p) p.innerHTML = '<div class="egex-msg">' + esc(txt) + '</div>';
    }
    function start(bytes){
      loadLib().then(function(lib){
        return lib.getDocument({data: bytes}).promise;
      }).then(function(pdf){
        if(!viewer) return;
        viewer.pdf = pdf; buildPages(pdf);
      }).catch(function(){ fail('Le sujet n\'a pas pu s\'ouvrir. Vérifie la connexion, puis réessaie.'); });
    }
    // Déjà sur le téléphone : lecture directe, même sans réseau.
    readCache(s, function(bytes){
      if(bytes && bytes.length){ start(bytes); return; }
      if(msg) msg.innerHTML = '<div class="egex-msg">Téléchargement du sujet (' + mb(s.bytes) + ')…</div>';
      fetch(url(s)).then(function(r){
        if(!r.ok) throw new Error('http ' + r.status);
        return r.arrayBuffer();
      }).then(function(buf){
        saveToCache(s, buf, function(){ var l = $('egexList'); if(l) l.innerHTML = listHtml(); });
        start(new Uint8Array(buf));
      }).catch(function(){ fail('Le téléchargement a échoué. Vérifie la connexion, puis réessaie.'); });
    });
  }
  function setZoom(z){
    if(!viewer || !viewer.pdf) return;
    viewer.zoom = Math.min(3, Math.max(0.5, Math.round(z * 4) / 4));
    var lab = $('egexZoom'); if(lab) lab.textContent = Math.round(viewer.zoom * 100) + ' %';
    buildPages(viewer.pdf, true);
  }
  function buildPages(pdf, keepScroll){
    var host = $('egexPages'); if(!host) return;
    var prevTop = keepScroll ? (($('egexScroll') || {}).scrollTop || 0) : 0;
    if(viewer.io){ try{ viewer.io.disconnect(); }catch(e){} viewer.io = null; }
    host.innerHTML = ''; viewer.rendered = {};
    var frag = document.createDocumentFragment();
    for(var n = 1; n <= pdf.numPages; n++){
      var d = document.createElement('div');
      d.className = 'egex-page'; d.dataset.page = String(n);
      d.innerHTML = '<div class="ph">page ' + n + '</div>';
      frag.appendChild(d);
    }
    host.appendChild(frag);
    if(keepScroll){ var sc = $('egexScroll'); if(sc) sc.scrollTop = prevTop; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        var d = en.target, n = Number(d.dataset.page);
        if(viewer.rendered[n]) return;
        viewer.rendered[n] = true;
        drawPage(pdf, n, d);
      });
    }, {root: $('egexScroll'), rootMargin: '800px 0px'});
    viewer.io = io;
    Array.prototype.forEach.call(host.children, function(d){ io.observe(d); });
    pgLabel();
  }
  function drawPage(pdf, n, box){
    pdf.getPage(n).then(function(page){
      var sc = $('egexScroll');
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
    var sc = $('egexScroll'), lab = $('egexPg');
    if(!sc || !lab) return;
    var mid = sc.scrollTop + sc.clientHeight * 0.35;
    var kids = $('egexPages').children, cur = 1, total = kids.length;
    for(var i = 0; i < kids.length; i++){ if(kids[i].offsetTop <= mid) cur = i + 1; }
    lab.textContent = 'page ' + cur + ' / ' + total;
  }

  window.EdusmartExamens = {entry: entry, open: open, setYear: setYear, setSession: setSession, close: closeViewer};
})();

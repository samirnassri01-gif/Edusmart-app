/* ===== Séries d'exercices (PDF) =====
   Module autonome : la liste vit dans www/series/series.json, les PDF dans www/series/.
   Les PDF sont servis tels quels (fichiers d'origine, aucune recompression) et affichés
   avec pdf.js 3.11.174 (Apache-2.0) embarqué dans www/series/pdf/ : rendu vectoriel,
   net à l'écran quel que soit le zoom.
   Pour ajouter une série : déposer les deux PDF dans www/series/ puis ajouter un objet
   dans series.json. Aucun code à modifier (voir www/series/SOURCE.md). */
(function(){
  var BASE = 'series/';
  var PDFJS = BASE + 'pdf.min.js';
  var WORKER = BASE + 'pdf.worker.min.js';
  var REMOTE = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/series/series.json';

  var manifest = null;      // liste affichée (embarquée, enrichie par la liste distante si elle répond)
  var remoteDone = false;
  var libPromise = null;
  var styled = false;
  var viewer = null;        // état du lecteur ouvert

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }

  /* ---------- styles (injectés une seule fois) ---------- */
  function injectStyle(){
    if(styled || document.getElementById('egsrStyle')) return;
    styled = true;
    var css = ''
      + '.egsr-lead{color:#64748b;margin:-4px 2px 12px;font-size:13.5px}'
      + '.egsr-card{background:#fff;border:1px solid #e5e9f2;border-radius:16px;padding:16px;box-shadow:0 1px 2px rgba(15,23,42,.05),0 6px 20px rgba(15,23,42,.06)}'
      + '.egsr-card h3{font-size:16px;font-weight:700;margin:0 0 4px}'
      + '.egsr-badges{margin:6px 0 2px}'
      + '.egsr-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}'
      + '.egsr-btn{display:inline-flex;align-items:center;gap:7px;border-radius:12px;padding:10px 14px;font-size:13.5px;font-weight:700;border:0;background:#eaf0ff;color:#1e40af}'
      + '.egsr-btn.main{background:#2563eb;color:#fff}'
      + '.egsr-btn.ghost{background:#f4f6fb;color:#334155}'
      + '.egsr-btn:active{transform:scale(.98)}'
      + '.egsr-ov{position:fixed;inset:0;z-index:240;background:#0b1220;display:flex;flex-direction:column}'
      + '.egsr-bar{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:#0b1220;color:#fff}'
      + '.egsr-bar button{background:rgba(255,255,255,.14);color:#fff;border-radius:12px;padding:9px 13px;font-size:13.5px;font-weight:700}'
      + '.egsr-ttl{flex:1;min-width:0;font-weight:800;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.egsr-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 8px 90px}'
      + '.egsr-pages{max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:10px}'
      + '.egsr-page{position:relative;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,.45)}'
      + '.egsr-page canvas{display:block;width:100%;height:auto}'
      + '.egsr-page .ph{position:absolute;inset:0;display:grid;place-items:center;color:#94a3b8;font-size:12.5px}'
      + '.egsr-foot{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(11,18,32,.94);color:#e2e8f0;font-size:13px;font-weight:700}'
      + '.egsr-foot button{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.16);color:#fff;font-size:20px;font-weight:800;line-height:1}'
      + '.egsr-foot .sep{flex:1}'
      + '.egsr-msg{color:#64748b;font-size:13.5px;padding:14px 2px}'
      + '.egsr-entry{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e5e9f2;border-radius:16px;padding:14px;margin:0 0 14px;box-shadow:0 1px 2px rgba(15,23,42,.05),0 6px 20px rgba(15,23,42,.06);width:100%;text-align:left}'
      + '.egsr-entry .tile{flex:none;width:46px;height:46px;border-radius:14px;background:#ecfdf5;color:#059669;display:grid;place-items:center;font-size:22px}'
      + '.egsr-entry b{display:block;font-size:15.5px}'
      + '.egsr-entry span{display:block;color:#64748b;font-size:12.5px;margin-top:2px}'
      + '.egsr-entry .go{margin-left:auto;color:#2563eb;font-weight:800;font-size:13px;white-space:nowrap}';
    var st = document.createElement('style');
    st.id = 'egsrStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- liste des séries ---------- */
  function norm(json){
    var out = [];
    var arr = (json && json.series) || [];
    if(!Array.isArray(arr)) return out;
    arr.forEach(function(s){
      if(!s || !s.id) return;
      if(!(s.pdf || s.pdfUrl)) return;
      out.push(s);
    });
    return out;
  }
  function merge(bundled, remote){
    var byId = {}, order = [];
    (bundled || []).forEach(function(s){ byId[s.id] = s; order.push(s.id); });
    (remote || []).forEach(function(s){
      if(byId[s.id]) byId[s.id] = s; else { byId[s.id] = s; order.push(s.id); }
    });
    return order.map(function(id){ return byId[id]; });
  }
  function loadRemote(){
    if(remoteDone) return;
    remoteDone = true;
    try{
      var ctrl = window.AbortController ? new AbortController() : null;
      var t = ctrl ? setTimeout(function(){ ctrl.abort(); }, 4000) : null;
      fetch(REMOTE + '?t=' + Date.now(), ctrl ? {signal: ctrl.signal, cache: 'no-store'} : {cache: 'no-store'})
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(j){
          if(t) clearTimeout(t);
          var extra = norm(j);
          if(!extra.length) return;
          var merged = merge(manifest || [], extra);
          if(JSON.stringify(merged) === JSON.stringify(manifest || [])) return;
          manifest = merged;
          paint();
        })
        .catch(function(){ if(t) clearTimeout(t); });
    }catch(e){ /* hors ligne : on garde la liste embarquée */ }
  }
  function loadManifest(cb){
    if(manifest){ cb(); return; }
    fetch(BASE + 'series.json', {cache: 'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ manifest = norm(j); cb(); loadRemote(); })
      .catch(function(){ manifest = []; cb(); });
  }

  /* ---------- rendu de la section ---------- */
  /* ---------- corrigé : professeur seulement ---------- */
  function isTeacherUser(){
    try{ if(typeof profile !== 'undefined' && profile && profile.role === 'teacher') return true; }catch(e){}
    try{ if(typeof window.isTeacher === 'function' && window.isTeacher()) return true; }catch(e){}
    return false;
  }
  var corrigeIds = null;
  function loadCorrigeIds(){
    var a = window.auth;
    if(!a || !a.currentUser) return;
    a.currentUser.getIdToken().then(function(tok){
      return fetch('https://firestore.googleapis.com/v1/projects/edusmart-957f9/databases/(default)/documents/corrections?pageSize=100&mask.fieldPaths=bytes',
        {headers: {Authorization: 'Bearer ' + tok}}).then(function(r){ return r.ok ? r.json() : {}; });
    }).then(function(j){
      corrigeIds = (j.documents || []).map(function(d){ return d.name.split('/').pop(); });
      paint();
    }).catch(function(){ corrigeIds = []; });
  }
  function openCorrige(id, title){
    if(!isTeacherUser()) return false;
    var a = window.auth;
    if(!a || !a.currentUser) return false;
    a.currentUser.getIdToken().then(function(tok){
      var url = 'https://firestore.googleapis.com/v1/projects/edusmart-957f9/databases/(default)/documents/corrections/' + id;
      return fetch(url, {headers: {Authorization: 'Bearer ' + tok}}).then(function(r){
        return r.ok ? r.json() : null;
      }).then(function(j){
        if(!j || !j.fields) return false;
        var f = j.fields, parts = [], i = 0;
        while(f['c' + i] && f['c' + i].stringValue){ parts.push(f['c' + i].stringValue); i++; }
        var b64 = parts.join(''); if(!b64) return false;
        var bin = atob(b64), n = bin.length, arr = new Uint8Array(n), k;
        for(k = 0; k < n; k++) arr[k] = bin.charCodeAt(k);
        var u = URL.createObjectURL(new Blob([arr], {type: 'application/pdf'}));
        var sid = '__corr_' + id;
        manifest = manifest || [];
        manifest.push({id: sid, title: (title || 'Série') + ' · corrigé', pdf: u});
        open(sid, 'doc');
        return true;
      });
    }).catch(function(){});
    return true;
  }

  function seriesCard(s){
    var pages = s.pages ? '<span class="badge">' + s.pages + ' pages</span>' : '';
    var fixPages = s.fixPages ? '<span class="badge">' + s.fixPages + ' page</span>' : '';
    return '<div class="egsr-card">'
      + '<h3>' + esc(s.title || 'Série') + '</h3>'
      + '<div class="egsr-badges">'
      + (s.level ? '<span class="badge">' + esc(s.level) + '</span>' : '')
      + (s.subject ? '<span class="badge">' + esc(s.subject) + '</span>' : '')
      + (s.chapter ? '<span class="badge">' + esc(s.chapter) + '</span>' : '')
      + pages + '</div>'
      + '<p class="sub" style="color:#64748b;font-size:13px;margin:4px 0 0">' + esc(s.subtitle || '') + '</p>'
      + '<div class="egsr-btns">'
      + '<button class="egsr-btn main" onclick="EdusmartSeries.open(\'' + esc(s.id) + '\',\'pdf\')"><i data-i=file></i> Ouvrir la série (PDF)</button>'
      + '</div></div>';
  }
  function paint(){
    var box = $('series'); if(!box) return;
    if(isTeacherUser() && corrigeIds === null){ loadCorrigeIds(); }
    var list = manifest || [];
    box.innerHTML = '<div class="hero"><h1><i data-i=edit></i> Séries d\'exercices</h1>'
      + '<p>Fiches à imprimer, en PDF, seize exercices par série.</p></div>'
      + '<p class="egsr-lead">Ouvre une série, elle s\'affiche en entier. Le PDF reste tel quel, prêt à imprimer.</p>'
      + (list.length
          ? '<div class="grid">' + list.map(seriesCard).join('') + '</div>'
          : '<div class="empty">Aucune série pour le moment.</div>');
  }
  function render(){
    injectStyle();
    if(manifest){ paint(); return; }
    var box = $('series');
    if(box) box.innerHTML = '<div class="hero"><h1><i data-i=edit></i> Séries d\'exercices</h1><p>Chargement…</p></div>';
    loadManifest(function(){ injectStyle(); paint(); });
  }

  /* ---------- carte d'entrée dans l'onglet Exercices ---------- */
  function entry(){
    var view = $('exercises'); if(!view) return;
    if(document.getElementById('egsrEntry')) return;
    loadManifest(function(){
      var list = manifest || [];
      if(!list.length) return;
      var names = list.map(function(s){ return s.title || ''; }).filter(Boolean).join(', ');
      var el = document.createElement('div');
      el.id = 'egsrEntry';
      el.innerHTML = '<button class="egsr-entry" onclick="EdusmartSeries.go()">'
        + '<span class="tile"><i data-i=file></i></span>'
        + '<span><b>Séries d\'exercices (PDF)</b><span>' + esc(names) + '</span></span>'
        + '<span class="go">Ouvrir ›</span></button>';
      view.insertBefore(el, view.firstChild);
      injectStyle();
    });
  }
  function go(){
    if(typeof window.go === 'function') window.go('series');
    else render();
  }

  /* ---------- lecteur PDF ---------- */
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
  // Deux emplacements pour le meme fichier : la copie embarquee dans l'app (hors ligne)
  // et la copie sur main (une serie ajoutee apres l'installation de l'APK).
  function fileUrl(s, which){
    var f = which === 'fix' ? s.fix : s.pdf;
    if(!f) return null;
    return /^https?:/i.test(f) ? f : BASE + f;
  }
  function altUrl(s, which){
    var f = which === 'fix' ? s.fixUrl : s.pdfUrl;
    return f && /^https?:/i.test(f) ? f : null;
  }
  function closeViewer(){
    if(viewer){
      if(viewer.io) { try{ viewer.io.disconnect(); }catch(e){} }
      if(viewer.ov && viewer.ov.parentNode) viewer.ov.parentNode.removeChild(viewer.ov);
      viewer = null;
      document.body.style.overflow = '';
    }
  }
  function open(id, which){
    var list = manifest || [];
    var s = null;
    for(var i = 0; i < list.length; i++) if(list[i].id === id) s = list[i];
    if(!s) return;
    var url = fileUrl(s, which);
    if(!url) return;
    var title = (s.title || 'Série') + (which === 'fix' ? ' · ordre de correction' : '');
    closeViewer();
    var ov = document.createElement('div');
    ov.className = 'egsr-ov';
    ov.innerHTML = '<div class="egsr-bar"><button id="egsrBack">‹ Retour</button><div class="egsr-ttl">' + esc(title) + '</div></div>'
      + '<div class="egsr-scroll" id="egsrScroll"><div class="egsr-pages" id="egsrPages"><div class="egsr-msg" style="color:#cbd5e1">Chargement du PDF…</div></div></div>'
      + '<div class="egsr-foot"><button id="egsrZout" aria-label="Réduire">−</button><span id="egsrZoom">100 %</span><button id="egsrZin" aria-label="Agrandir">+</button><span class="sep"></span><span id="egsrPg">page 1</span></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    viewer = {ov: ov, url: url, pdf: null, zoom: 1, pages: [], io: null, rendered: {}};
    $('egsrBack').onclick = closeViewer;
    $('egsrZin').onclick = function(){ setZoom(viewer.zoom + 0.25); };
    $('egsrZout').onclick = function(){ setZoom(Math.max(0.5, viewer.zoom - 0.25)); };
    var sc = $('egsrScroll');
    sc.addEventListener('scroll', function(){ pgLabel(); }, {passive: true});
    loadLib().then(function(lib){
      var alt = altUrl(s, which);
      return lib.getDocument({url: url, disableAutoFetch: true}).promise
        .catch(function(e){
          // Fichier absent de cette version de l'app : on prend la copie publiee sur main.
          if(alt && alt !== url) return lib.getDocument({url: alt, disableAutoFetch: true}).promise;
          throw e;
        });
    }).then(function(pdf){
      if(!viewer) return;
      viewer.pdf = pdf;
      buildPages(pdf);
    }).catch(function(){
      if(!viewer) return;
      var p = $('egsrPages');
      var alt = which === 'fix' ? (s.fixDriveUrl || s.driveUrl) : s.driveUrl;
      if(p) p.innerHTML = '<div class="egsr-msg" style="color:#e2e8f0">Le PDF n\'a pas pu se charger. Vérifie la connexion, puis réessaie.'
        + (alt ? '<br><br><a class="egsr-btn" style="display:inline-block" href="' + esc(alt) + '" target="_blank" rel="noopener">Ouvrir dans Drive</a>' : '') + '</div>';
    });
  }
  function setZoom(z){
    if(!viewer || !viewer.pdf) return;
    viewer.zoom = Math.min(3, Math.max(0.5, Math.round(z * 4) / 4));
    var lab = $('egsrZoom'); if(lab) lab.textContent = Math.round(viewer.zoom * 100) + ' %';
    buildPages(viewer.pdf, true);
  }
  function buildPages(pdf, keepScroll){
    var host = $('egsrPages'); if(!host) return;
    var prevTop = keepScroll ? ($('egsrScroll') || {}).scrollTop || 0 : 0;
    if(viewer.io) { try{ viewer.io.disconnect(); }catch(e){} viewer.io = null; }
    host.innerHTML = '';
    viewer.rendered = {};
    var frag = document.createDocumentFragment();
    for(var n = 1; n <= pdf.numPages; n++){
      var d = document.createElement('div');
      d.className = 'egsr-page';
      d.dataset.page = String(n);
      d.style.minHeight = '320px';
      d.innerHTML = '<div class="ph">page ' + n + '</div>';
      frag.appendChild(d);
    }
    host.appendChild(frag);
    if(keepScroll){ var sc = $('egsrScroll'); if(sc) sc.scrollTop = prevTop; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        var d = en.target, n = Number(d.dataset.page);
        if(viewer.rendered[n]) return;
        viewer.rendered[n] = true;
        drawPage(pdf, n, d);
      });
    }, {root: $('egsrScroll'), rootMargin: '800px 0px'});
    viewer.io = io;
    Array.prototype.forEach.call(host.children, function(d){ io.observe(d); });
    pgLabel();
  }
  function drawPage(pdf, n, box){
    pdf.getPage(n).then(function(page){
      var sc = $('egsrScroll');
      var avail = Math.max(240, ((sc ? sc.clientWidth : 360) - 16));
      var base = page.getViewport({scale: 1});
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var scale = (avail / base.width) * dpr * (viewer ? viewer.zoom : 1);
      var vp = page.getViewport({scale: scale});
      var cv = document.createElement('canvas');
      cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
      cv.style.width = '100%'; cv.style.height = 'auto';
      var ph = box.querySelector('.ph'); if(ph) ph.parentNode.removeChild(ph);
      box.appendChild(cv);
      box.style.minHeight = '0';
      page.render({canvasContext: cv.getContext('2d'), viewport: vp}).promise.catch(function(){});
    }).catch(function(){});
  }
  function pgLabel(){
    if(!viewer) return;
    var sc = $('egsrScroll'), lab = $('egsrPg');
    if(!sc || !lab) return;
    var mid = sc.scrollTop + sc.clientHeight * 0.35;
    var kids = $('egsrPages').children, cur = 1, total = kids.length;
    for(var i = 0; i < kids.length; i++){
      var k = kids[i];
      if(k.offsetTop <= mid) cur = i + 1;
    }
    lab.textContent = 'page ' + cur + ' / ' + total;
  }

  /* Ouvre un fichier PDF lie (document sans texte) dans le meme lecteur. */
  function openUrl(url, title){
    if(!url) return false;
    var id = '__egurl_' + ((openUrl._n = (openUrl._n || 0) + 1));
    manifest = manifest || [];
    manifest.push({id: id, title: title || 'Document', pdf: url});
    open(id, 'doc');
    return true;
  }
  window.EdusmartSeries = {render: render, entry: entry, open: open, openUrl: openUrl, openCorrige: openCorrige, go: go, close: closeViewer};
})();
/* ===== Correctif : document avec un fichier lie =====
   Quand un document porte un lien vers un fichier PDF, le bouton PDF de sa fiche
   ouvre ce fichier dans le lecteur pdf.js au lieu de refabriquer un document. */
(function(){
  var COLL = {pack: 'packContents', contents: 'contents', content: 'contents'};
  function docLink(src, id, tok){
    var coll = COLL[src] || 'packContents';
    try{
      if(typeof db !== 'undefined' && db && db.collection){
        return db.collection(coll).doc(id).get().then(function(snap){
          var d = (snap && snap.data()) || {};
          return {link: d.link || '', title: d.title || 'Document'};
        });
      }
    }catch(e){}
    var url = 'https://firestore.googleapis.com/v1/projects/edusmart-957f9/databases/(default)/documents/' + coll + '/' + id;
    return fetch(url, {headers: {Authorization: 'Bearer ' + tok}}).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      var f = (j && j.fields) || {};
      return {link: (f.link && f.link.stringValue) || '', title: (f.title && f.title.stringValue) || 'Document'};
    });
  }
  function fallback(src, id){ try{ if(typeof window.exportDoc === 'function') window.exportDoc('pdf', src, id); }catch(e){} }
  function handle(ev){
    var t = ev.target; var b = t && t.closest ? t.closest('button') : null;
    if(!b) return;
    var oc = b.getAttribute('onclick') || '';
    var m = oc.match(/exportDoc\(\s*['"]pdf['"]\s*,\s*['"](\w+)['"]\s*,\s*['"]([^'"]+)['"]\s*\)/);
    if(!m) return;
    var A = null;
    try{ if(typeof auth !== 'undefined' && auth) A = auth; }catch(e){}
    if(!A) { try{ if(window.auth) A = window.auth; }catch(e){} }
    if(!A || !A.currentUser) return;
    if(!window.EdusmartSeries || typeof window.EdusmartSeries.openUrl !== 'function') return;
    ev.preventDefault(); ev.stopPropagation(); if(ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    var src = m[1], id = m[2];
    A.currentUser.getIdToken().then(function(tok){ return docLink(src, id, tok); }).then(function(d){
      if(d && d.link && /^https?:/i.test(d.link)){ if(window.EdusmartSeries.openUrl(d.link, d.title)) return; }
      fallback(src, id);
    }).catch(function(){ fallback(src, id); });
  }
  document.addEventListener('click', handle, true);
})();

/* ===== Correctif : document avec un fichier lie =====
   Quand un document porte un champ link vers un fichier PDF, la carte ouvre directement
   ce fichier dans le lecteur pdf.js, au lieu d afficher une fiche dont le bouton PDF
   refabrique un document vide. Vaut pour tous les documents de ce type. */
(function(){
  var links = {};
  function docLink(id, tok){
    var url = 'https://firestore.googleapis.com/v1/projects/edusmart-957f9/databases/(default)/documents/packContents/' + id;
    return fetch(url, {headers: {Authorization: 'Bearer ' + tok}}).then(function(r){
      return r.ok ? r.json() : null;
    }).then(function(j){
      var f = (j && j.fields) || {};
      return {
        link: (f.link && f.link.stringValue) || '',
        title: (f.title && f.title.stringValue) || 'Document'
      };
    });
  }
  function getAuth(){
    try{ if(typeof auth !== 'undefined' && auth) return auth; }catch(e){}
    try{ if(window.auth) return window.auth; }catch(e){}
    return null;
  }
  function install(){
    if(window.__egDocLink) return true;
    if(typeof window.openPackBody !== 'function') return false;
    if(!getAuth()) return false;
    window.__egDocLink = true;
    var orig = window.openPackBody;
    window.openPackBody = function(id){
      var S = window.EdusmartSeries;
      var A = getAuth();
      if(!A || !A.currentUser || !S || typeof S.openUrl !== 'function'){
        return orig.apply(window, arguments);
      }
      if(links[id] === false){ return orig.apply(window, arguments); }
      if(links[id]){ if(S.openUrl(links[id].link, links[id].title)) return; return orig.apply(window, arguments); }
      A.currentUser.getIdToken().then(function(tok){
        return docLink(id, tok);
      }).then(function(d){
        if(d && d.link && /^https?:/i.test(d.link)){
          links[id] = d;
          if(S.openUrl(d.link, d.title)) return;
        } else {
          links[id] = false;
        }
        orig.call(window, id);
      }).catch(function(){ orig.call(window, id); });
    };
  }
  if(!install()){
    var n = 0, t = setInterval(function(){ if(install() || ++n > 60) clearInterval(t); }, 250);
  }
})();

/* ===== Laboratoire : étiquette de niveau =====
   Les expériences viennent de l ancienne app et portaient l étiquette 3AC, alors que
   l élève peut être en 2BAC. On retire le niveau et on écrit « expérience guidée ».
   Aucune expérience n est retirée. */
(function(){
  function fixLabo(){
    var host = document.getElementById('laboHost');
    if(!host) return;
    var els = host.querySelectorAll('div,span,p');
    for(var i = 0; i < els.length; i++){
      var el = els[i];
      if(el.children.length) continue;
      var t = el.textContent || '';
      if(t.indexOf('3AC ·') === 0){
        el.textContent = 'expérience guidée ·' + t.slice(4);
      }
    }
  }
  function install(){
    if(window.__egLabo) return true;
    if(typeof window.go !== 'function') return false;
    window.__egLabo = true;
    var orig = window.go;
    window.go = function(){
      var r = orig.apply(window, arguments);
      setTimeout(fixLabo, 400);
      setTimeout(fixLabo, 1200);
      return r;
    };
    try{
      new MutationObserver(fixLabo).observe(document.body, {childList: true, subtree: true});
    }catch(e){}
    return true;
  }
  if(!install()){
    var n = 0, t = setInterval(function(){ if(install() || ++n > 60) clearInterval(t); }, 250);
  }
})();

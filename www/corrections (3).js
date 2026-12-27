/* ===== Corrections : pages d'ordre de correction, professeur seulement =====
   Les pages ne sont ni dans le dépôt, ni dans l'APK, ni dans Storage.
   Elles vivent dans Firestore, dans la collection "corrections" : un document par page,
   avec le PDF découpé en morceaux de texte encodé (champs c0, c1, c2...).
   La règle Firestore n'autorise la lecture qu'à une fiche users avec role == "teacher"
   et approved == true. Un élève reçoit un refus de la base : il n'y a aucun lien,
   aucune adresse, aucun fichier à deviner.

   Ce qu'il ne faut pas faire, et pourquoi :
   - pas de getDownloadURL() ni de Storage : le bucket exigerait le plan payant.
   - pas d'adresse directe : un champ de document ne se télécharge pas par URL.
   - pas de code d'accès dans l'app : il serait écrit dans le JavaScript.
   - aucun PDF de correction dans www/ : c'est ce qui a été retiré du dépôt.

   Modèle d'un document de la collection "corrections" :
     { titre: "Série RC", matiere: "Physique", chapitre: "Dipôle RC",
       ordre: 1, pages: 16, chunks: 3, c0: "...", c1: "...", c2: "..." }
   Ajouter une page : écrire un document de ce format. Aucun code à modifier. */
(function(){
  var COLL = 'corrections';
  var PDFJS = 'series/pdf.min.js';
  var WORKER = 'series/pdf.worker.min.js';

  var libPromise = null;
  var styled = false;
  var viewer = null;      // état du lecteur ouvert
  var listCache = null;   // documents déjà lus

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }

  // Le profil de l'appli est une variable de script, pas une propriete de window :
  // on la lit directement, protegee par try/catch.
  function isTeacher(){
    try{
      if(typeof profile === 'undefined' || !profile) return false;
      return profile.role === 'teacher';
    }catch(e){ return false; }
  }
  // Meme remarque : db est une constante de script, pas une propriete de window.
  function dbReady(){
    try{ return typeof db !== 'undefined' && !!db; }catch(e){ return false; }
  }

  /* ---------- styles (une seule fois) ---------- */
  function injectStyle(){
    if(styled || document.getElementById('egcoStyle')) return;
    styled = true;
    var css = ''
      + '.egco-box{background:#fff;border:1px solid #e5e9f2;border-radius:16px;padding:14px;margin:0 0 14px;box-shadow:0 1px 2px rgba(15,23,42,.05)}'
      + '.egco-box h3{font-size:15.5px;font-weight:800;margin:0 0 2px}'
      + '.egco-box p{margin:0 0 10px;color:#64748b;font-size:12.5px}'
      + '.egco-list{display:flex;flex-wrap:wrap;gap:8px}'
      + '.egco-btn{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:12px;padding:10px 14px;font-size:13.5px;font-weight:700;background:#eef2f9;color:#1e293b}'
      + '.egco-btn.main{background:#0f766e;color:#fff}'
      + '.egco-btn:active{transform:scale(.98)}'
      + '.egco-ov{position:fixed;inset:0;z-index:250;background:#0b1220;display:flex;flex-direction:column}'
      + '.egco-bar{display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:#0b1220;color:#fff}'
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
      + '.egco-msg{color:#e2e8f0;font-size:13.5px;padding:16px 4px;text-align:center}'
      + '.egco-msg.dark{color:#64748b}';
    var st = document.createElement('style');
    st.id = 'egcoStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- liste (professeur seulement) ---------- */
  // L'ecran Series se remplit en asynchrone : on attend que les cartes soient la,
  // sinon le bloc serait efface par le rendu suivant.
  function mount(tries){
    if(!isTeacher() || !dbReady()) return;
    var host = $('series');
    if(!host) return;
    if(document.getElementById('egcoBox')) return;
    if(!host.querySelector('.egsr-card')){
      var n = tries || 0;
      if(n < 12) setTimeout(function(){ mount(n + 1); }, 250);
      return;
    }
    injectStyle();
    var box = document.createElement('div');
    box.id = 'egcoBox';
    box.className = 'egco-box';
    box.innerHTML = '<h3><i data-i=check></i> Ordres de correction</h3>'
      + '<p>Réservés au professeur. Ils ne sont ni dans l\'application ni dans le dépôt.</p>'
      + '<div class="egco-list" id="egcoList"><span style="color:#64748b;font-size:13px">Chargement…</span></div>';
    host.insertBefore(box, host.firstChild);
    db.collection(COLL).orderBy('ordre').get().then(function(snap){
      var items = [];
      snap.forEach(function(d){ var o = d.data() || {}; o.id = d.id; items.push(o); });
      listCache = items;
      paint();
    }).catch(function(e){
      var box2 = $('egcoList');
      if(!box2) return;
      box2.innerHTML = (e && e.code === 'permission-denied')
        ? '<span style="color:#b91c1c;font-size:13px">La base a refusé la lecture : ce compte n\'est pas reconnu comme professeur.</span>'
        : '<span style="color:#b91c1c;font-size:13px">Les corrections n\'ont pas pu être lues.</span>';
    });
  }

  function paint(){
    var box = $('egcoList'); if(!box) return;
    var items = listCache || [];
    if(!items.length){
      box.innerHTML = '<span style="color:#64748b;font-size:13px">Aucune correction déposée pour le moment.</span>';
      return;
    }
    box.innerHTML = items.map(function(o){
      return '<button class="egco-btn main" data-egco="' + esc(o.id) + '">'
        + '<i data-i=file></i> ' + esc(o.titre || 'Ordre de correction')
        + (o.pages ? ' <span style="opacity:.75;font-weight:600">· ' + esc(o.pages) + ' pages</span>' : '')
        + '</button>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-egco]'), function(b){
      b.addEventListener('click', function(){ open(b.getAttribute('data-egco')); });
    });
  }

  /* ---------- lecture des octets ---------- */
  function b64ToBytes(b64){
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for(var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesOf(doc){
    var n = Number(doc.chunks || 0);
    var parts = [];
    for(var i = 0; i < n; i++){
      var p = doc['c' + i];
      if(typeof p !== 'string') return null;
      parts.push(p);
    }
    if(!parts.length && typeof doc.data === 'string') parts.push(doc.data);
    if(!parts.length) return null;
    return b64ToBytes(parts.join(''));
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
      s.onerror = function(){ reject(new Error('pdf.js')); };
      document.head.appendChild(s);
    });
    return libPromise;
  }
  function closeViewer(){
    if(viewer){
      if(viewer.io){ try{ viewer.io.disconnect(); }catch(e){} }
      if(viewer.ov && viewer.ov.parentNode) viewer.ov.parentNode.removeChild(viewer.ov);
      viewer = null;
      document.body.style.overflow = '';
    }
  }
  function open(id){
    if(!isTeacher() || !dbReady()) return;
    injectStyle();
    closeViewer();
    var ov = document.createElement('div');
    ov.className = 'egco-ov';
    ov.innerHTML = '<div class="egco-bar"><button id="egcoBack">‹ Retour</button><div class="egco-ttl" id="egcoTtl">Ordre de correction</div></div>'
      + '<div class="egco-scroll" id="egcoScroll"><div class="egco-pages" id="egcoPages"><div class="egco-msg">Lecture…</div></div></div>'
      + '<div class="egco-foot"><button id="egcoZout" aria-label="Réduire">−</button><span id="egcoZoom">100 %</span><button id="egcoZin" aria-label="Agrandir">+</button><span class="sep"></span><span id="egcoPg">page 1</span></div>';
    document.body.appendChild(ov);
    document.body.style.overflow = 'hidden';
    viewer = {ov: ov, pdf: null, zoom: 1, io: null, rendered: {}};
    $('egcoBack').onclick = closeViewer;
    $('egcoZin').onclick = function(){ setZoom(viewer.zoom + 0.25); };
    $('egcoZout').onclick = function(){ setZoom(Math.max(0.5, viewer.zoom - 0.25)); };
    $('egcoScroll').addEventListener('scroll', function(){ pgLabel(); }, {passive: true});

    db.collection(COLL).doc(id).get().then(function(snap){
      if(!viewer) return;
      if(!snap.exists) throw new Error('absent');
      var doc = snap.data() || {};
      if($('egcoTtl')) $('egcoTtl').textContent = doc.titre || 'Ordre de correction';
      var bytes = bytesOf(doc);
      if(!bytes) throw new Error('vide');
      return loadLib().then(function(lib){
        return lib.getDocument({data: bytes}).promise;
      }).then(function(pdf){
        if(!viewer) return;
        viewer.pdf = pdf;
        buildPages(pdf);
      });
    }).catch(function(e){
      var p = $('egcoPages');
      if(!p) return;
      p.innerHTML = (e && e.code === 'permission-denied')
        ? '<div class="egco-msg">La base a refusé la lecture. Cette page est réservée au professeur.</div>'
        : '<div class="egco-msg">La page n\'a pas pu se charger.</div>';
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
    var prevTop = keepScroll ? ($('egcoScroll') || {}).scrollTop || 0 : 0;
    if(viewer.io){ try{ viewer.io.disconnect(); }catch(e){} viewer.io = null; }
    host.innerHTML = '';
    viewer.rendered = {};
    var frag = document.createDocumentFragment();
    for(var n = 1; n <= pdf.numPages; n++){
      var d = document.createElement('div');
      d.className = 'egco-page';
      d.dataset.page = String(n);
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
      box.appendChild(cv);
      box.style.minHeight = '0';
      page.render({canvasContext: cv.getContext('2d'), viewport: vp}).promise.catch(function(){});
    }).catch(function(){});
  }
  function pgLabel(){
    if(!viewer) return;
    var sc = $('egcoScroll'), lab = $('egcoPg');
    if(!sc || !lab) return;
    var mid = sc.scrollTop + sc.clientHeight * 0.35;
    var kids = $('egcoPages').children, cur = 1;
    for(var i = 0; i < kids.length; i++){
      if(kids[i].offsetTop <= mid) cur = i + 1;
    }
    lab.textContent = 'page ' + cur + ' / ' + kids.length;
  }

  window.EdusmartCorrections = {mount: function(){ mount(0); }, open: open, close: closeViewer};
})();

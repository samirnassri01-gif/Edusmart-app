/* ===== Concours après le bac : les écoles et les sujets depuis 2020 =====
   Données : www/concours.json (seule source, rien n'est recopié dans le code).
   Règles suivies : les dates affichées sont celles de la campagne 2026-2027, la dernière
   publiée, et l'écran le dit en haut ; les sujets viennent de sites d'annales privés et ne
   sont jamais présentés comme officiels ; aucun corrigé, aucun barème détaillé, aucune
   valeur de résultat. Mise à jour : modifier le JSON, sans reconstruire l'APK
   (voir www/concours.SOURCE.md). */
(function(){
  var BASE = '';
  var REMOTE = 'https://raw.githubusercontent.com/samirnassri01-gif/Edusmart-app/main/www/concours.json';
  var DATA = null, remoteDone = false, styled = false, tab = 'ecoles';

  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function $(id){ return document.getElementById(id); }

  /* ---------- styles ---------- */
  function injectStyle(){
    if(styled || document.getElementById('egcoStyle')) return;
    styled = true;
    var css = ''
      + '.conc-lead{color:#64748b;margin:-4px 2px 10px;font-size:13px;line-height:1.5}'
      + '.conc-warn{background:#fffbeb;border:1px solid #fde68a;border-radius:14px;padding:11px 13px;margin:0 0 14px;font-size:12.5px;line-height:1.5;color:#92400e}'
      + '.conc-warn b{display:block;font-size:13px;margin-bottom:3px}'
      + '.conc-tabs{display:flex;gap:4px;background:#f1f3f6;border-radius:999px;padding:4px;margin:0 0 14px}'
      + '.conc-tabs button{flex:1;border:0;background:transparent;border-radius:999px;padding:10px 8px;font-size:13.5px;font-weight:700;color:#64748b}'
      + '.conc-tabs button.on{background:#fff;color:#0b3b82;box-shadow:0 1px 3px rgba(15,23,42,.12)}'
      + '.conc-index{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 14px}'
      + '.conc-index a{padding:7px 11px;border:1px solid #e5e9f2;border-radius:999px;background:#fff;color:#0b3b82;font-size:12.5px;font-weight:700;text-decoration:none}'
      + '.conc-card{background:#fff;border:1px solid #e5e9f2;border-radius:16px;padding:15px;margin:0 0 12px;box-shadow:0 1px 2px rgba(15,23,42,.05)}'
      + '.conc-head{display:flex;gap:11px;align-items:flex-start;margin:0 0 8px}'
      + '.conc-badge{flex:0 0 auto;width:36px;height:36px;border-radius:11px;background:#eef4ff;color:#0b3b82;font-size:12.5px;font-weight:800;display:grid;place-items:center}'
      + '.conc-kicker{margin:0;font-size:10.5px;font-weight:800;letter-spacing:.06em;color:#0b3b82;text-transform:uppercase}'
      + '.conc-title{margin:2px 0 0;font-size:15.5px;line-height:1.3;font-weight:800}'
      + '.conc-facts{margin:0 0 10px}'
      + '.conc-facts div{display:flex;gap:10px;padding:6px 0;border-bottom:1px solid #f1f4f9;font-size:13px;line-height:1.4}'
      + '.conc-facts div:last-child{border-bottom:0}'
      + '.conc-facts dt{flex:0 0 40%;color:#64748b;font-weight:600;margin:0}'
      + '.conc-facts dd{flex:1;margin:0;font-weight:700}'
      + '.conc-p{margin:0 0 10px;font-size:13px;line-height:1.55;color:#334155}'
      + '.conc-rev{background:#eef4ff;border-radius:13px;padding:11px 12px;margin:0 0 10px}'
      + '.conc-rev b{display:block;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#0b3b82;margin-bottom:3px}'
      + '.conc-rev p{margin:0;font-size:13px;line-height:1.5;color:#172033}'
      + '.conc-note{background:#fffbeb;border:1px solid #fde68a;border-radius:13px;padding:10px 12px;margin:0 0 10px}'
      + '.conc-note b{display:block;font-size:12.5px;color:#92400e;margin-bottom:3px}'
      + '.conc-note p{margin:0;font-size:12.5px;line-height:1.5;color:#92400e}'
      + '.conc-src{margin:0;font-size:11.5px;color:#64748b}'
      + '.conc-src a{color:#1667d9;text-decoration:none}'
      + '.conc-legend{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}'
      + '.conc-chip{display:inline-block;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:800}'
      + '.conc-chip.conc-ok{background:#ecfdf5;color:#047857}.conc-chip.conc-part{background:#fff7ed;color:#c2410c}'
      + '.conc-chip.conc-app{background:#f5f3ff;color:#6d28d9}.conc-chip.conc-none{background:#f4f6fb;color:#475569}'
      + '.conc-chip.conc-noexam{background:#eff6ff;color:#1d4ed8}'
      + '.conc-note-line{font-size:11.5px;color:#64748b;line-height:1.5;margin:0 0 12px}'
      + '.conc-year{display:flex;gap:11px;align-items:flex-start;padding:9px 0;border-bottom:1px solid #f1f4f9}'
      + '.conc-year:last-child{border-bottom:0}'
      + '.conc-ybadge{flex:0 0 auto;width:52px;text-align:center;border-radius:11px;padding:7px 0;font-size:13px;font-weight:800}'
      + '.conc-ybadge.conc-ok{background:#ecfdf5;color:#047857}.conc-ybadge.conc-part{background:#fff7ed;color:#c2410c}'
      + '.conc-ybadge.conc-app{background:#f5f3ff;color:#6d28d9}.conc-ybadge.conc-none{background:#f4f6fb;color:#475569}'
      + '.conc-ybadge.conc-noexam{background:#eff6ff;color:#1d4ed8}'
      + '.conc-ybody{flex:1;min-width:0}'
      + '.conc-ystat{margin:0;font-size:12.5px;font-weight:800}'
      + '.conc-ystat.conc-ok{color:#047857}.conc-ystat.conc-part{color:#c2410c}.conc-ystat.conc-app{color:#6d28d9}'
      + '.conc-ystat.conc-none{color:#475569}.conc-ystat.conc-noexam{color:#1d4ed8}'
      + '.conc-ydet{margin:2px 0 0;font-size:12.5px;line-height:1.45;color:#475569}'
      + '.conc-ydet a{color:#1667d9}'
      + '.conc-resume{font-size:12.5px;color:#475569;line-height:1.5;margin:0 0 6px}'
      + '.conc-err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600}';
    var st = document.createElement('style');
    st.id = 'egcoStyle';
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* ---------- données ---------- */
  function valid(j){ return j && Array.isArray(j.ecoles) && j.ecoles.length > 0 && Array.isArray(j.sujets); }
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
          if(DATA && j.meta && DATA.meta && j.meta.updated_at === DATA.meta.updated_at) return;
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

  /* ---------- rendu ---------- */
  function statutClass(s){
    if(s === 'Sujet disponible') return 'conc-ok';
    if(s === 'Physique seule' || s === 'Maths seule' || s === 'Une seule matière') return 'conc-part';
    if(s === 'Application seulement') return 'conc-app';
    if(s === 'Pas d\u2019écrit' || s === 'Pas d\u2019épreuve') return 'conc-noexam';
    return 'conc-none';
  }
  function factsHtml(f){
    if(!f || !f.length) return '';
    return '<dl class="conc-facts">' + f.map(function(r){
      return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('') + '</dl>';
  }
  function ecoleHtml(e, i){
    return '<section class="conc-card" id="conc-' + esc(e.slug) + '">'
      + '<div class="conc-head"><span class="conc-badge">' + (i < 9 ? '0' : '') + (i + 1) + '</span>'
      + '<div><p class="conc-kicker">' + esc(e.nom) + '</p><h3 class="conc-title">' + esc(e.titre) + '</h3></div></div>'
      + factsHtml(e.faits)
      + (e.epreuves ? '<p class="conc-p">' + esc(e.epreuves) + '</p>' : '')
      + '<div class="conc-rev"><b>À réviser</b><p>' + esc(e.reviser) + '</p></div>'
      + (e.reserve ? '<div class="conc-note"><b>' + esc(e.reserve.titre) + '</b><p>' + esc(e.reserve.texte) + '</p></div>' : '')
      + '<p class="conc-src">Source : ' + (e.source && e.source.url
          ? '<a href="' + esc(e.source.url) + '" target="_blank" rel="noopener">' + esc(e.source.label) + '</a>'
          : esc((e.source && e.source.label) || 'aucune source officielle consultable')) + '</p>'
      + '</section>';
  }
  function ecolesHtml(){
    var d = DATA, ecoles = d.ecoles || [];
    return '<div class="conc-warn"><b>Ces dates sont passées</b>'
      + esc(d.meta && d.meta.avertissement ? d.meta.avertissement : '')
      + '</div>'
      + '<div class="conc-index">' + ecoles.map(function(e){
          return '<a href="#conc-' + esc(e.slug) + '">' + esc(e.nom) + '</a>';
        }).join('') + '</div>'
      + ecoles.map(ecoleHtml).join('');
  }
  function sujetCard(nom, rows, resume){
    return '<section class="conc-card">'
      + '<div class="conc-head"><div><p class="conc-kicker">Sujets par année</p><h3 class="conc-title">' + esc(nom) + '</h3></div></div>'
      + (resume ? '<p class="conc-resume">' + esc(resume) + '</p>' : '')
      + rows.map(function(s){
          var k = statutClass(s.statut);
          var det = esc(s.detail);
          if(s.lien_pdf) det += ' <a href="' + esc(s.lien_pdf) + '" target="_blank" rel="noopener">Ouvrir le PDF</a>';
          return '<div class="conc-year"><span class="conc-ybadge ' + k + '">' + esc(s.annee) + '</span>'
            + '<div class="conc-ybody"><p class="conc-ystat ' + k + '">' + esc(s.statut) + '</p>'
            + '<p class="conc-ydet">' + det + '</p></div></div>';
        }).join('')
      + (rows[0] && rows[0].lien_annales ? '<p class="conc-src">Source : <a href="' + esc(rows[0].lien_annales) + '" target="_blank" rel="noopener">' + esc(rows[0].source || 'site d\u2019annales') + '</a></p>' : '')
      + '</section>';
  }
  function sujetsHtml(){
    var d = DATA, all = d.sujets || [], by = {}, order = [];
    all.forEach(function(s){
      if(!by[s.ecole]){ by[s.ecole] = []; order.push(s.ecole); }
      by[s.ecole].push(s);
    });
    var names = {};
    (d.ecoles || []).forEach(function(e){ names[e.slug] = e.nom; });
    var legend = '<div class="conc-legend">'
      + '<span class="conc-chip conc-ok">Sujet disponible</span>'
      + '<span class="conc-chip conc-part">Une seule matière</span>'
      + '<span class="conc-chip conc-app">Application seulement</span>'
      + '<span class="conc-chip conc-none">Non trouvé</span>'
      + '<span class="conc-chip conc-noexam">Pas d\u2019écrit</span></div>'
      + '<p class="conc-note-line">« Sujet disponible » veut dire un PDF qui s\u2019ouvre et que j\u2019ai vérifié. '
      + '« Application seulement » : le sujet existe, mais seulement dans une application mobile. '
      + '« Non trouvé » : rien sur les sites d\u2019annales consultés, pas que le sujet n\u2019a jamais existé.</p>'
      + '<div class="conc-note" style="background:#eef4ff;border-color:#dbe6ff"><b style="color:#0b3b82">Aucun sujet n\u2019est publié par les écoles</b>'
      + '<p style="color:#334155">Les écoles ne publient pas leurs sujets. Tout ce qui existe vient de sites d\u2019annales privés, '
      + 'qui rassemblent les épreuves distribuées le jour du concours. Ce ne sont pas des documents officiels, '
      + 'et les corrigés récents sont rares.</p></div>';
    var resumes = d.resumes || {};
    return legend + order.map(function(slug){
      return sujetCard(names[slug] || slug.toUpperCase(), by[slug], resumes[slug]);
    }).join('');
  }
  function bodyHtml(){
    if(!DATA) return '<div class="conc-err">Les concours ne sont pas disponibles dans cette version.</div>';
    return tab === 'sujets' ? sujetsHtml() : ecolesHtml();
  }
  function paint(){
    var host = $('concBody');
    if(!host) return;
    host.innerHTML = bodyHtml();
    var b1 = $('concTabEcoles'), b2 = $('concTabSujets');
    if(b1) b1.className = tab === 'ecoles' ? 'on' : '';
    if(b2) b2.className = tab === 'sujets' ? 'on' : '';
  }
  function setTab(t){
    tab = (t === 'sujets') ? 'sujets' : 'ecoles';
    paint();
    var b = $('concBlock');
    if(b && b.scrollIntoView) try{ b.scrollIntoView({block:'start'}); }catch(e){}
  }

  /* ---------- montage dans la vue Examens ---------- */
  function entry(){
    var view = $('exams'); if(!view) return;
    injectStyle();
    if($('concBlock')) return;
    var box = document.createElement('div');
    box.id = 'concBlock';
    box.innerHTML = '<div class="section-title"><h2><i data-i=file></i> Concours après le bac</h2></div>'
      + '<p class="conc-lead">Huit écoles qui recrutent après un bac scientifique, ce que chacune demande, '
      + 'et les sujets des concours depuis 2020.</p>'
      + '<div class="conc-tabs"><button id="concTabEcoles" class="on" onclick="EdusmartConcours.tab(\'ecoles\')">Les écoles</button>'
      + '<button id="concTabSujets" onclick="EdusmartConcours.tab(\'sujets\')">Les sujets</button></div>'
      + '<div id="concBody"><div class="conc-lead">Chargement…</div></div>';
    var anchor = $('egexBlock');
    if(anchor && anchor.parentNode === view) view.insertBefore(box, anchor.nextSibling);
    else view.appendChild(box);
    if(DATA){ paint(); return; }
    load(function(){ paint(); });
  }

  window.EdusmartConcours = {entry: entry, tab: setTab};

  /* Rien à ajouter dans index.html : la vue Examens appelle déjà EdusmartExamens.entry().
     On l'enveloppe pour monter la section concours juste après, sans toucher au reste. */
  function boot(){
    injectStyle();
    var ex = window.EdusmartExamens;
    if(ex && typeof ex.entry === 'function' && !ex.entry.__concWrapped){
      var prev = ex.entry;
      var wrapped = function(){
        try{ prev.apply(this, arguments); }catch(e){}
        try{ entry(); }catch(e){}
      };
      wrapped.__concWrapped = true;
      ex.entry = wrapped;
    }
    /* Vue déjà rendue avant le chargement du module : on monte tout de suite. */
    if($('egexBlock')) entry();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

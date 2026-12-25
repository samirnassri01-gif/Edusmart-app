
/* ===== Simulation : acide chlorhydrique et métaux =====
   Quatre tubes (Fe, Cu, Zn, Al), un seul geste : verser l'acide. Chaque tube donne
   ensuite son résultat, écrit en toutes lettres et laissé à l'écran.
   Chimie exacte, rien d'inventé :
     Fe : Fe -> Fe2+ + 2 e-   ; 2 H+ + 2 e- -> H2   ; Fe + 2 HCl -> FeCl2 + H2
     Zn : Zn -> Zn2+ + 2 e-   ; 2 H+ + 2 e- -> H2   ; Zn + 2 HCl -> ZnCl2 + H2
     Al : Al -> Al3+ + 3 e-   ; 6 H+ + 6 e- -> 3 H2 ; 2 Al + 6 HCl -> 2 AlCl3 + 3 H2
     Cu : aucune réaction (Cu ne cède pas d'électron à H+)
   On ne touche pas au module : on ajoute un écran et une entrée dans l'onglet Simulation. */
(function(){
  var OPEN=false;
  var HX={poured:false,pouring:false,level:0,t0:0,tick:0,metal:1};
  var BUB={Fe:[],Zn:[],Al:[],Cu:[]};

  var M=[
    {k:"Fe",n:"Fer",   reacts:true, ion:"Fe²⁺", col:"#DCF1DF",
     ion:"Fe²⁺", ionic:"Fe + 2 H⁺ → Fe²⁺ + H₂", eq:"Fe + 2 HCl → FeCl₂ + H₂",
     metal:"#8A8F98",
     obs:"Bulles de dihydrogène, le métal est attaqué, la solution devient vert pâle (ions Fe²⁺)."},
    {k:"Cu",n:"Cuivre",reacts:false,ion:"—",    col:"#EAF2F8",
     ion:"—", ionic:"—", eq:"Cu + HCl : pas de réaction",
     metal:"#B87333",
     obs:"Aucune bulle, le métal reste intact, la solution reste incolore."},
    {k:"Zn",n:"Zinc",  reacts:true, ion:"Zn²⁺", col:"#EAF2F8",
     ion:"Zn²⁺", ionic:"Zn + 2 H⁺ → Zn²⁺ + H₂", eq:"Zn + 2 HCl → ZnCl₂ + H₂",
     metal:"#9AA3AD",
     obs:"Bulles de dihydrogène, le métal est attaqué, la solution reste incolore (ions Zn²⁺)."},
    {k:"Al",n:"Aluminium",reacts:true,ion:"Al³⁺",col:"#EAF2F8",
     ion:"Al³⁺", ionic:"2 Al + 6 H⁺ → 2 Al³⁺ + 3 H₂", eq:"2 Al + 6 HCl → 2 AlCl₃ + 3 H₂",
     metal:"#B9C0C7",
     obs:"Bulles de dihydrogène, le métal est attaqué, la solution reste incolore (ions Al³⁺)."}
  ];

  function esc(x){return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}

  var TX=70, DX=90;          /* premier tube, écart entre tubes */
  var TUBE_W=46, TOP=74, BOT=226;

  function tubeX(i){return TX+i*DX}

  /* niveau du liquide dans un tube : 0 = vide, 1 = plein */
  function liquidTop(){return BOT-(BOT-TOP-14)*HX.level}

  function bubblesOf(i,m){
    var out="";
    var arr=BUB[m.k];
    for(var j=0;j<arr.length;j++){
      var b=arr[j];
      out+='<circle cx="'+b.x.toFixed(1)+'" cy="'+b.y.toFixed(1)+'" r="'+b.r.toFixed(1)+'" fill="#FFFFFF" stroke="#94A3B8" stroke-width="0.6" opacity="'+b.o.toFixed(2)+'"/>';
    }
    return out;
  }

  function metalOf(i,m){
    var cx=tubeX(i)+TUBE_W/2, base=BOT-11, s=HX.poured&&m.reacts?HX.metal:1;
    var w=16*s, h=11*s;
    return '<path d="M'+(cx-w/2)+' '+base+' L'+(cx-w/2+3*s)+' '+(base-h)+' L'+(cx+w/2-2*s)+' '+(base-h+1)+' L'+(cx+w/2)+' '+(base-2)+' Z" fill="'+m.metal+'" stroke="#475569" stroke-width="1"/>';
  }

  function svg(){
    var o="";
    /* portoir */
    o+='<rect x="28" y="236" width="364" height="12" rx="4" fill="#94A3B8"/>';
    o+='<rect x="40" y="248" width="340" height="9" rx="4" fill="#64748B"/>';
    for(var i=0;i<M.length;i++){
      var m=M[i], x=tubeX(i), cx=x+TUBE_W/2;
      /* étiquette */
      o+='<text x="'+cx+'" y="40" text-anchor="middle" font-size="17" font-weight="700" fill="#0F172A">'+esc(m.k)+'</text>';
      o+='<text x="'+cx+'" y="57" text-anchor="middle" font-size="11" fill="#64748B">'+esc(m.n)+'</text>';
      /* tube */
      var rr=TUBE_W/2;
      o+='<path d="M'+x+' '+TOP+' L'+x+' '+(BOT-rr)+' A'+rr+' '+rr+' 0 0 0 '+(x+TUBE_W)+' '+(BOT-rr)+' L'+(x+TUBE_W)+' '+TOP+'" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2"/>';

      /* liquide */
      if(HX.level>0.01){
        var lt=liquidTop();
        var r2=rr-2;
        o+='<clipPath id="cl'+i+'"><path d="M'+(x+2)+' '+(TOP+2)+' L'+(x+2)+' '+(BOT-r2)+' A'+r2+' '+r2+' 0 0 0 '+(x+TUBE_W-2)+' '+(BOT-r2)+' L'+(x+TUBE_W-2)+' '+(TOP+2)+' Z"/></clipPath>';
        var fill=HX.poured&&m.reacts?m.col:"#EAF2F8";
        o+='<rect x="'+(x+2)+'" y="'+lt.toFixed(1)+'" width="'+(TUBE_W-4)+'" height="'+(BOT-2-lt).toFixed(1)+'" fill="'+fill+'" clip-path="url(#cl'+i+')"/>';
        o+='<line x1="'+(x+3)+'" y1="'+lt.toFixed(1)+'" x2="'+(x+TUBE_W-3)+'" y2="'+lt.toFixed(1)+'" stroke="#93C5FD" stroke-width="1.4"/>';
      }
      /* métal au fond */
      if(HX.level<0.999||!m.reacts)o+=metalOf(i,m);
      else o+=metalOf(i,m);
      /* bulles */
      o+=bubblesOf(i,m);
    }
    /* étiquette de l'acide */
    o+='<text x="210" y="278" text-anchor="middle" font-size="11" fill="#64748B">Solution d\'acide chlorhydrique : H⁺ + Cl⁻</text>';
    return '<svg viewBox="0 0 420 290" width="420" height="290" style="max-width:100%;height:auto">'+o+'</svg>';
  }

  function statusOf(m){
    if(!HX.poured){
      if(HX.pouring)return "L'acide monte dans le tube…";
      return "Métal au fond du tube, avant l'acide.";
    }
    if(!m.reacts)return "Rien ne se passe : aucune bulle, métal intact, solution incolore.";
    return "Bulles de H₂, métal attaqué" + (m.k==="Fe"?" ; solution vert pâle (Fe²⁺).":" ; solution incolore ("+m.ion+").");
  }

  function cards(){
    var o='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">';
    for(var i=0;i<M.length;i++){
      var m=M[i];
      var etat=HX.poured?(m.reacts?"réagit":"ne réagit pas"):"—";
      var st=HX.poured?(m.reacts?"background:#DCFCE7;color:#166534":"background:#E2E8F0;color:#334155"):"background:#EEF2F7;color:#475569";
      o+='<div class="card" style="margin:0;padding:9px 10px;overflow:hidden">'
        +'<div style="font-weight:700;font-size:13px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(m.k)+' · '+esc(m.n)+'</div>'
        +'<div style="margin:4px 0 5px"><span style="display:inline-block;font-size:10px;font-weight:700;padding:2px 7px;border-radius:99px;white-space:nowrap;'+st+'">'+etat+'</span></div>'
        +'<div class="mu" style="font-size:11.5px;line-height:1.35">'+esc(statusOf(m))+'</div>'
        +'</div>';
    }
    return o+'</div>';
  }

  function bilan(){
    if(!HX.poured)return '<div class="mu" style="font-size:12px;margin-top:8px">Verse l\'acide : les équations et le test du dihydrogène s\'affichent quand chaque tube a donné son résultat.</div>';
    var o='<div class="card" style="margin-top:10px"><div class="cardh">Équations et bilan</div>';
    for(var i=0;i<M.length;i++){
      var m=M[i];
      o+='<div class="sec" style="display:flex;justify-content:space-between;gap:10px"><span class="mu">'+esc(m.k)+'</span><b style="text-align:right">'+esc(m.eq)+'</b></div>';
      if(m.reacts){
        o+='<div class="sec" style="display:flex;justify-content:space-between;gap:10px;border-top:0;padding-top:0"><span class="mu" style="font-size:12px">équation ionique</span><span style="font-size:12px;text-align:right">'+esc(m.ionic)+'</span></div>';
      }else{
        o+='<div class="sec" style="display:flex;justify-content:space-between;gap:10px;border-top:0;padding-top:0"><span class="mu" style="font-size:12px">observation</span><span style="font-size:12px;text-align:right">Aucune bulle, métal intact, solution incolore.</span></div>';
      }
    }
    o+='<div class="sec" style="display:flex;justify-content:space-between;gap:10px"><span class="mu">Test du dihydrogène</span><span style="font-size:12px;text-align:right">À l\'approche d\'une flamme, le gaz produit une détonation.</span></div>';
    o+='</div>';
    o+='<div class="sec" style="margin-top:8px;font-weight:700">HCl attaque Fe, Zn et Al (H₂) — jamais Cu.</div>';
    o+='<div class="mu" style="font-size:12px;margin-top:6px">Le cuivre ne réagit pas avec l\'acide chlorhydrique : aucune bulle, le métal reste intact et la solution reste incolore. L\'aluminium réagit plus lentement au début, à cause de la couche d\'oxyde qui le recouvre et que l\'acide attaque d\'abord.</div>';
    return o;
  }

  function screen(){
    var o='<div class="card" id="hxcard"><div class="cardh">'+"\u25B6"+' Acide chlorhydrique — HCl (H⁺ + Cl⁻) avec Fe, Cu, Zn, Al</div>'
      +'<div class="mu" style="margin:-2px 0 8px;font-size:12px">3AC · Chimie · Réaction de quelques métaux avec les solutions acides et basiques</div>'
      +'<p class="mu" style="margin-top:0">Quatre tubes, un seul geste : verse l\'acide et regarde chaque métal. Rien n\'est enregistré, aucun score.</p>'
      +'<div id="hxsvg" style="display:flex;justify-content:center;margin:6px 0">'+svg()+'</div>'
      +'<div style="display:flex;gap:8px;flex-wrap:nowrap;margin:8px 0">'
      +'<button class="btn sm" id="hxpour" style="flex:1 1 auto" onclick="hxPour()"'+(HX.poured||HX.pouring?' disabled':'')+'>Verser l\'acide</button>'
      +'<button class="btn sec sm" style="flex:0 0 auto" onclick="hxReset()">Recommencer</button>'
      +'</div>'
      +'<button class="btn sec sm" style="width:100%;margin:0 0 6px" onclick="hxFilm()">'+'\u25B6'+' Voir le film de l\'expérience (36 s)</button>'
      +'<div id="hxcards">'+cards()+'</div>'
      +'<div id="hxbilan">'+bilan()+'</div>'
      +'<div style="height:6px"></div></div>';
    return o;
  }

  /* lecteur du film embarqué : aucun réseau, le fichier est livré dans l'app */
  window.hxFilm=function(){
    if(document.getElementById("hxfilm"))return;
    var w=document.createElement("div");
    w.innerHTML='<div id="hxfilm" style="position:fixed;inset:0;z-index:10000;background:#080F1E;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:16px">'
      +'<video id="hxvid" src="hcl-film.mp4" controls playsinline preload="metadata" onerror="var m=document.getElementById(\'hxfilmmsg\');if(m)m.textContent=\'Film non disponible dans cette version de l\'application.\'" style="width:100%;max-width:420px;max-height:76vh;border-radius:12px;background:#000"></video>'
      +'<div style="display:flex;gap:10px;margin-top:14px"><button class="btn sm sec" onclick="hxFilmClose()">Fermer</button></div>'
      +'<div id="hxfilmmsg" class="mu" style="color:#CBD5E1;font-size:12px;margin-top:10px;text-align:center">Film de l\'expérience · 36 s</div>'
      +'</div>';
    document.body.appendChild(w.firstChild);
    var v=document.getElementById("hxvid");
    if(v){try{v.play()}catch(e){}}
  };
  window.hxFilmClose=function(){
    var v=document.getElementById("hxvid"); if(v){try{v.pause()}catch(e){}}
    var f=document.getElementById("hxfilm"); if(f&&f.parentNode)f.parentNode.removeChild(f);
  };

  function refresh(){
    var s=document.getElementById("hxsvg"); if(s)s.innerHTML=svg();
    var c=document.getElementById("hxcards"); if(c)c.innerHTML=cards();
    var b=document.getElementById("hxbilan"); if(b)b.innerHTML=bilan();
    var p=document.getElementById("hxpour"); if(p)p.disabled=(HX.poured||HX.pouring);
  }

  function animate(){
    HX.tick++;
    /* versée : le niveau monte en ~1,2 s */
    if(HX.pouring){
      var k=Math.min(1,(Date.now()-HX.t0)/1200);
      HX.level=k;
      if(k>=1){HX.pouring=false;HX.poured=true}
    }
    /* bulles : seulement dans les tubes qui réagissent, une fois l'acide versé */
    for(var i=0;i<M.length;i++){
      var m=M[i], arr=BUB[m.k];
      if(HX.poured&&m.reacts){
        var cx=tubeX(i)+TUBE_W/2, lt=liquidTop();
        if(arr.length<9&&Math.random()<0.5){
          arr.push({x:cx-10+Math.random()*20,y:BOT-14,r:1.6+Math.random()*1.8,o:0.75+Math.random()*0.25,vy:0.9+Math.random()*1.3});
        }
        for(var j=arr.length-1;j>=0;j--){
          arr[j].y-=arr[j].vy;
          if(arr[j].y<lt+2)arr.splice(j,1);
        }
        if(HX.metal>0.45)HX.metal-=0.0015;
      }else if(arr.length){
        BUB[m.k]=[];
      }
    }
    refresh();
  }

  var TIMER=null, HOST=null;
  function start(){
    if(TIMER)return;
    TIMER=setInterval(function(){
      if(!HOST||!document.body.contains(HOST)){stop();return}
      animate();
    },70);
  }
  function stop(){if(TIMER){clearInterval(TIMER);TIMER=null}}

  function mount(host){
    HOST=host;
    HX={poured:false,pouring:false,level:0,t0:0,tick:0,metal:1};
    BUB={Fe:[],Zn:[],Al:[],Cu:[]};
    host.innerHTML=screen();
    start();
  }

  window.HX=HX;
  window.hxPour=function(){
    if(HX.poured||HX.pouring)return;
    HX.pouring=true;HX.t0=Date.now();HX.level=0.001;
    refresh();start();
  };
  window.hxReset=function(){
    HX={poured:false,pouring:false,level:0,t0:0,tick:0,metal:1};
    BUB={Fe:[],Zn:[],Al:[],Cu:[]};
    refresh();
  };

  /* entrée dans l'onglet Simulation : on s'ajoute à la liste de l'app */
  function register(){
    var api=window.__egSims;
    if(!api||!api.list||typeof api.open!=="function")return false;
    if(window.__hxReg)return true;
    for(var i=0;i<api.list.length;i++){if(api.list[i]&&api.list[i].key==="hcl"){window.__hxReg=1;return true}}
    api.list.unshift({key:"hcl",
      fr:"Acide chlorhydrique \u2014 Fe, Cu, Zn, Al",
      ar:"Acide chlorhydrique \u2014 Fe, Cu, Zn, Al",
      fam:"Chimie \u00b7 3AC",
      build:function(body){mount(body)}});
    window.__hxReg=1;
    try{
      var old=document.getElementById("egsim_lib");
      if(old&&old.parentNode)old.parentNode.removeChild(old);
      if(typeof api.inject==="function")api.inject();
    }catch(e){}
    return true;
  }
  var n=0;
  var iv=setInterval(function(){ n++; if(register()||n>80)clearInterval(iv) },120);
  window.addEventListener("load",function(){setTimeout(register,0);setTimeout(register,600)});
})();


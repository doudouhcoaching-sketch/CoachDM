/* Coach DM te corrige (Premium) : le defaut qui revient le plus dans la serie, dit avec la voix de Coach DM,
   et le mouvement qui le corrige. Partage par squat, saut, barre, course et hyrox. */
(function(){
  var VOICE={flex_w:'cl_flat_back',flex_m:'cl_flat_back',valgus:'cl_knees_out',landing_valgus:'cl_knees_out',depth:'cl_as_hip_crease',
    depth_shallow:'cl_as_hip_crease',wb_depth:'cl_as_hip_crease',torso:'cl_chest_up',path:'cl_bar_close',path_forward:'cl_bar_close',
    catch:'cl_punch_under',catch_unstable:'cl_punch_under',overhead_mobility:'cl_head_through',landing:'cl_land_soft',landing_stiff:'cl_land_soft',trunk_collapse:'cl_torso_tall',height_low:'an_height_low',cadence_low:'an_cadence_low',transition_slow:'an_transition_slow'};
  var TX={
    h:{fr:'Coach DM te corrige',en:'Coach DM corrects you',nl:'Coach DM corrigeert je'},
    main:{fr:'À corriger en premier',en:'Fix this first',nl:'Eerst dit verbeteren'},
    ok:{fr:'Série propre',en:'Clean set',nl:'Propere set'},
    okp:{fr:'Aucun défaut vu sur cet angle. Garde exactement cette technique.',en:'No fault seen from this angle. Keep exactly this technique.',nl:'Geen fout gezien vanuit deze hoek. Hou exact deze techniek aan.'},
    again:{fr:'Réécouter',en:'Listen again',nl:'Opnieuw beluisteren'},
    fix:{fr:'Le mouvement qui corrige',en:'The movement that fixes it',nl:'De oefening die het verbetert'},
    also:{fr:'Vu aussi',en:'Also seen',nl:'Ook gezien'}};
  var UN={rep:{fr:['rep','reps'],en:['rep','reps'],nl:['rep','reps']},jump:{fr:['saut','sauts'],en:['jump','jumps'],nl:['sprong','sprongen']},min:{fr:['minute','minutes'],en:['minute','minutes'],nl:['minuut','minuten']}};
  var X=null,C={},N=0,ON=false,DONE=false,SAID={},NS=0,LAST=0,BUF={},ROWS=null,OUT=null,SRC=null,T=0,RES=null;
  function L(){ return X?X.lang():'fr'; }
  function tx(k){ return TX[k][L()]||TX[k].fr; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function pro(){ try{ return !!(X&&X.pro()); }catch(_){ return false; } }
  function qty(a,b){ var u=UN[X.unit][L()]||UN[X.unit].fr, w=b>1?u[1]:u[0]; return L()==='en'?a+' of '+b+' '+w:L()==='nl'?a+' van de '+b+' '+w:a+' '+(a>1?u[1]:u[0])+' sur '+b; }
  function box(){ var e=document.getElementById('cdm-corr'); if(e) return e;
    var h=document.getElementById('list-h'), card=h&&h.closest('.card'); if(!card) return null;
    var st=document.createElement('style'); st.textContent='#cdm-corr{border-color:rgba(217,182,92,.45)}#cdm-corr[hidden]{display:none}#cdm-corr .cc-t{display:flex;align-items:center;gap:12px;margin-bottom:12px}#cdm-corr .cc-t img{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none}#cdm-corr .cc-t b{display:block;font-size:16px;line-height:1.25}#cdm-corr .cc-t small{display:block;font-size:12.5px;opacity:.7;margin-top:2px}#cdm-corr .cc-l{font-size:12px;font-weight:700;color:var(--gold,#D9B65C);margin:0 0 5px}#cdm-corr p{margin:0;font-size:15.5px;line-height:1.5}#cdm-corr .cc-b{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#cdm-corr .cc-b button{flex:1 1 140px;min-height:44px;border-radius:999px;border:1px solid rgba(217,182,92,.5);background:none;color:inherit;font:600 14px inherit;font-family:inherit;padding:9px 14px}#cdm-corr .cc-b button.g{background:var(--gold,#D9B65C);color:#14110A;border-color:transparent}#cdm-corr .cc-a{margin-top:12px;font-size:13px;opacity:.72;line-height:1.5}';
    document.head.appendChild(st);
    e=document.createElement('div'); e.className='card'; e.id='cdm-corr'; e.hidden=true; card.parentNode.insertBefore(e,card);
    e.addEventListener('click',function(ev){ if(ev.target.closest('.cc-s')&&RES&&RES.f) say(RES.f,true); }); return e; }
  function load(){ if(ROWS||!X||!pro()) return ROWS||Promise.resolve([]);
    var keys=Object.keys(X.cues()).map(function(f){ return VOICE[f]; }).filter(Boolean); if(!keys.length) return Promise.resolve([]);
    ROWS=fetch(X.url+'/rest/v1/voice_clips?select=lang,key,path,trim_start,trim_end,updated_at&key=in.('+keys.filter(function(k,i,a){ return a.indexOf(k)===i; }).join(',')+')',{headers:{apikey:X.key}}).then(function(r){ return r.ok?r.json():Promise.reject(); }).catch(function(){ ROWS=null; return []; }); return ROWS; }
  function buf(f){ var k=VOICE[f], id=L()+'/'+k; if(!k) return Promise.resolve(null); if(BUF[id]) return BUF[id];
    var p=load().then(function(rs){ var r=rs.filter(function(x){ return x.key===k&&x.lang===L(); })[0]; if(!r) return null;
      return fetch(X.url+'/storage/v1/object/public/coach-voice/'+r.path+'?v='+encodeURIComponent(r.updated_at)).then(function(a){ return a.ok?a.arrayBuffer():Promise.reject(); })
        .then(function(ab){ return X.ac().decodeAudioData(ab); }).then(function(b){ return {b:b,r:r,g:level(b,r)}; }); }).catch(function(){ return null; });
    BUF[id]=p; p.then(function(v){ if(!v) delete BUF[id]; }); return p; }
  /* meme volume pour tous les morceaux : -19 dB de moyenne, sans saturer */
  function level(b,r){ var d=b.getChannelData(0), a=Math.floor((+r.trim_start||0)*b.sampleRate), z=Math.min(d.length,Math.ceil((+r.trim_end||b.duration)*b.sampleRate)), s=0,n=0,m=0;
    for(var i=a;i<z;i+=4){ var v=Math.abs(d[i]); if(v>m) m=v; if(v>.004){ s+=v*v; n++; } } var rms=Math.sqrt(s/(n||1))||.01; return Math.min(.112/rms,.95/(m||1)); }
  function out(ac){ if(OUT&&OUT.context===ac) return OUT; var g=ac.createGain(), l=ac.createDynamicsCompressor(); g.gain.value=2; l.threshold.value=-4; l.knee.value=0; l.ratio.value=20; l.attack.value=.001; l.release.value=.08; g.connect(l); l.connect(ac.destination); return OUT=g; }
  function hush(){ clearTimeout(T); if(SRC){ try{ SRC.stop(); }catch(_){} SRC=null; } }
  function say(f,now){ if(!pro()) return; hush(); var want=f;
    buf(f).then(function(v){ if(!v||document.hidden) return; T=setTimeout(function(){ try{ var ac=X.ac(); if(ac.state!=='running'&&ac.resume) ac.resume();
      var s=ac.createBufferSource(), g=ac.createGain(), st=+v.r.trim_start||0, en=Math.min(v.b.duration,(+v.r.trim_end||v.b.duration)+.12); s.buffer=v.b; g.gain.value=v.g; s.connect(g); g.connect(out(ac)); s.start(0,st,en-st); SRC=s; s.onended=function(){ if(SRC===s) SRC=null; }; }catch(_){} },now?0:520); }); return want; }
  function rank(){ var q=X.cues(); return Object.keys(C).sort(function(a,b){ return C[b]-C[a]||((q[a]||{}).priority||99)-((q[b]||{}).priority||99); }); }
  function paint(){ var e=box(); if(!e) return; if(!RES||!pro()){ e.hidden=true; return; }
    var q=X.cues(), c=RES.f?q[RES.f]:null, img='<img src="icons/coach_dm.webp" alt="" onerror="this.remove()">', top=function(s){ return '<div class="cc-t">'+img+'<div><b>'+esc(tx('h'))+'</b><small>'+esc(s)+'</small></div></div>'; };
    if(!c) e.innerHTML=top(qty(RES.n,RES.n))+'<div class="cc-l">'+esc(tx('ok'))+'</div><p>'+esc(tx('okp'))+'</p>';
    else{ var u=c.fix?X.fixUrl(c.fix):null, n=c.fix?X.fixName(c.fix):'';
      e.innerHTML=top(qty(RES.k,RES.n))+'<div class="cc-l">'+esc(tx('main'))+'</div><p>'+esc(X.text(c))+'</p>'
       +'<div class="cc-b">'+(VOICE[RES.f]&&RES.v?'<button type="button" class="g cc-s">'+esc(tx('again'))+'</button>':'')+(u?'<button type="button" data-fix="'+esc(u)+'" data-fix-name="'+esc(n)+'" aria-label="'+esc(tx('fix'))+'">▶ '+esc(n)+'</button>':'')+'</div>'
       +(RES.o&&q[RES.o]?'<div class="cc-a">'+esc(tx('also'))+(L()==='fr'?' : ':': ')+esc(X.text(q[RES.o]).split(/[.:]/)[0])+'.</div>':''); }
    e.hidden=false; }
  window.CDMC={
    init:function(x){ X=x; },
    start:function(){ hush(); C={}; N=0; ON=true; DONE=false; SAID={}; NS=0; LAST=0; RES=null; paint(); if(pro()) load(); },
    cue:function(n,txt,ok){ if(!ON||!X||n==null||n==='—') return; N++; if(ok||!txt) return;
      var q=X.cues(), f=null; Object.keys(q).some(function(k){ if(X.text(q[k])===txt){ f=k; return true; } }); if(!f) return;
      C[f]=(C[f]||0)+1; if(C[f]===1){ if(pro()) buf(f); return; }
      /* en direct : seulement un defaut qui revient, 3 fois au plus par serie, jamais deux fois la meme minute */
      var t=Date.now(); if(X.live()&&pro()&&NS<3&&t-LAST>10000&&!(SAID[f]&&t-SAID[f]<30000)){ NS++; LAST=t; SAID[f]=t; say(f); } },
    end:function(){ if(!ON||DONE||!X) return; ON=false; DONE=true; if(!pro()||N<(X.unit==='min'?1:2)) return;
      var r=rank(); RES={n:N,f:r[0]||null,k:C[r[0]]||0,o:r[1]||null,v:/^cl_/.test(VOICE[r[0]]||'')}; paint(); if(RES.f&&!RES.v) buf(RES.f).then(function(v){ if(v&&RES){ RES.v=true; paint(); } });
      if(RES.f&&Date.now()-LAST>6000) say(RES.f);
      var e=box(); if(e&&!e.hidden) setTimeout(function(){ try{ e.scrollIntoView({behavior:'smooth',block:'center'}); }catch(_){} },350); },
    lang:function(){ try{ paint(); }catch(_){} }, hush:hush };
  document.addEventListener('visibilitychange',function(){ if(document.hidden) hush(); });
  window.addEventListener('pagehide',hush);
})();

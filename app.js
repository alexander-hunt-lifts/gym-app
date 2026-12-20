/* Hunt — workout logger. Data stays on this phone (localStorage), exported by hand. */
(function(){
"use strict";
var KEY="hunt.v1", BLOCK=12;
/* weeks count on across blocks: Block 1 = weeks 1–12, Block 2 = 13–24, deloads every 6th week */
var DL=new Proxy({},{get:function(_,w){ return +w>0&&(+w)%6===0?1:0; }});
function maxWeek(){ return (S&&S.blocks||1)*BLOCK; }
function blockOf(w){ return Math.ceil(w/BLOCK); }
function blockWeeks(b){ var a=[]; for(var i=(b-1)*BLOCK+1;i<=b*BLOCK;i++) a.push(i); return a; }
var DAYS=null;                               // [{key,sheet,dow,focus,color,on}], kept in S.dayMeta
var PALETTE=["#5E6243","#1F2E4D","#7A5C3E","#5E1A1C"];   // defaults for new days: Olive, Navy, Champagne, Burgundy
var CATALOG=[["Burgundy","#5E1A1C"],["Wine","#6F1D1B"],["Brick","#7E2E22"],["Rust","#8A3B1E"],["Terracotta","#9E5A4A"],["Cognac","#7A4A2A"],
  ["Walnut","#5C3A24"],["Champagne","#7A5C3E"],["Mustard","#836619"],["Olive","#5E6243"],["Moss","#4E5B3A"],["Fern","#3F5A3C"],
  ["Sage","#566B5E"],["Pine","#24443A"],["Teal","#1F5052"],["Petrol","#1D4250"],["Steel","#3A5068"],["Navy","#1F2E4D"],
  ["Indigo","#2F3463"],["Plum","#4A2846"],["Mauve","#6B4A5C"],["Rosewood","#7A3B4A"],["Taupe","#5C534A"],["Graphite","#3D4148"]];
function colorName(c){ var x=CATALOG.filter(function(k){ return k[1].toLowerCase()===String(c).toLowerCase(); })[0]; return x?t(x[0]):t("Custom"); }
var S=null, storageOK=true;
var $=function(id){return document.getElementById(id)};

/* ---------- tiny DOM helper (text only, never HTML from data) ---------- */
function h(tag,props){
  var e=document.createElement(tag); props=props||{};
  Object.keys(props).forEach(function(k){
    var v=props[k]; if(v==null||v===false) return;
    if(k==="class") e.className=v;
    else if(k==="text") e.textContent=v;
    else if(k.slice(0,2)==="on") e.addEventListener(k.slice(2),v);
    else if(k==="value") e.value=v;
    else e.setAttribute(k,v===true?"":String(v));
  });
  for(var i=2;i<arguments.length;i++)[].concat(arguments[i]).forEach(function(c){ if(c!=null&&c!==false) e.append(c.nodeType?c:document.createTextNode(c)); });
  return e;
}
var SVGNS="http://www.w3.org/2000/svg";
function icon(d){ var s=document.createElementNS(SVGNS,"svg"); s.setAttribute("viewBox","0 0 24 24"); s.setAttribute("class","i"); s.setAttribute("aria-hidden","true");
  d.split("|").forEach(function(p){ var x=document.createElementNS(SVGNS,"path"); x.setAttribute("d",p); s.append(x); }); return s; }
var I_CHECK="M5 12.5l4.5 4.5L19 7.5", I_GRIP="M8 7h.01|M8 12h.01|M8 17h.01|M16 7h.01|M16 12h.01|M16 17h.01";
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function metaFrom(progs){ return progs[0].days.map(function(d,i){ return {key:d.key,name:d.key,dow:"",focus:"",color:PALETTE[i%PALETTE.length],on:"#F2EDE3"}; }); }
function dname(key){ var m=meta(key); return m?(m.name||m.key):key; }
function meta(key){ return DAYS.filter(function(d){return d.key===key})[0]; }

/* ---------- storage ---------- */
function blankSet(){ return {reps:null,rir:null,done:false,t:null}; }
function fresh(){
  var s={app:"hunt",v:1,dayMeta:clone(SEED.dayMeta),programs:[{from:1,days:clone(SEED.days)}],logs:{},ui:{day:SEED.dayMeta[0].key,week:1,guide:true},backup:null,dirty:false,sw:null};
  var last=0;
  Object.keys(SEED.logs).forEach(function(id){ s.logs[id]=clone(SEED.logs[id]); Object.keys(SEED.logs[id]).forEach(function(w){ last=Math.max(last,+w); }); });
  s.ui.week=Math.min(BLOCK,last+1); s.blocks=1;
  return s;
}
var FRESH=false;
function load(){
  try{ localStorage.setItem(KEY+".t","1"); localStorage.removeItem(KEY+".t"); }catch(e){ storageOK=false; }
  if(storageOK){ try{ var raw=localStorage.getItem(KEY); if(raw){ var o=JSON.parse(raw); if(o&&o.programs&&o.logs) S=o; } }catch(e){} }
  if(!S){ S=fresh(); FRESH=true; write(); }
  if(!S.dayMeta) S.dayMeta=metaFrom(S.programs);
  S.dayMeta.forEach(function(d){ if(!d.name) d.name=d.key; });
  DAYS=S.dayMeta;
  S.ui=S.ui||{}; if(!meta(S.ui.day)) S.ui.day=DAYS[0].key;
  S.prefs=S.prefs||{clock:"stopwatch"}; S.modes=S.modes||[{from:1,rir:true}];
  S.blocks=S.blocks||1; if(!(S.ui.week>=1&&S.ui.week<=maxWeek())) S.ui.week=1;
  if(!S.plans||!S.plans.length){ S.plans=[{id:"p1",name:""}]; S.cur="p1"; }
  if(!plan(S.cur)) S.cur=S.plans[0].id;
  try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
}
var saveT=null;
function write(){ if(!storageOK) return; try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){ storageOK=false; toast(t("Can't save on this phone. Export now.")); } }
function persist(){ clearTimeout(saveT); saveT=setTimeout(write,120); }
function touch(){ S.dirty=true; persist(); if(typeof ghostsStale==="function") ghostsStale(); }
addEventListener("pagehide",write);
/* keep the screen on while Hunt is open (Settings › Keep screen on) */
var WL=null;
function wake(){ if(!S||S.prefs.awake===false||document.visibilityState!=="visible"||WL||!("wakeLock" in navigator)) return;
  try{ navigator.wakeLock.request("screen").then(function(l){ WL=l; l.addEventListener("release",function(){ WL=null; }); },function(){}); }catch(e){} }
function unwake(){ if(WL){ try{ WL.release(); }catch(e){} WL=null; } }
document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="visible") wake(); });
document.addEventListener("pointerdown",function(){ wake(); },true);
document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="hidden") write(); });

/* ---------- program versions: an edit at week W applies from W on ---------- */
function progAt(w){ var v=null; S.programs.forEach(function(p){ if(p.from<=w&&(!v||p.from>=v.from)) v=p; }); return v||S.programs[0]; }
function itemsAt(day,w){ var d=progAt(w).days.filter(function(x){return x.key===day})[0]; return d?d.items:[]; }
function setDayItems(day,w,items){
  var v=S.programs.filter(function(p){return p.from===w})[0];
  if(!v){ v=clone(progAt(w)); v.from=w; S.programs.push(v); }
  S.programs.forEach(function(p){ if(p.from>=w){ var d=p.days.filter(function(x){return x.key===day})[0]; if(!d){ d={key:day,items:[]}; p.days.push(d); } d.items=clone(items); } });
  S.programs.sort(function(a,b){return a.from-b.from});
  touch();
}

/* ---------- log helpers ---------- */
function entry(ex,w,create){
  var L=S.logs[ex.id], e=L&&L[w];
  if(!e&&create){ e={kg:null,variant:"",date:null,sets:[]}; (S.logs[ex.id]=S.logs[ex.id]||{})[w]=e; }
  if(e&&ex.sets) while(e.sets.length<ex.sets) e.sets.push(blankSet());
  return e;
}
function hasData(e){ return !!e&&(e.kg!=null||(e.sets||[]).some(function(s){return s.reps!=null||s.rir!=null})); }
function lastRef(ex,w){ for(var p=w-1;p>=1;p--){ var e=S.logs[ex.id]&&S.logs[ex.id][p]; if(hasData(e)) return {week:p,e:e}; } return null; }
function num(v,int){ var s=String(v).trim().replace(",","."); if(s==="") return null; var n=int?parseInt(s,10):parseFloat(s); return isFinite(n)&&n>=0?n:null; }
function fmt(n){ return n==null?"":String(+(+n).toFixed(2)); }
function unit(){ return S&&S.prefs&&S.prefs.unit==="lb"?"lb":"kg"; }
function UL(){ return unit()==="lb"?t("Lb"):t("Kg"); }
function fmtU(n){ return fmt(n).replace(".",DEC); }
function mmss(s){ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+":"+("0"+(s%60)).slice(-2); }
function today(){ var d=new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
function stamp(e){ if(!e.date) e.date=today(); }
/* a week is marked when this day has at least one set ticked Done in it */
function weekDone(w){ return itemsAt(S.ui.day,w).some(function(ex){ var e=S.logs[ex.id]&&S.logs[ex.id][w]; return !!(e&&e.sets&&e.sets.slice(0,ex.sets).some(function(x){ return x&&x.done; })); }); }
function weekHasData(w){ return Object.keys(S.logs).some(function(id){ return hasData(S.logs[id][w]); }); }
function modeAt(w){ var v=null; S.modes.forEach(function(m){ if(m.from<=w&&(!v||m.from>=v.from)) v=m; }); return v||{rir:true,range:true}; }
function setMode(w,key,val){
  var m=S.modes.filter(function(x){return x.from===w})[0];
  if(!m){ m=clone(modeAt(w)); m.from=w; S.modes.push(m); }
  S.modes.forEach(function(x){ if(x.from>=w) x[key]=val; });
  S.modes.sort(function(a,b){return a.from-b.from}); touch();
}
function target(ex){ return ex.fixed&&ex.reps!=null?ex.reps:ex.max; }
function range(ex){ return ex.sets+" × "+(ex.fixed||ex.min===ex.max?target(ex):ex.min+"–"+ex.max)+(ex.sec?" s":""); }

/* ---------- picker ---------- */
function applyColor(){ var m=meta(S.ui.day); document.documentElement.style.setProperty("--day",m.color); document.documentElement.style.setProperty("--on",m.on); }
function renderPicker(){
  var m=meta(S.ui.day), w=S.ui.week;
  applyColor();
  $("eyebrow").textContent=(S.plans&&S.plans.length>1?pname(plan(S.cur))+" · ":"")+(S.blocks>1?t("Block {0} · Week {1}",blockOf(w),w):t("Week {0} of {1}",w,BLOCK))+(DL[w]?" · "+t("Deload"):"");
  $("dayTitle").textContent=m.name; var fl=[wdU(m.dow),m.focus].filter(Boolean).join(" · ");
  /* keep the weekday line's room when any day has one, so the header doesn't jump when swiping between days */
  $("dayFocus").textContent=fl||(DAYS.some(function(d){ return d.dow||d.focus; })?"\u00a0":"");
  $("h1wk").textContent=" · Week "+w;
  $("editDayBtn").textContent=t("Edit {0}",m.name);
  var days=$("days"); days.textContent=""; days.className="days"+(DAYS.length>4?" many":""); days.style.setProperty("--n",Math.min(4,DAYS.length));
  DAYS.forEach(function(d){
    var bt=h("button",{class:"day",type:"button","aria-pressed":String(d.key===S.ui.day),onclick:function(){ S.ui.day=d.key; persist(); renderAll(); }},h("b",{text:d.name}),h("span",{text:wdU(d.dow)}));
    bt.style.setProperty("--dc",d.color); days.append(bt);
  });
  if(DAYS.length>4){ var on=days.querySelector('[aria-pressed="true"]'); if(on) days.scrollLeft=Math.max(0,on.offsetLeft-days.clientWidth/2+on.offsetWidth/2); }
  var wk=$("weeks"); wk.textContent=""; var cur=null;
  blockWeeks(blockOf(w)).forEach(function(i){
    var b=h("button",{class:"wk"+(weekDone(i)?" has":""),type:"button","aria-pressed":String(i===w),"aria-label":t("Week {0}",i)+(DL[i]?", "+t("deload"):""),onclick:function(){ S.ui.week=i; persist(); renderAll(); }},h("span",{class:"n",text:String(i)}),h("small",{text:DL[i]?t("DL"):""}));
    if(i===w) cur=b; wk.append(b);
  });
  if(cur) wk.scrollLeft=Math.max(0,cur.offsetLeft-wk.clientWidth/2+cur.offsetWidth/2);
}
function progress(){
  var w=S.ui.week, tot=0, dn=0;
  itemsAt(S.ui.day,w).forEach(function(ex){ tot+=ex.sets; var e=S.logs[ex.id]&&S.logs[ex.id][w]; if(e) e.sets.slice(0,ex.sets).forEach(function(s){ if(s.done) dn++; }); });
  $("count").textContent=t("{0} / {1} sets",dn,tot); $("foldCount").textContent=dn+"/"+tot;
  $("trackFill").style.width=(tot?Math.round(dn/tot*100):0)+"%";
}

/* ---------- day list ---------- */
function renderList(){
  var w=S.ui.week, box=$("list");
  $("banner").textContent="";
  if(DL[w]) $("banner").append(h("div",{class:"banner",text:t("Deload week. About 60% of the sets, lighter loads, 4 or more reps in reserve.")}));
  box.textContent="";
  if(S.ui.guide) box.append(guideCard());
  var items=itemsAt(S.ui.day,w);
  if(!items.length) box.append(h("p",{class:"hint",text:t("No exercises on this day yet. Tap Edit to add some.")}));
  items.forEach(function(ex,i){ box.append(card(ex,i,w)); });
  progress();
}
function valBtn(id,label,val,ph,onclick){
  var b=h("button",{class:"in c val",type:"button",id:id||null,"aria-label":label,onclick:onclick});
  setVal(b,val,ph); return b;
}
function setVal(b,val,ph){ b.textContent=""; if(val!=null&&val!=="") b.append(h("span",{text:String(val)})); else b.append(h("span",{class:"ph",text:ph!=null?String(ph):""})); }
function card(ex,idx,w){
  var e=entry(ex,w,false)||{kg:null,variant:"",sets:[]}, ref=lastRef(ex,w);
  var refKg=ref&&ref.e.kg!=null?ref.e.kg:null;
  var kg=valBtn("kg-"+ex.id,UL(),fmtU(e.kg),refKg!=null?fmtU(refKg):"0",function(){
    var cur=entry(ex,w,false); cur=cur&&cur.kg!=null?cur.kg:null;
    pickKg(ex.name,cur!=null?cur:refKg,function(v){ var en=entry(ex,w,true); en.kg=v; stamp(en); touch(); setVal(kg,fmtU(v),refKg!=null?fmtU(refKg):"0"); },{cells:[kg],orig:[cur]});
  });
  var vr=h("input",{class:"in v",type:"text",autocomplete:"off",id:"var-"+ex.id,value:e.variant||"",placeholder:ref&&ref.e.variant?ref.e.variant:t("e.g. DB"),
    oninput:function(){ var en=entry(ex,w,true); en.variant=vr.value.trim(); stamp(en); touch(); }});
  var use=ref&&ref.e.kg!=null?h("button",{class:"uselast",type:"button",text:"Use last: "+fmt(ref.e.kg)+" kg",onclick:function(){ kg.value=fmt(ref.e.kg); kg.dispatchEvent(new Event("input")); }}):null;
  var noteBtn=h("button",{class:"in notebtn"+(e.note?" has":""),type:"button",id:"note-"+ex.id,"aria-label":t("Notes for {0}",ex.name),
    onclick:function(){ openNote(ex,w,noteBtn); }},noteLabel(e.note,ref));
  var md=modeAt(w);
  var rows=[h("div",{class:"sr hd"+(md.rir?"":" norir")},h("span"),md.rir?null:h("span",{class:"lbl",text:ref?t("Week {0}",ref.week):t("Last week")}),h("span",{class:"lbl",text:t(ex.sec?"Sec.col":"Reps")}),md.rir?h("span",{class:"lbl",text:t("RIR")}):null,h("span",{class:"lbl",text:t("Done.col")}))];
  for(var i=0;i<ex.sets;i++) rows.push(setRow(ex,w,i,e.sets[i]||blankSet(),ref));
  var wline=null;
  if(ex.warm&&ex.warm.length){
    wline=h("div",{class:"wline"},h("span",{class:"lbl",text:t("Warm-up")}));
    ex.warm.forEach(function(wu,k){
      var en0=entry(ex,w,false), on=!!(en0&&en0.warm&&en0.warm[k]);
      var chip=h("button",{class:"wchip",type:"button","aria-pressed":String(on),"aria-label":t("Warm-up {0}",k+1)+": "+(wu.kg!=null?fmtU(wu.kg)+" kg":t("no weight"))+", "+t("{0} reps",wu.reps),
        text:(wu.kg!=null?fmtU(wu.kg)+" kg":"–")+" × "+wu.reps,onclick:function(){
          var en=entry(ex,w,true); en.warm=en.warm||[]; en.warm[k]=!en.warm[k]; stamp(en); touch();
          chip.setAttribute("aria-pressed",String(en.warm[k])); if(en.warm[k]){ unlockAudio(); swStart(ex,true); } }});
      wline.append(chip);
    });
  }
  return h("section",{class:"card","aria-label":ex.name,"data-ex":ex.id},
    h("div",{class:"ch"},h("span",{class:"num",text:String(idx+1)}),
      h("div",{class:"t"},h("h3",{text:ex.name}),h("div",{class:"meta"},h("b",{text:range(ex,w)})," · "+t("rest")+" "+mmss(ex.rest)+(ex.note?" · "+ex.note.split("\n")[0]:""))),
      h("button",{class:"edit",type:"button",text:t("Edit"),"aria-label":t("Edit {0}",ex.name),onclick:function(){ openEx({day:S.ui.day,week:w,item:clone(ex),isNew:false,
        onSave:function(d){ var it=clone(itemsAt(S.ui.day,w)); it[idx]=d; setDayItems(S.ui.day,w,it); renderAll(); },
        onRemove:function(){ var it=clone(itemsAt(S.ui.day,w)); it.splice(idx,1); setDayItems(S.ui.day,w,it); renderAll(); }}); }})),
    wline,
    h("div",{class:"kgrow"},h("div",{class:"fld"},h("span",{class:"lbl",text:UL()}),kg),h("div",{class:"fld"},h("label",{class:"lbl",for:"var-"+ex.id,text:t("Variant used")}),vr),
      h("div",{class:"fld"},h("label",{class:"lbl",for:"note-"+ex.id,text:t("Notes")}),noteBtn)),
    h("div",{class:"sets"},rows));
}
function setRow(ex,w,i,s,ref){
  var rs=ref&&ref.e.sets[i], txt="";
  if(rs&&(rs.reps!=null||rs.rir!=null)) txt=(rs.reps!=null?rs.reps:"–")+(rs.rir!=null?" @"+rs.rir:"");
  var useRir=modeAt(w).rir;
  var phReps=useRir&&rs&&rs.reps!=null?rs.reps:"", phRir=rs&&rs.rir!=null?rs.rir:"";
  function open(start){
    var en=entry(ex,w,false), cur=en&&en.sets[i]?en.sets[i]:blankSet();
    pickSet(ex,w,i,cur.reps!=null?cur.reps:(rs&&rs.reps!=null?rs.reps:null),cur.rir!=null?cur.rir:(rs&&rs.rir!=null?rs.rir:null),useRir,function(r,q){
      var e2=entry(ex,w,true); e2.sets[i].reps=r; if(useRir) e2.sets[i].rir=q; stamp(e2); touch();
      setVal(reps,r,phReps); if(useRir) setVal(rir,q,phRir);
    },{cells:useRir?[reps,rir]:[reps],ok:done,start:useRir?start:0,orig:useRir?[cur.reps,cur.rir]:[cur.reps]});
  }
  var reps=valBtn(null,t(ex.sec?"Set {0} seconds":"Set {0} reps",i+1),s.reps,phReps,function(){ open(0); });
  var rir=valBtn(null,t("Set {0} RIR",i+1),s.rir,phRir,function(){ open(1); });
  var done=h("button",{class:"done",type:"button","aria-pressed":String(!!s.done),"aria-label":t("Set {0} done",i+1),onclick:function(){
    var en=entry(ex,w,true), st=en.sets[i]; st.done=!st.done; st.t=st.done?new Date().toISOString():null; stamp(en);
    done.setAttribute("aria-pressed",String(st.done)); touch(); progress(); renderWeeksDots();
    if(st.done){ unlockAudio(); swStart(ex); }
  }},icon(I_CHECK));
  var md=modeAt(w);
  return h("div",{class:"sr"+(md.rir?"":" norir")},h("span",{class:"sn",text:String(i+1)}),md.rir?null:h("span",{class:"lastrep",text:rs&&rs.reps!=null?String(rs.reps):"–"}),reps,md.rir?rir:null,done);
}
function renderWeeksDots(){ var b=$("weeks").children, s=(blockOf(S.ui.week)-1)*BLOCK; for(var i=0;i<b.length;i++){ b[i].classList.toggle("has",weekDone(s+i+1)); } }
$("editDayBtn").addEventListener("click",function(){ openDay(); });

/* ---------- stopwatch (timestamps, survives sleep and app switching) ---------- */
var tick=null, actx=null;
function swState(){ return S.sw||{running:false,start:0,acc:0,id:null,name:"",target:0,hit:false}; }
function elapsed(sw){ return sw.acc+(sw.running?Date.now()-sw.start:0); }
function swDraw(){
  var sw=swState(), el=elapsed(sw)/1000, bar=$("sw");
  var timer=S.prefs.clock==="timer"&&sw.id&&sw.target;
  $("swTime").textContent=timer?(el<sw.target?mmss(sw.target-el):"+"+mmss(el-sw.target)):mmss(el);
  $("swName").textContent=sw.id?sw.name:t(S.prefs.clock==="timer"?"Rest timer":"Rest stopwatch");
  if(sw.id&&sw.target){
    var hit=el>=sw.target;
    bar.classList.toggle("hit",hit);
    $("swTgt").textContent=hit?t(timer?"Extra rest · next set":"Rest done · next set"):t(sw.warm?"Warm-up rest {0}":"Rest {0}",mmss(sw.target));
    $("swFill").style.transform="scaleX("+Math.min(1,el/sw.target)+")";
    if(hit&&!sw.hit&&sw.running){ sw.hit=true; S.sw=sw; persist(); beep(); }
  }else{ bar.classList.remove("hit"); $("swFill").style.transform="scaleX(0)"; $("swTgt").textContent=t(sw.running?"Running":"Tap ✓ on a set"); }
  bar.classList.toggle("run",!!sw.running); bar.classList.toggle("paused",!sw.running&&sw.acc>0);
  swButtons(sw);
}
/* rest bar buttons: words (Start, Pause, Resume, Reset) or icons, from Settings › Logging */
var SWB="";
function swButtons(sw){
  var icons=S.prefs.swIcons===true, lab=t(sw.running?"Pause":(sw.acc>0?"Resume":"Start")), k=(icons?"i":"w")+lab+LANG;
  if(k===SWB) return; SWB=k;
  var tg=$("swToggle"), rs=$("swReset");
  tg.classList.toggle("ic",icons); rs.classList.toggle("ic",icons);
  tg.setAttribute("aria-label",lab); rs.setAttribute("aria-label",t("Reset"));
  tg.textContent=""; rs.textContent="";
  if(icons){
    tg.append(svgEl(sw.running?"M7 5h3.5v14H7zM13.5 5H17v14h-3.5z":"M8 5v14l11-7z",""));
    rs.append(svgEl("M4.5 12a7.5 7.5 0 1 0 2.2-5.3|M4.5 4.5v4h4","st"));
  } else { tg.textContent=lab; rs.textContent=t("Reset"); }
}
function svgEl(d,cls){ var ns="http://www.w3.org/2000/svg", v=document.createElementNS(ns,"svg"); v.setAttribute("viewBox","0 0 24 24"); v.setAttribute("aria-hidden","true"); if(cls) v.setAttribute("class",cls);
  d.split("|").forEach(function(x){ var p=document.createElementNS(ns,"path"); p.setAttribute("d",x); v.append(p); }); return v; }
function swLoop(){ clearInterval(tick); tick=swState().running?setInterval(swDraw,250):null; fillLoop(); }
/* the progress line moves every frame, not in 1/4 s steps */
var fillRaf=0;
function fillLoop(){ cancelAnimationFrame(fillRaf);
  (function step(){ var sw=swState(); if(!sw.running||!sw.id||!sw.target) return;
    $("swFill").style.transform="scaleX("+Math.min(1,elapsed(sw)/1000/sw.target)+")";
    if(elapsed(sw)/1000<sw.target) fillRaf=requestAnimationFrame(step); })(); }
function swStart(ex,warm){ S.sw={running:true,start:Date.now(),acc:0,id:ex.id,name:ex.name,day:S.ui.day,week:S.ui.week,warm:!!warm,target:warm?(ex.wrest!=null?ex.wrest:ex.rest):ex.rest,hit:false}; persist(); swLoop(); swDraw(); }
$("swToggle").addEventListener("click",function(){ unlockAudio(); var sw=swState(); if(sw.running){ sw.acc=elapsed(sw); sw.running=false; } else { sw.start=Date.now(); sw.running=true; } S.sw=sw; persist(); swLoop(); swDraw(); });
/* tap the exercise name in the rest bar: bring that exercise up, its top line just tucked under the folded header */
function curCard(){
  var sw=swState(), cards=[].slice.call(document.querySelectorAll("#list section.card[data-ex]"));
  var c=sw.id&&cards.filter(function(x){ return x.dataset.ex===sw.id; })[0];
  if(!c) c=cards.filter(function(x){ return x.querySelector("button.done:not([aria-pressed=true])"); })[0]||cards[0];
  return c;
}
/* the day and week the rest clock belongs to: where the set was ticked, else the first day that has the exercise */
function swWhere(sw){
  if(!sw.id) return null;
  var has=function(d,w){ return meta(d)&&itemsAt(d,w).some(function(x){ return x.id===sw.id; }); };
  if(sw.day&&sw.week&&sw.week<=maxWeek()&&has(sw.day,sw.week)) return {day:sw.day,week:sw.week};
  var w=S.ui.week; if(has(S.ui.day,w)) return {day:S.ui.day,week:w};
  for(var i=0;i<DAYS.length;i++) if(has(DAYS[i].key,w)) return {day:DAYS[i].key,week:w};
  return null;
}
function goCurrent(){
  var at=swWhere(swState());
  if(at&&(at.day!==S.ui.day||at.week!==S.ui.week)){
    S.ui.day=at.day; S.ui.week=at.week; persist(); window.scrollTo(0,0); renderAll();
    requestAnimationFrame(function(){ requestAnimationFrame(goCurrent); }); return;
  }
  var c=curCard(); if(!c) return;
  if(HDR.p<0) hdrMeasure();
  var top=c.getBoundingClientRect().top+window.scrollY, y=Math.round(top-HDR.min+1);
  var room=document.documentElement.scrollHeight-window.innerHeight;
  if(y<=room){ window.scrollTo({top:Math.max(0,y),behavior:"smooth"}); return; }
  /* can't go that far: scroll to the bottom, then a short pull that springs back, so the tap clearly did something */
  var pull=Math.min(56,Math.max(24,(y-room)*0.35));
  if(window.scrollY<room-1) window.scrollTo({top:room,behavior:"smooth"});
  var last=-1, still=0, tries=0;
  (function wait(){ tries++; var sy=window.scrollY; if(Math.abs(sy-last)<0.5) still++; else still=0; last=sy;
    if(still<4&&tries<90){ requestAnimationFrame(wait); return; }
    var m=document.querySelector("main"); if(!m.animate) return;
    m.animate([{transform:"translateY(0)"},{transform:"translateY(-"+pull+"px)",offset:0.3,easing:"cubic-bezier(.2,.7,.3,1)"},{transform:"translateY(0)"}],{duration:560,easing:"cubic-bezier(.3,1.4,.5,1)"});
  })();
}
$("swInfo").addEventListener("click",goCurrent);
$("swInfo").addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); goCurrent(); } });
$("swReset").addEventListener("click",function(){ var sw=swState(); sw.running=false; sw.acc=0; sw.hit=false; S.sw=sw; persist(); swLoop(); swDraw(); });
document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="visible") swDraw(); });
/* sound: Web Audio. iOS mutes it on silent unless the page asks for the "playback" session, which also pauses music for a moment */
function audioType(tp){ try{ if(navigator.audioSession) navigator.audioSession.type=tp; }catch(e){} }
function unlockAudio(){ try{
  if(!actx){ var C=window.AudioContext||window.webkitAudioContext; if(!C) return; audioType("ambient"); actx=new C(); }
  if(actx.state!=="running") actx.resume();
  var b=actx.createBuffer(1,1,22050), src=actx.createBufferSource(); src.buffer=b; src.connect(actx.destination); src.start(0);
}catch(e){} }
var beepOff=0;
function beep(force){
  if(S.prefs.sound===false&&!force) return;
  try{ if(navigator.vibrate) navigator.vibrate([200,100,200]); }catch(e){}
  if(!actx) unlockAudio(); if(!actx) return;
  var vol=(S.prefs.vol!=null?S.prefs.vol:80)/100, loud=S.prefs.silent!==false;
  if(loud) audioType("playback");
  function play(){ try{ var t0=actx.currentTime+0.03;
    [0,0.2,0.4].forEach(function(t,k){ var o=actx.createOscillator(), g=actx.createGain(); o.type="sine"; o.frequency.value=k===2?1760:1320;
      g.gain.setValueAtTime(0.0001,t0+t); g.gain.exponentialRampToValueAtTime(Math.max(0.001,vol),t0+t+0.015); g.gain.exponentialRampToValueAtTime(0.0001,t0+t+(k===2?0.3:0.15));
      o.connect(g); g.connect(actx.destination); o.start(t0+t); o.stop(t0+t+(k===2?0.32:0.17)); });
  }catch(e){} }
  clearTimeout(beepOff);
  if(actx.state!=="running"){ var pr=actx.resume(); if(pr&&pr.then) pr.then(play,play); else play(); } else play();
  if(loud) beepOff=setTimeout(function(){ audioType("ambient"); },1200);
}
document.addEventListener("pointerdown",function first(){ unlockAudio(); document.removeEventListener("pointerdown",first,true); },true);


/* ---------- scroll-wheel picker (like the iPhone alarm) ---------- */
var ROW=40, PK=null;
function range1(a,b){ var r=[]; for(var i=a;i<=b;i++) r.push(i); return r; }
function wheel(label,items,val){
  var idx=0; items.forEach(function(it,k){ if(it.v===val) idx=k; });
  var sc=h("div",{class:"wheel",tabindex:"0",role:"listbox","aria-label":label||t("Decimal")});
  sc.append(h("div",{class:"wpad"}));
  var els=items.map(function(it,k){ var d=h("div",{class:"wi",role:"option",text:it.t,onclick:function(){ sc.scrollTo({top:k*ROW,behavior:"smooth"}); }}); sc.append(d); return d; });
  sc.append(h("div",{class:"wpad"}));
  var cur=-1;
  function idxNow(){ return Math.max(0,Math.min(items.length-1,Math.round(sc.scrollTop/ROW))); }
  function mark(){ var k=idxNow(); if(k===cur) return; if(cur>=0&&els[cur]) els[cur].classList.remove("on"); els[k].classList.add("on"); els[k].setAttribute("aria-selected","true"); cur=k; }
  var raf=0; sc.addEventListener("scroll",function(){ if(!raf) raf=requestAnimationFrame(function(){ raf=0; mark(); }); },{passive:true});
  sc.addEventListener("keydown",function(e){ var k=idxNow(); if(e.key==="ArrowDown"){ e.preventDefault(); sc.scrollTop=Math.min(items.length-1,k+1)*ROW; } if(e.key==="ArrowUp"){ e.preventDefault(); sc.scrollTop=Math.max(0,k-1)*ROW; } });
  return {el:h("div",{class:"wcol"},h("div",{class:"wlbl",text:label||""}),sc),
    show:function(){ sc.scrollTop=idx*ROW; mark(); },
    get:function(){ return items[idxNow()].v; }};
}
function openPicker(o){
  PK=o; $("pkTitle").textContent=o.title; $("pkSub").textContent=o.sub||"";
  var cols=$("pkCols"); cols.textContent=""; cols.hidden=false; $("pkTyped").hidden=true; $("pkTyped").textContent="";
  $("pkType").style.visibility=""; $("pkBg").classList.remove("typing");
  o.wheels=o.cols.map(function(c){ var w=wheel(c.label,c.items,c.val); cols.append(w.el); return w; });
  $("pkBg").classList.add("open"); document.body.style.overflow="hidden";
  o.wheels.forEach(function(w){ w.show(); });
  if(o.startTyped) typeMode();
}
function typeMode(){
  var o=PK; o.typed=true; $("pkCols").hidden=true; $("pkType").style.visibility="hidden"; $("pkBg").classList.add("typing");
  var box=$("pkTyped"); box.textContent=""; box.hidden=false;
  o.inputs=o.fields.map(function(f){ var inp=h("input",{class:"in c",type:"text",inputmode:f.decimal?"decimal":"numeric",autocomplete:"off","aria-label":f.label,value:f.val!=null?fmt(f.val):""});
    box.append(h("label",{class:"fld"},h("span",{class:"lbl",text:f.label}),inp)); return inp; });
  if(o.inputs[0]){ o.inputs[0].focus(); o.inputs[0].select(); }
}
function closePicker(save){
  var o=PK; if(!o) return;
  if(save){
    if(o.typed) o.done.apply(null,o.inputs.map(function(inp,k){ return num(inp.value,!o.fields[k].decimal); }));
    else o.done.apply(null,o.read(o.wheels.map(function(w){ return w.get(); })));
  }
  $("pkBg").classList.remove("open","typing"); if(!stack.length) document.body.style.overflow=""; PK=null;
}
$("pkType").addEventListener("click",typeMode);
$("pkDone").addEventListener("click",function(){ closePicker(true); });
$("pkBg").addEventListener("click",function(e){ if(e.target===$("pkBg")) closePicker(false); });
var DASH={v:null,t:"–"};
function pickSet(ex,w,i,reps,rir,useRir,done,anchors){
  var top=target(ex), maxR=Math.max(top,reps||0);
  var RL=t(ex.sec?"Seconds":"Reps"), list=ex.sec?SECS.concat(maxR>200?[maxR]:[]):range1(1,maxR);
  if(ex.sec&&reps!=null&&list.indexOf(reps)<0){ list=list.concat([reps]).sort(function(a,b){ return a-b; }); }
  var cols=[{label:RL,items:[DASH].concat(list.map(function(n){return {v:n,t:String(n)}})),val:reps!=null?reps:top}];
  var fields=[{label:RL,val:reps}];
  if(useRir){ cols.push({label:t("RIR"),items:[DASH].concat(range1(0,Math.max(10,rir||0)).map(function(n){return {v:n,t:String(n)}})),val:rir!=null?rir:2}); fields.push({label:t("RIR"),val:rir}); }
  var o={title:t("Set {0}",i+1),sub:ex.name,cols:cols,fields:fields,read:function(v){ return v; },done:done};
  if(anchors) inlinePick(o,anchors); else openPicker(o);
}
function pickKg(name,kg,done,anchors){
  var whole=kg!=null?Math.floor(kg):20, half=kg!=null&&kg-Math.floor(kg)>=0.5?0.5:0;
  var odd=kg!=null&&Math.abs(kg*2-Math.round(kg*2))>1e-9;
  var o=({title:UL(),sub:name,
    cols:[{label:UL(),items:[DASH].concat(range1(0,Math.max(unit()==="lb"?660:300,whole)).map(function(n){return {v:n,t:String(n)}})),val:whole},
          {label:"",items:[{v:0,t:DEC+"0"},{v:0.5,t:DEC+"5"}],val:half}],
    fields:[{label:UL(),val:kg,decimal:true}],isKg:true,startTyped:odd,
    read:function(v){ return [v[0]==null?null:v[0]+v[1]]; },done:done});
  o.startTyped=odd;
  if(anchors) inlinePick(o,anchors); else openPicker(o);
}


/* ---------- inline wheels: open right over the boxes, page blurred behind ---------- */
var IP=null;
function fitRow(cell,half,reserve){
  var r=cell.getBoundingClientRect(), mid=r.top+r.height/2, view=cell.closest(".view");
  var bar=view&&view.querySelector(".vtop,.navbar"), top=view?(bar?bar.getBoundingClientRect().bottom:70)+8:($("hdr").getBoundingClientRect().bottom||0)+8, bot=window.innerHeight-reserve, need=0;
  if(mid-half<top) need=(mid-half)-top; else if(mid+half>bot) need=(mid+half)-bot;
  if(need){ if(view) view.scrollTop+=need; else { window.scrollBy(0,need); hdrUpdate(); } }
  return cell.getBoundingClientRect();
}
function holeLayer(wrap,L,R,hT,hB){
  var vw=window.innerWidth, vh=window.innerHeight;
  [[0,0,vw,hT],[0,hB,vw,vh-hB],[0,hT,L,hB-hT],[R,hT,vw-R,hB-hT]].forEach(function(b){
    wrap.append(h("div",{class:"ipk-blur",style:"left:"+b[0]+"px;top:"+b[1]+"px;width:"+b[2]+"px;height:"+b[3]+"px"})); });
}
function inlinePick(o,a){
  o.anchors=a; o.cells=a.cells;
  o.saved=a.cells.map(function(c){ return [].slice.call(c.childNodes).map(function(n){ return n.cloneNode(true); }); });
  IP=o; $("ipk").classList.add("open"); document.body.style.overflow="hidden";
  if(o.startTyped){ typeInline(o,o.fields.map(function(f){ return f.val; })); return; }
  var r=fitRow(a.cells[0],100,(a.cells[0].closest(".view")?16:$("sw").getBoundingClientRect().height+8)+(a.below?62:0)), mid=r.top+r.height/2;
  var wrap=$("ipkWrap"); wrap.textContent=""; $("ipk").classList.remove("typing");
  var rects=a.cells.map(function(c){ return c.getBoundingClientRect(); });
  if(o.cols.length>rects.length){ var last=rects[rects.length-1]; rects.push({left:last.right+6,width:58,right:last.right+64}); }
  var L=rects[0].left, R=rects[rects.length-1].left+rects[rects.length-1].width, hT=r.top, hB=r.bottom;
  holeLayer(wrap,L-4,R+4,hT,hB);
  wrap.append(h("div",{class:"ipk-panel up",style:"left:"+(L-6)+"px;width:"+(R-L+12)+"px;top:"+(mid-100)+"px;height:"+(hT-(mid-100))+"px"}));
  wrap.append(h("div",{class:"ipk-panel dn",style:"left:"+(L-6)+"px;width:"+(R-L+12)+"px;top:"+hB+"px;height:"+(mid+100-hB)+"px"}));
  wrap.append(h("div",{class:"ipk-bar",style:"left:"+(L-4)+"px;width:"+(R-L+8)+"px;top:"+hT+"px;height:"+(hB-hT)+"px"}));
  a.cells.forEach(function(c){ c.classList.add("picking"); });
  o.wheels=o.cols.map(function(c,k){
    var w=wheel("",c.items,c.val); w.el.classList.add("ipk-col");
    w.el.style.cssText="left:"+rects[k].left+"px;width:"+rects[k].width+"px;top:"+(mid-100-22)+"px";
    wrap.append(w.el); return w;
  });
  if(a.below){
    var bw=Math.min(120,(R-L-12)/2), by=mid+100+12;
    wrap.append(h("button",{class:"ipk-type below",type:"button",text:t("Type"),style:"left:"+L+"px;width:"+bw+"px;top:"+by+"px",onclick:function(){
      typeInline(o,o.read(o.wheels.map(function(w){ return w.get(); }))); }}));
    wrap.append(h("button",{class:"ipk-ok below",type:"button",text:t("OK"),style:"left:"+(R-bw)+"px;width:"+bw+"px;top:"+by+"px",onclick:function(){ inlineClose(true); }}));
    o.mode="wheel"; o.wheels.forEach(function(w){ w.show(); }); return;
  }
  var bx=a.ok?a.ok.getBoundingClientRect():{left:R+12,width:52};
  var okL=Math.min(window.innerWidth-60,bx.left), okW=Math.max(52,bx.width);
  wrap.append(h("button",{class:"ipk-ok",type:"button",text:t("OK"),style:"left:"+okL+"px;width:"+okW+"px;top:"+(mid-23)+"px",onclick:function(){ inlineClose(true); }}));
  wrap.append(h("button",{class:"ipk-type",type:"button",text:t("Type"),style:"left:"+okL+"px;width:"+okW+"px;top:"+(mid+30)+"px",onclick:function(){
    typeInline(o,o.read(o.wheels.map(function(w){ return w.get(); }))); }}));
  o.mode="wheel"; o.wheels.forEach(function(w){ w.show(); });
}
/* keypad, a quarter of the screen, digits only */
function typeInline(o,vals){
  var a=o.anchors, wrap=$("ipkWrap"); wrap.textContent=""; o.mode="type"; $("ipk").classList.add("typing");
  o.buf=vals.map(function(v){ return v==null?"":fmt(v); }); o.fresh=vals.map(function(){ return true; });
  o.act=Math.min(a.start||0,vals.length-1); o.val=(a.orig||vals).slice(); o.committed=false;
  var kp=h("div",{class:"kp"});
  var lbl=h("b",{class:"kp-l"});
  kp.append(h("div",{class:"kp-top"},h("button",{class:"navbtn",type:"button",text:t("Cancel"),onclick:function(){ inlineClose(false); }}),lbl,
    o.doneBtn=h("button",{class:"navbtn strong",type:"button",text:t("Done"),onclick:function(){ next(); }})));
  var grid=h("div",{class:"kp-grid"});
  ["1","2","3","4","5","6","7","8","9",".","0","del"].forEach(function(k){
    var b=h("button",{class:"kp-k"+(k==="del"?" del":""),type:"button","aria-label":k==="del"?t("Delete"):k==="."?t("Decimal point"):k,onclick:function(){ key(k); }});
    if(k==="del") b.append(icon("M21 5H9l-6 7 6 7h12z|M17 9l-6 6|M11 9l6 6")); else b.textContent=k==="."?DEC:k;
    if(k===".") o.dotKey=b;
    grid.append(b);
  });
  kp.append(grid); wrap.append(kp);
  var kh=kp.getBoundingClientRect().height;
  var r=fitRow(a.cells[0],30,kh+12);
  var rects=a.cells.map(function(c){ return c.getBoundingClientRect(); });
  var L=rects[0].left, R=rects[rects.length-1].right;
  holeLayer(wrap,L-4,R+4,r.top-4,r.bottom+4);
  wrap.append(kp); // keep keypad above the blur
  a.cells.forEach(function(c,k){ c.classList.remove("picking"); c.classList.add("typing");
    var x=rects[k]; wrap.append(h("div",{class:"ipk-hit",style:"left:"+x.left+"px;top:"+x.top+"px;width:"+x.width+"px;height:"+x.height+"px",onclick:function(){ if(k===o.act) return; commit(); o.act=k; o.fresh[k]=true; draw(); }})); });
  function commit(){ o.val[o.act]=num(o.buf[o.act],!o.fields[o.act].decimal); o.committed=true; }
  function next(){ commit(); if(o.act<o.fields.length-1){ o.act++; o.fresh[o.act]=true; draw(); } else inlineClose(true); }
  o.next=next;
  function draw(){
    a.cells.forEach(function(c,k){ c.textContent=""; c.append(h("span",{class:"kv",text:o.buf[k].replace(".",DEC)})); c.classList.toggle("active",k===o.act); });
    lbl.textContent=(o.isKg?UL():o.title+" · "+o.fields[o.act].label);
    o.dotKey.disabled=!o.fields[o.act].decimal;
    o.doneBtn.textContent=t(o.act<o.fields.length-1?"Next":"Done");
  }
  function key(k){
    var i=o.act, f=o.fields[i], b=o.fresh[i]?"":o.buf[i]; o.fresh[i]=false;
    if(k==="del") b=(o.buf[i]||"").slice(0,-1);
    else if(k==="."){ if(!f.decimal||b.indexOf(".")>=0) return; b=(b||"0")+"."; }
    else if(b.replace(".","").length<(f.decimal?5:3)) b=(b==="0"?"":b)+k;
    o.buf[i]=b; draw();
  }
  o.key=key; draw();
}
function inlineClose(save){
  var o=IP; if(!o) return; IP=null;
  (o.cells||[]).forEach(function(c){ c.classList.remove("picking","typing","active"); });
  if(save){
    if(o.mode==="type"){ o.val[o.act]=num(o.buf[o.act],!o.fields[o.act].decimal); o.done.apply(null,o.val); }
    else o.done.apply(null,o.read(o.wheels.map(function(w){ return w.get(); })));
  } else if(o.mode==="type"&&o.committed) o.done.apply(null,o.val);   // keep fields already confirmed with Next
  else (o.cells||[]).forEach(function(c,k){ c.textContent=""; o.saved[k].forEach(function(n){ c.append(n); }); });
  $("ipk").classList.remove("open","typing"); $("ipkWrap").textContent=""; if(!stack.length) document.body.style.overflow="";
}
$("ipk").addEventListener("click",function(e){ var t=e.target; if(t===$("ipk")||t===$("ipkWrap")||t.classList.contains("ipk-blur")||t.classList.contains("ipk-panel")) inlineClose(true); });
$("ipk").addEventListener("touchmove",function(e){ if(!e.target.closest(".wheel")) e.preventDefault(); },{passive:false});
document.addEventListener("keydown",function(e){ if(IP&&IP.mode==="type"){ if(/^[0-9]$/.test(e.key)) IP.key(e.key); else if(e.key==="."||e.key===",") IP.key("."); else if(e.key==="Backspace") IP.key("del"); else if(e.key==="Enter") IP.next(); } });

/* ---------- views ---------- */
var stack=[];
function openView(id){ var v=$(id); v.classList.add("open"); v.scrollTop=0; if(id==="setView") $("setBar").parentNode.style.setProperty("--q","0"); v.style.transform=""; stack=stack.filter(function(x){ return x!==id; }); stack.push(id); v.style.zIndex=String(50+stack.length); document.body.style.overflow="hidden"; fitTitles(v); if(id==="colorView") fitColorNames(); }
/* titles shrink a little to stay on one line in longer languages, then wrap if they still don't fit */
function fitOne(el,max,min){ el.style.fontSize=""; var lh=parseFloat(getComputedStyle(el).lineHeight)||max*1.1, sz=max;
  while(el.scrollHeight>lh*1.35&&sz>min){ sz--; el.style.fontSize=sz+"px"; lh=parseFloat(getComputedStyle(el).lineHeight)||sz*1.1; } }
function fitTitles(root){ setTimeout(function(){
  Array.prototype.forEach.call((root||document).querySelectorAll(".vtop h2,.ltitle,.lcname"),function(el){
    if(!el.offsetWidth) return; var c=el.classList;
    fitOne(el,c.contains("ltitle")?34:c.contains("lcname")?30:24,c.contains("ltitle")?24:c.contains("lcname")?22:17); }); },0); }
function closeView(id){ $(id).classList.remove("open"); stack=stack.filter(function(x){return x!==id}); if(!stack.length) document.body.style.overflow=""; }

/* ---------- drag a page to the right to go back, the page below shows as it slides ---------- */
var BACKBTN={setView:"setDone",dayView:"daySave",exView:"exSave"}, BK=null, bkEat=false;
function backBtn(id){ var v=$(id); return BACKBTN[id]?$(BACKBTN[id]):v.querySelector(".navbar button,.vtop button"); }
function hScroll(el,stop){ for(var e=el;e&&e!==stop;e=e.parentElement){ if(e.scrollWidth>e.clientWidth+2){ var o=getComputedStyle(e).overflowX; if(o==="auto"||o==="scroll") return true; } } return false; }
function bkUnder(){ return stack.length>1?$(stack[stack.length-2]):null; }
function bkSet(v,under,x,anim){ var W=window.innerWidth, tr=anim?"transform .26s cubic-bezier(.2,.8,.2,1)":"none";
  v.style.transition=tr; v.style.transform=x>0?"translate3d("+x+"px,0,0)":"";
  if(under){ under.style.transition=tr; under.style.transform=x>0&&x<W?"translate3d("+(-(W-x)*0.28)+"px,0,0)":""; } }
document.addEventListener("pointerdown",function(e){
  BK=null; if(!stack.length||IP||e.button) return;
  var id=stack[stack.length-1], v=$(id); if(!v.contains(e.target)) return;
  if(OPENROW||$("asBg").classList.contains("open")) return;
  if(e.target.closest("input,textarea,select,.seg,.handle,.wheel,[contenteditable]")||hScroll(e.target,v)) return;
  BK={id:id,v:v,x:e.clientX,y:e.clientY,pid:e.pointerId,drag:false,lx:e.clientX,lt:Date.now(),vx:0};
},true);
document.addEventListener("pointermove",function(e){
  if(!BK||e.pointerId!==BK.pid||SWIPING) return;
  var dx=e.clientX-BK.x, dy=e.clientY-BK.y;
  if(!BK.drag){
    if(Math.abs(dx)<10&&Math.abs(dy)<10) return;
    if(dx<=0||Math.abs(dy)*1.2>Math.abs(dx)){ BK=null; return; }
    BK.drag=true; BK.under=bkUnder(); BK.v.classList.add("bk");
    var ae=document.activeElement; if(ae&&ae.blur&&BK.v.contains(ae)) ae.blur();
  }
  var now=Date.now(); if(now>BK.lt){ BK.vx=(e.clientX-BK.lx)/(now-BK.lt); BK.lx=e.clientX; BK.lt=now; }
  BK.dx=Math.max(0,dx); e.preventDefault();
  if(!BK.raf){ var b=BK; b.raf=requestAnimationFrame(function(){ b.raf=0; if(BK===b) bkSet(b.v,b.under,b.dx,false); }); }
},{passive:false});
function bkEnd(e){
  if(!BK||(e&&e.pointerId!==BK.pid)) return; var b=BK; BK=null; if(!b.drag) return;
  bkEat=true; setTimeout(function(){ bkEat=false; },80);
  var W=window.innerWidth, x=Math.max(0,(e?e.clientX:b.x)-b.x), go=e&&e.type==="pointerup"&&(x>W*0.33||(b.vx>0.45&&x>30));
  if(!go){ bkSet(b.v,b.under,0,true); setTimeout(function(){ b.v.classList.remove("bk"); },280); return; }
  bkSet(b.v,b.under,W,true);
  setTimeout(function(){
    var btn=backBtn(b.id); if(btn) btn.click();
    if(b.v.classList.contains("open")){ bkSet(b.v,b.under,0,true); setTimeout(function(){ b.v.classList.remove("bk"); },280); return; }   // stayed open (e.g. a name is missing)
    b.v.style.transition="none"; b.v.style.transform=""; b.v.classList.remove("bk");
    if(b.under){ b.under.style.transition="none"; b.under.style.transform=""; }
  },250);
}
document.addEventListener("pointerup",bkEnd,true); document.addEventListener("pointercancel",bkEnd,true);
document.addEventListener("click",function(e){ if(bkEat){ e.preventDefault(); e.stopPropagation(); } },true);

/* edit exercise */
function growNote(){ var a=$("exNote"); a.style.height="auto"; a.style.height=(a.scrollHeight+2)+"px"; }
$("exNote").addEventListener("input",growNote);
var EX=null, armed=null;
function openEx(o){
  EX=o; var it=o.item;
  $("exViewTitle").textContent=t(o.isNew?"Add exercise":"Edit exercise");
  $("exName").value=it.name||""; $("exNote").value=it.note||""; setTimeout(growNote,0); $("exErr").textContent="";
  $("exRemove").hidden=o.isNew; $("exRemove").textContent=t("Remove from {0}",dname(o.day)); disarm();
  $("exNoteWeek").textContent=o.week>1?t("Changes apply from Week {0} on. Weeks 1–{1} keep the setup you trained with.",o.week,o.week-1):t("Changes apply to every week.");
  exDraw(); openView("exView"); if(o.isNew) setTimeout(function(){ $("exName").focus(); },50);
}
var SECS=range1(1,40).map(function(n){ return n*5; });
function numItems(a){ return a.map(function(n){ return {v:n,t:String(n)}; }); }
function near(list,v){ var b=list[0]; list.forEach(function(x){ if(Math.abs(x-v)<Math.abs(b-v)) b=x; }); return b; }
function exDraw(){ var it=EX.item, md=modeAt(EX.week); wuDraw(); if(it.reps==null) it.reps=it.max; $("gReps").hidden=!it.fixed; $("gRange").hidden=!!it.fixed;
  Array.prototype.forEach.call(document.querySelectorAll("#exRepMode button"),function(b){ b.setAttribute("aria-checked",String((b.dataset.v==="fixed")===!!it.fixed)); });
  Array.prototype.forEach.call(document.querySelectorAll("#exKind button"),function(b){ b.setAttribute("aria-checked",String((b.dataset.v==="sec")===!!it.sec)); b.textContent=t(b.dataset.v==="sec"?"Seconds":"Reps.seg"); });
  setVal($("vSets"),it.sets); setVal($("vRestM"),Math.floor(it.rest/60)); setVal($("vRestS"),pad2(it.rest%60));
  setVal($("vReps"),it.reps); setVal($("vMin"),it.min); setVal($("vMax"),it.max);
  var u=it.sec?"Seconds":"Reps";
  $("exRows").textContent=t(md.rir?(it.sets===1?"1 set = 1 row to log "+u+" and RIR":"{0} sets = {0} rows to log "+u+" and RIR"):(it.sets===1?"1 set = 1 row to log "+u:"{0} sets = {0} rows to log "+u),it.sets); }
function pad2(n){ return (n<10?"0":"")+n; }
/* one picker over one or more boxes; wide pairs put OK and Type under the wheels */
function exPick(title,cells,cols,done,below){
  var vals=cols.map(function(c){ return c.val; });
  inlinePick({title:title,sub:EX.item.name||"",cols:cols,fields:cols.map(function(c,k){ return {label:c.label,val:vals[k]}; }),read:function(v){ return v; },done:function(){ done.apply(null,arguments); exDraw(); }},
    {cells:cells,orig:vals,below:below});
}
var RESTM=range1(0,10), RESTS=[0,15,30,45];
function restCols(sec){ return [{label:t("min"),items:numItems(RESTM),val:Math.floor(sec/60)},{label:t("s"),items:RESTS.map(function(n){ return {v:n,t:pad2(n)}; }),val:near(RESTS,sec%60)}]; }
function restOf(m,s){ var v=(m||0)*60+(s||0); return Math.min(600,Math.max(15,Math.round(v/15)*15)); }
function pickSetsRest(){ var it=EX.item;
  exPick(t("Sets")+" · "+t("Rest"),[$("vSets"),$("vRestM"),$("vRestS")],[{label:t("Sets"),items:numItems(range1(1,10)),val:it.sets}].concat(restCols(it.rest)),
    function(n,m,sx){ if(n!=null) it.sets=Math.min(10,Math.max(1,n)); it.rest=restOf(m,sx); },true); }
$("vSets").addEventListener("click",pickSetsRest); $("vRestM").addEventListener("click",pickSetsRest); $("vRestS").addEventListener("click",pickSetsRest);
function countList(top){ return EX.item.sec?SECS:range1(1,top); }
function fixCount(v,top){ if(v==null) return null; return EX.item.sec?near(SECS,v):Math.min(top,Math.max(1,v)); }
function pickRange(){ var it=EX.item, lo=countList(50), hi=countList(60), lbl=t(it.sec?"Seconds":"Reps");
  exPick(lbl,[$("vMin"),$("vMax")],[{label:t("From"),items:numItems(lo),val:near(lo,it.min)},{label:t("To"),items:numItems(hi),val:near(hi,it.max)}],
    function(a,b){ if(a!=null) it.min=fixCount(a,50); if(b!=null) it.max=fixCount(b,60); if(it.max<it.min){ var x=it.max; it.max=it.min; it.min=x; } },true); }
$("vMin").addEventListener("click",pickRange); $("vMax").addEventListener("click",pickRange);
$("vReps").addEventListener("click",function(){ var it=EX.item, l=countList(60);
  exPick(t(it.sec?"Seconds":"Reps"),[$("vReps")],[{label:t("Every set"),items:numItems(l),val:near(l,it.reps)}],function(v){ if(v!=null) it.reps=fixCount(v,60); },false); });
Array.prototype.forEach.call(document.querySelectorAll("#exRepMode button"),function(b){ b.addEventListener("click",function(){ var it=EX.item; it.fixed=b.dataset.v==="fixed"; if(it.fixed&&it.reps==null) it.reps=it.max; exDraw(); }); });
Array.prototype.forEach.call(document.querySelectorAll("#exKind button"),function(b){ b.addEventListener("click",function(){
  var it=EX.item, sec=b.dataset.v==="sec"; if(!!it.sec===sec) return;
  EX.stash=EX.stash||{}; EX.stash[it.sec?"sec":"reps"]={min:it.min,max:it.max,reps:it.reps};
  var back=EX.stash[sec?"sec":"reps"]||(sec?{min:30,max:45,reps:30}:{min:8,max:12,reps:10});
  it.sec=sec; it.min=back.min; it.max=back.max; it.reps=back.reps; exDraw(); }); });

/* warm-up plan in Edit exercise */
function pickReps(cell,val,done){
  var cols=[{label:"",items:range1(1,30).map(function(n){ return {v:n,t:String(n)}; }),val:val||10}];
  inlinePick({title:t("Reps"),sub:t("Warm-up"),cols:cols,fields:[{label:t("Reps"),val:val}],read:function(v){ return v; },done:done},{cells:[cell],orig:[val]});
}
function wuDraw(){
  var it=EX.item, box=$("wuList"); box.textContent=""; it.warm=it.warm||[];
  it.warm.forEach(function(wu,k){
    var kgB=valBtn(null,t("Warm-up {0} kg",k+1),wu.kg!=null?fmtU(wu.kg):null,"–",function(){
      pickKg(t("Warm-up {0}",k+1),wu.kg,function(v){ wu.kg=v; wuDraw(); },{cells:[kgB],orig:[wu.kg]}); });
    var rB=valBtn(null,t("Warm-up {0} reps",k+1),wu.reps,"",function(){ pickReps(rB,wu.reps,function(v){ if(v!=null) wu.reps=v; wuDraw(); }); });
    box.append(h("div",{class:"wurow"},h("span",{class:"sn",text:"W"+(k+1)}),
      h("div",{class:"fld"},k===0?h("span",{class:"lbl",text:UL()}):null,kgB),
      h("div",{class:"fld"},k===0?h("span",{class:"lbl",text:t("Reps")}):null,rB),
      h("button",{class:"wu-x",type:"button","aria-label":t("Remove warm-up {0}",k+1),text:"×",onclick:function(){ it.warm.splice(k,1); wuDraw(); }})));
  });
  $("wuAdd").hidden=it.warm.length>=5; $("wuRest").hidden=!it.warm.length;
  var same=it.wrest==null; $("wuSame").checked=same; $("wuStp").classList.toggle("off",same);
  var wr=same?it.rest:it.wrest; setVal($("vWRestM"),Math.floor(wr/60)); setVal($("vWRestS"),pad2(wr%60));
}
$("wuAdd").addEventListener("click",function(){
  var it=EX.item, last=it.warm[it.warm.length-1];
  it.warm.push(last?{kg:last.kg!=null?last.kg+5:null,reps:Math.max(1,Math.round(last.reps/2))}:{kg:10,reps:15});
  if(it.warm.length===1&&it.wrest==null) it.wrest=45;
  wuDraw();
});
$("wuSame").addEventListener("change",function(){ var it=EX.item; it.wrest=this.checked?null:45; wuDraw(); });
function pickWRest(){ var it=EX.item; if(it.wrest==null) return;
  exPick(t("Warm-up rest"),[$("vWRestM"),$("vWRestS")],restCols(it.wrest),function(m,sx){ it.wrest=restOf(m,sx); },false); }
$("vWRestM").addEventListener("click",pickWRest); $("vWRestS").addEventListener("click",pickWRest);

$("exCancel").addEventListener("click",function(){ closeView("exView"); });
$("exSave").addEventListener("click",function(){
  var it=EX.item; it.name=$("exName").value.trim(); it.note=$("exNote").value.trim();
  if(!it.name){ $("exErr").textContent=t("Give the exercise a name."); $("exName").focus(); return; }
  closeView("exView"); EX.onSave(it); toast(t(EX.isNew?"Exercise added":"Saved"));
});
function disarm(){ clearTimeout(armed); armed=null; $("exRemove").textContent=EX?t("Remove from {0}",dname(EX.day)):t("Remove"); }
$("exRemove").addEventListener("click",function(){
  if(!armed){ $("exRemove").textContent=t("Tap again to remove"); armed=setTimeout(disarm,4000); return; }
  disarm(); closeView("exView"); EX.onRemove(); toast(t("Exercise removed"));
});

/* edit day, with drag to reorder */
var DAYDRAFT=null;
function newId(){ return "x"+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function openDay(){
  DAYDRAFT=clone(itemsAt(S.ui.day,S.ui.week));
  $("dayViewTitle").textContent=t("Edit {0}",dname(S.ui.day));
  $("dayHint").textContent=t("Tap an exercise to change it. Drag the handle to reorder.")+(S.ui.week>1?" "+t("Applies from Week {0} on.",S.ui.week):"");
  drawDay(); openView("dayView");
}
function drawDay(){
  var box=$("dayList"); box.textContent="";
  DAYDRAFT.forEach(function(ex,i){
    var grip=h("span",{class:"handle","aria-label":t("Drag to reorder {0}",ex.name),role:"button",tabindex:"0"},icon(I_GRIP));
    var row=h("div",{class:"li"},grip,h("span",{class:"num",text:String(i+1)}),
      h("button",{class:"t",type:"button",onclick:function(){ openEx({day:S.ui.day,week:S.ui.week,item:clone(ex),isNew:false,
        onSave:function(d){ DAYDRAFT[i]=d; drawDay(); }, onRemove:function(){ DAYDRAFT.splice(i,1); drawDay(); }}); }},
        h("b",{text:ex.name}),h("span",{text:range(ex)+" · "+mmss(ex.rest)})));
    grip.addEventListener("keydown",function(e){ if(e.key==="ArrowUp"&&i>0){ e.preventDefault(); move(i,i-1); } if(e.key==="ArrowDown"&&i<DAYDRAFT.length-1){ e.preventDefault(); move(i,i+1); } });
    row.append(chev());
    dragify(grip,row,i);
    box.append(swipeRow(row,t("Remove {0}",ex.name),function(done){
      actionSheet(ex.name,[{label:t("Remove exercise"),danger:true,run:function(){ DAYDRAFT.splice(i,1); drawDay(); }}]); done(); }));
  });
}
function move(a,b){ var x=DAYDRAFT.splice(a,1)[0]; DAYDRAFT.splice(b,0,x); drawDay(); var g=$("dayList").children[b]; if(g) g.querySelector(".handle").focus(); }
function dragify(grip,row,from){ reorder(grip,row,from,$("dayList"),$("dayView"),function(a,b){ if(b!==a){ var x=DAYDRAFT.splice(a,1)[0]; DAYDRAFT.splice(b,0,x); } drawDay(); }); }
$("dayAdd").addEventListener("click",libOpen);

/* ---------- dictate exercises into the day being edited ---------- */
var DICT=[];
var DEX={en:"Chest press 3 sets of 12 to 15, rest 2 minutes. Next, lat pulldown 4 by 10.",
  it:"Chest press 3 serie da 12 a 15, recupero 2 minuti. Poi lat machine 4 per 10.",
  es:"Press de pecho 3 series de 12 a 15, descanso 2 minutos. Luego jalón al pecho 4 por 10.",
  de:"Brustpresse 3 Sätze à 12 bis 15, Pause 2 Minuten. Dann Latzug 4 mal 10."};
$("dayDictate").addEventListener("click",function(){
  $("dictText").value=""; $("dictExample").textContent=t("For example:")+" “"+(DEX[LANG]||DEX.en)+"”";
  dictDraw(); openView("dictView"); $("dictText").focus();
});
$("dictText").addEventListener("input",dictDraw);
function dictDraw(){
  DICT=Dictation.parse($("dictText").value);
  var box=$("dictList"); box.textContent="";
  var named=DICT.filter(function(x){ return x.name; }).length;
  DICT.forEach(function(x,i){
    var reps=x.min===x.max?String(x.min):x.min+"–"+x.max;
    var bits=[h("b",{class:x.guess.sets||x.guess.reps?"guess":null,text:x.sets+" × "+reps}),
      " · ",h("span",{class:x.guess.rest?"guess":null,text:t("rest")+" "+mmss(x.rest!=null?x.rest:90)})];
    box.append(h("div",{class:"drow"},h("span",{class:"num",text:String(i+1)}),
      h("div",{class:"t"},h("b",{class:x.name?null:"miss",text:x.name||t("Name missing")}),h("div",{class:"meta"},bits))));
  });
  if(!DICT.length) box.append(h("p",{class:"hint",text:t("Exercises appear here as you speak.")}));
  var guess=DICT.some(function(x){ return x.guess.sets||x.guess.reps||x.guess.rest; });
  $("dictCount").textContent=guess?t("Grey values weren't heard, so defaults are used. Fix them in the text, or edit later."):"";
  var ok=DICT.length&&named===DICT.length;
  $("dictAdd").disabled=!ok;
  $("dictAdd").textContent=!DICT.length?t("Add exercises"):!ok?t("Say a name for each exercise"):DICT.length===1?t("Add 1 exercise"):t("Add {0} exercises",DICT.length);
}
$("dictAdd").addEventListener("click",function(){
  if(!DICT.length) return;
  DICT.forEach(function(x){ var it={id:newId(),name:x.name,note:"",sets:x.sets,min:x.min,max:x.max,rest:x.rest!=null?x.rest:90};
    if(x.min===x.max){ it.reps=x.max; it.fixed=true; } DAYDRAFT.push(it); });
  var n=DICT.length; closeView("dictView"); drawDay(); toast(n===1?t("1 exercise added"):t("{0} exercises added",n));
});
$("dictCancel").addEventListener("click",function(){ closeView("dictView"); });

$("dayCancel").addEventListener("click",function(){ closeView("dayView"); });
$("daySave").addEventListener("click",function(){ setDayItems(S.ui.day,S.ui.week,DAYDRAFT); closeView("dayView"); renderAll(); toast(t("Day saved")); });


/* ---------- programs: each keeps its own days, versions, logs, switches and blocks ---------- */
var PK=["dayMeta","programs","logs","modes","blocks"];
function plan(id){ return (S.plans||[]).filter(function(p){return p.id===id})[0]; }
function pname(p){ return p.name||t("My program"); }
function pdata(p){ return p.id===S.cur?{dayMeta:S.dayMeta,programs:S.programs,logs:S.logs,modes:S.modes,blocks:S.blocks,week:S.ui.week}:p; }
function switchPlan(id){
  if(id===S.cur||!plan(id)) return;
  var cur=plan(S.cur), nx=plan(id);
  PK.forEach(function(k){ cur[k]=S[k]; }); cur.day=S.ui.day; cur.week=S.ui.week;
  PK.forEach(function(k){ S[k]=nx[k]; delete nx[k]; }); S.ui.day=nx.day; S.ui.week=nx.week||1; delete nx.day; delete nx.week;
  S.cur=id; DAYS=S.dayMeta; if(!meta(S.ui.day)) S.ui.day=DAYS[0].key;
  if(!(S.ui.week>=1&&S.ui.week<=maxWeek())) S.ui.week=1;
  touch(); renderAll();
}
/* a fresh program: same structure as the source, from week 1, nothing logged */
function planFrom(name,dayMeta,days,mode){
  return {id:"p"+Date.now().toString(36),name:name,dayMeta:clone(dayMeta),programs:[{from:1,days:clone(days)}],logs:{},
    modes:[{from:1,rir:mode?mode.rir:true}],blocks:1,day:dayMeta[0].key,week:1};
}
function uniqueName(n){ var b=n, i=2; while(S.plans.some(function(p){return pname(p)===n})) n=b+" "+(i++); return n; }
function addPlan(p,open){ S.plans.push(p); touch(); if(open!==false) switchPlan(p.id); }
var PCUR=null;
function openPlans(){ drawPlans(); openView("planView"); }
function drawPlans(){
  var box=$("planList"); box.textContent="";
  S.plans.forEach(function(p){
    var on=p.id===S.cur, d=pdata(p), ck=icon(I_CHECK); ck.setAttribute("class","ck lead"+(on?"":" off"));
    var sub=planSub(d);
    var info=h("button",{class:"info",type:"button","aria-label":t("Edit {0}",pname(p)),onclick:function(){ openPlanEd(p.id,t("Programs")); }},icon("M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M12 11v6|M12 7.5h.01"));
    box.append(h("div",{class:"row prow"},ck,
      h("button",{class:"t",type:"button","aria-pressed":String(on),onclick:function(){ switchPlan(p.id); drawPlans(); settingsDraw(); if(!on) toast(t("Switched to {0}",pname(p))); }},h("b",{text:pname(p)}),h("span",{text:sub})),info));
  });
}
$("planBack").addEventListener("click",function(){ closeView("planView"); settingsDraw(); });
$("rowPlans").addEventListener("click",openPlans);
$("rowPlan").addEventListener("click",function(){ openPlanEd(S.cur,t("Settings")); });
function planSub(d){ return t(d.dayMeta.length===1?"1 day":"{0} days",d.dayMeta.length)+" · "+(d.blocks>1?t("Block {0} · Week {1}",blockOf(d.week||1),d.week||1):t("Week {0} of {1}",d.week||1,BLOCK)); }
function planCard(){ var p=plan(S.cur), box=$("pcDots"); $("pcName").textContent=pname(p); $("pcSub").textContent=planSub(pdata(p));
  box.textContent=""; DAYS.forEach(function(d){ var i=h("i"); i.style.background=d.color; box.append(i); });
  $("rowPlansVal").textContent=String(S.plans.length); }
$("planNew").addEventListener("click",function(){
  var cur=plan(S.cur);
  actionSheet(t("New program"),[
    {label:t("Build for me"),run:bldOpen},
    {label:t("Empty program"),run:function(){ addPlan(planFrom(uniqueName(t("New program")),SEED.dayMeta.map(function(d){ var x=clone(d); x.name=t("Day {0}",d.key.replace(/\D/g,"")); return x; }),SEED.days)); drawPlans(); settingsDraw(); openPlanEd(S.cur,t("Programs")); }},
    {label:t("Copy of {0}",pname(cur)),run:function(){ var d=progAt(maxWeek()); addPlan(planFrom(uniqueName(t("{0} copy",pname(cur))),S.dayMeta,d.days,modeAt(maxWeek()))); drawPlans(); settingsDraw(); openPlanEd(S.cur,t("Programs")); }}
  ]);
});
function openPlanEd(id,back){ PCUR=id; $("planEdBackLbl").textContent=back; drawPlanEd(); openView("planEdView"); }
function drawPlanEd(){
  var p=plan(PCUR); if(!p) return;
  $("planEdTitle").textContent=pname(p); $("peName").value=p.name||pname(p);
  var on=p.id===S.cur; $("peUseGrp").hidden=on; $("peUseFoot").hidden=on; $("peDays").hidden=!on;
  if(on){ drawDays(); $("rowBlockVal").textContent=t("Block {0}",blockOf(S.ui.week)); }
  $("peDelete").hidden=S.plans.length<2; $("peDelFoot").hidden=S.plans.length<2; pDisarm();
}
$("peName").addEventListener("input",function(){ var p=plan(PCUR), v=this.value.trim(); if(v){ p.name=v; $("planEdTitle").textContent=v; fitTitles($("planEdView")); touch(); renderPicker(); planCard(); } });
$("peName").addEventListener("blur",function(){ var p=plan(PCUR); if(p&&!this.value.trim()) this.value=pname(p); });
$("peUse").addEventListener("click",function(){ var p=plan(PCUR); switchPlan(PCUR); drawPlanEd(); settingsDraw(); toast(t("Switched to {0}",pname(p))); });
$("peCopy").addEventListener("click",function(){ var p=plan(PCUR), d=pdata(p), v=null;
  d.programs.forEach(function(x){ if(!v||x.from>=v.from) v=x; });
  var m=null; (d.modes||[]).forEach(function(x){ if(!m||x.from>=m.from) m=x; });
  var np=planFrom(uniqueName(t("{0} copy",pname(p))),d.dayMeta,v.days,m); addPlan(np,false); PCUR=np.id; drawPlanEd(); toast(t("Program created")); });
$("planEdBack").addEventListener("click",function(){ closeView("planEdView"); drawPlans(); settingsDraw(); hdrMeasureSafe(); });
var pArmed=null;
function pDisarm(){ clearTimeout(pArmed); pArmed=null; var p=plan(PCUR); if(p) $("peDelete").textContent=t("Delete {0}",pname(p)); }
$("peDelete").addEventListener("click",function(){
  if(S.plans.length<2) return;
  if(!pArmed){ $("peDelete").textContent=t("Tap again to delete"); pArmed=setTimeout(pDisarm,4000); return; }
  pDisarm(); var id=PCUR;
  if(id===S.cur) switchPlan(S.plans.filter(function(p){return p.id!==id})[0].id);
  S.plans=S.plans.filter(function(p){return p.id!==id}); touch();
  closeView("planEdView"); drawPlans(); settingsDraw(); renderAll(); toast(t("Program deleted"));
});

/* ---------- Settings › Workout days ---------- */
var I_CHEV="M9 6l6 6-6 6", WEEKDAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], CUR=null;
/* ---------- swipe a row left to reveal a bin (like Mail and WhatsApp) ---------- */
var I_BIN="M4 7h16|M10 11v6|M14 11v6|M6 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5L18 7|M9 7V4.5A.5.5 0 0 1 9.5 4h5a.5.5 0 0 1 .5.5V7";
var OPENROW=null, SWIPING=false;
function swipeRow(row,label,ask){
  var wrap=h("div",{class:"swr"}), W=60, x=0, open=false, st=null, eat=false;
  var bin=h("button",{class:"swbin",type:"button","aria-label":label,tabindex:"-1",onclick:function(){ ask(close); }},icon(I_BIN));
  wrap.append(bin,row);
  function set(v,anim){ x=v; row.style.transition=anim?"":"none"; row.style.transform=v?"translateX("+v+"px)":""; }
  function close(){ open=false; set(0,true); if(OPENROW===wrap) OPENROW=null; }
  wrap._close=close;
  row.addEventListener("pointerdown",function(e){
    if(e.button||e.target.closest(".handle")) return;
    if(OPENROW&&OPENROW!==wrap) OPENROW._close();
    W=row.offsetHeight; bin.style.width=W+"px";
    st={x:e.clientX,y:e.clientY,base:open?-W:0,id:e.pointerId,drag:false};
  });
  row.addEventListener("pointermove",function(e){
    if(!st||e.pointerId!==st.id) return;
    var dx=e.clientX-st.x, dy=e.clientY-st.y;
    if(!st.drag){
      if(Math.abs(dx)<8&&Math.abs(dy)<8) return;
      if(Math.abs(dy)>Math.abs(dx)||(dx>0&&!open)){ st=null; return; }
      st.drag=true; SWIPING=true; try{ row.setPointerCapture(st.id); }catch(_){}
    }
    var v=st.base+dx; if(v>0) v=0; if(v<-W) v=-W+(v+W)*0.3; set(v,false); e.preventDefault();
  });
  function up(){ if(!st) return; var d=st.drag; st=null; if(!d) return;
    eat=true; setTimeout(function(){ eat=false; SWIPING=false; },60);
    if(x<-W/2){ open=true; OPENROW=wrap; set(-W,true); } else close(); }
  row.addEventListener("pointerup",up); row.addEventListener("pointercancel",up);
  row.addEventListener("click",function(e){ if(eat||open){ e.preventDefault(); e.stopPropagation(); if(open&&!eat) close(); } },true);
  return wrap;
}
document.addEventListener("pointerdown",function(e){ if(OPENROW&&!OPENROW.contains(e.target)) OPENROW._close(); },true);
function chev(){ var s=icon(I_CHEV); s.setAttribute("class","chv"); return s; }
function swatch(c){ var x=h("span",{class:"swatch"}); x.style.background=c; return x; }
function drawDays(){
  var box=$("daysList"); box.textContent="";
  DAYS.forEach(function(d,i){
    var grip=h("span",{class:"handle","aria-label":t("Drag to reorder {0}",d.name),role:"button",tabindex:"0"},icon(I_GRIP));
    var row=h("div",{class:"row dayrow"},grip,swatch(d.color),
      h("button",{class:"t",type:"button",onclick:function(){ openDayEd(d.key); }},h("b",{text:d.name}),h("span",{text:[wdU(d.dow),d.focus].filter(Boolean).join(" · ")||t("No description")})),
      chev());
    grip.addEventListener("keydown",function(e){ if(e.key==="ArrowUp"&&i>0){ e.preventDefault(); moveDay(i,i-1); } if(e.key==="ArrowDown"&&i<DAYS.length-1){ e.preventDefault(); moveDay(i,i+1); } });
    dragList(grip,row,i,box,$("planEdView"),function(a,b){ moveDay(a,b); });
    if(DAYS.length<2){ box.append(row); return; }
    box.append(swipeRow(row,t("Delete {0}",d.name),function(done){
      actionSheet(d.name,[{label:t("Delete day"),danger:true,run:function(){ deleteDay(d.key); }}]); done(); }));
  });
}
function moveDay(a,b){ if(a!==b){ var x=DAYS.splice(a,1)[0]; DAYS.splice(b,0,x); touch(); renderAll(); } drawDays(); var r=$("daysList").children[b]; if(r) r.querySelector(".handle").focus(); }
/* generic drag-to-reorder for a list of rows */
function dragList(grip,row,from,box,scroller,done){ reorder(grip,row,from,box,scroller,done); }
/* press a handle: the row lifts a little and follows the finger (with a bit of sideways play),
   the others make room, and on release it glides into its slot before the list redraws */
function reorder(grip,row,from,box,scroller,done){
  grip.addEventListener("pointerdown",function(e){
    if(e.button) return; e.preventDefault();
    var rows=[].slice.call(box.children), rects=rows.map(function(r){ return r.getBoundingClientRect(); });
    var me=rects[from], step=rects[1]?rects[1].top-rects[0].top:me.height+8, target=from;
    var sx=e.clientX, sy=e.clientY, s0=scroller.scrollTop, last=e, live=true, raf=0;
    try{ grip.setPointerCapture(e.pointerId); }catch(_){}
    row.classList.add("drag"); rows.forEach(function(r,i){ if(i!==from) r.classList.add("anim"); });
    function place(){
      var dy=last.clientY-sy+(scroller.scrollTop-s0), dx=Math.max(-14,Math.min(14,(last.clientX-sx)*0.3));
      var lo=-(me.top-rects[0].top), hi=rects[rects.length-1].top-me.top; dy=Math.max(lo-12,Math.min(hi+12,dy));
      row.style.transform="translate("+dx+"px,"+dy+"px)";
      var mid=me.top+me.height/2+dy, n=0; rects.forEach(function(r,i){ if(i!==from&&r.top+r.height/2<mid) n++; });
      if(n!==target){ target=n; rows.forEach(function(r,i){ if(i===from) return; var t=0; if(from<i&&i<=target) t=-step; else if(target<=i&&i<from) t=step; r.style.transform=t?"translateY("+t+"px)":""; }); }
    }
    function edge(){ if(!live) return;
      var bar=scroller.querySelector(".vtop,.navbar"), top=(bar?bar.getBoundingClientRect().bottom:0)+40, bot=window.innerHeight-70, v=0;
      if(last.clientY<top) v=-Math.min(14,(top-last.clientY)/3+2); else if(last.clientY>bot) v=Math.min(14,(last.clientY-bot)/3+2);
      if(v){ var b=scroller.scrollTop; scroller.scrollTop+=v; if(scroller.scrollTop!==b) place(); }
      raf=requestAnimationFrame(edge); }
    raf=requestAnimationFrame(edge);
    var pr=0; function mv(ev){ last=ev; if(!pr) pr=requestAnimationFrame(function(){ pr=0; if(live) place(); }); }
    function up(){ live=false; cancelAnimationFrame(raf); if(pr){ cancelAnimationFrame(pr); pr=0; place(); }
      grip.removeEventListener("pointermove",mv); grip.removeEventListener("pointerup",up); grip.removeEventListener("pointercancel",up);
      var y=(target-from)*step; row.classList.add("drop"); row.classList.remove("drag"); row.style.transform="translate(0,"+y+"px)";
      setTimeout(function(){ done(from,target); },190); }
    grip.addEventListener("pointermove",mv); grip.addEventListener("pointerup",up); grip.addEventListener("pointercancel",up);
  });
}
$("dayAddRow").addEventListener("click",function(){
  var n=DAYS.length+1, key="d"+Date.now().toString(36), name=t("Day {0}",n);
  while(DAYS.some(function(d){return d.name===name})) name=t("Day {0}",++n);
  DAYS.push({key:key,name:name,dow:"",focus:"",color:PALETTE[(DAYS.length)%PALETTE.length],on:"#F2EDE3"});
  S.programs.forEach(function(p){ p.days.push({key:key,items:[]}); });
  touch(); renderAll(); drawDays(); openDayEd(key);
});
function openDayEd(key){ CUR=key; drawDayEd(); $("dayEdBackLbl").textContent=pname(plan(S.cur)); openView("dayEdView"); }
function drawDayEd(){
  var d=meta(CUR); if(!d) return;
  $("dayEdTitle").textContent=d.name; $("deName").value=d.name; $("deFocus").value=d.focus||"";
  $("deDowVal").textContent=d.dow?wdU(d.dow):t("None"); $("deColorVal").textContent=""; $("deColorVal").append(h("span",{class:"cname",text:colorName(d.color)}),swatch(d.color));
  var n=itemsAt(d.key,S.ui.week).length; $("deExVal").textContent=String(n);
  $("deDelete").textContent=t("Delete {0}",d.name); dayDisarm();
  $("deDelete").hidden=DAYS.length<2;
}
$("deName").addEventListener("input",function(){ var d=meta(CUR), v=this.value.trim(); if(v){ d.name=v; $("dayEdTitle").textContent=v; touch(); renderPicker(); } });
$("deName").addEventListener("blur",function(){ var d=meta(CUR); if(d&&!this.value.trim()) this.value=d.name; });
$("deFocus").addEventListener("input",function(){ var d=meta(CUR); d.focus=this.value.trim(); touch(); renderPicker(); });
$("dayEdBack").addEventListener("click",function(){ closeView("dayEdView"); drawPlanEd(); hdrMeasureSafe(); });
$("deExercises").addEventListener("click",function(){ S.ui.day=CUR; persist(); renderAll(); openDay(); });
$("deDow").addEventListener("click",function(){
  var d=meta(CUR);
  openChoice(t("Weekday"),d.name,["None"].concat(WEEKDAYS).map(function(w){ return {label:w==="None"?t("None"):wdLong(w),on:(d.dow||"None")===w,pick:function(){ d.dow=w==="None"?"":w; touch(); renderPicker(); drawDayEd(); }}; }));
});
$("deColor").addEventListener("click",function(){ drawColors(); openView("colorView"); });
function drawColors(){
  var d=meta(CUR), box=$("colorGrid"); box.textContent=""; $("colBackLbl").textContent=d.name;
  CATALOG.forEach(function(k){
    var on=d.color.toLowerCase()===k[1].toLowerCase();
    var users=DAYS.filter(function(x){ return x!==d&&x.color.toLowerCase()===k[1].toLowerCase(); }).map(function(x){ return x.name; });
    var dot=h("span",{class:"cdot"}); dot.style.background=k[1];
    if(on){ var ck=icon("M5 12.5l4.5 4.5L19 7.5"); ck.setAttribute("class","cck"); dot.append(ck); }
    box.append(h("button",{class:"cbtn"+(on?" on":""),type:"button","aria-pressed":String(on),"aria-label":t(k[0])+(users.length?", "+t("used by {0}",users.join(", ")):""),
      onclick:function(){ d.color=k[1]; touch(); renderAll(); drawDayEd(); drawColors(); setTimeout(function(){ closeView("colorView"); },180); }},
      dot,h("small",{text:t(k[0])}),users.length?h("em",{text:users[0]}):null));
  });
  $("colPreview").style.background=d.color; $("colPreviewName").textContent=d.name; $("colPreviewDow").textContent=wdU(d.dow)||colorName(d.color);
  fitColorNames();
}
/* a long single word (Champagne, Palissandro) gets a slightly smaller font instead of breaking mid-word */
function fitColorNames(){ setTimeout(function(){
  Array.prototype.forEach.call(document.querySelectorAll("#colorGrid .cbtn small"),function(el){
    el.style.fontSize=""; var sz=10.5;
    while(el.scrollWidth>el.clientWidth+0.5&&sz>8.5){ sz-=0.5; el.style.fontSize=sz+"px"; }
  }); },0); }
$("colBack").addEventListener("click",function(){ closeView("colorView"); });
var dArmed=null;
function dayDisarm(){ clearTimeout(dArmed); dArmed=null; var d=meta(CUR); if(d) $("deDelete").textContent=t("Delete {0}",d.name); }
$("deDelete").addEventListener("click",function(){
  if(!dArmed){ $("deDelete").textContent=t("Tap again to delete"); dArmed=setTimeout(dayDisarm,4000); return; }
  dayDisarm(); closeView("dayEdView"); deleteDay(CUR);
});
function deleteDay(key){
  if(DAYS.length<2) return; var i=DAYS.indexOf(meta(key)); if(i<0) return; DAYS.splice(i,1);
  S.programs.forEach(function(p){ p.days=p.days.filter(function(x){return x.key!==key}); });
  if(S.ui.day===key) S.ui.day=DAYS[0].key;
  touch(); renderAll(); drawDays(); toast(t("Day deleted"));
}
/* one-choice list page, iPhone style */
function openChoice(title,back,opts,foot){
  $("chTitle").textContent=title; $("chBackLbl").textContent=back; var box=$("chList"); box.textContent="";
  opts.forEach(function(o){
    var ck=icon("M5 12.5l4.5 4.5L19 7.5"); ck.setAttribute("class","ck"+(o.on?"":" off"));
    var lab=o.font?h("span",{class:"rl"},h("span",{class:"fd",text:o.label,style:"font-family:"+o.font.d}),h("span",{class:"fb",text:o.font.sample,style:"font-family:"+o.font.b})):h("span",{class:"rl",text:o.label});
    box.append(h("button",{class:"row"+(o.font?" fontrow":""),type:"button",onclick:function(){ o.pick(); closeView("choiceView"); }},o.sw?swatch(o.sw):null,lab,ck));
  });
  $("chFoot").textContent=foot||""; $("chFoot").hidden=!foot;
  openView("choiceView");
}
$("chBack").addEventListener("click",function(){ closeView("choiceView"); });
function hdrMeasureSafe(){ if(window.scrollY<5) hdrMeasure(); else hdrUpdate(); }


/* ---------- exercise library (library.js loads on first use) ---------- */
var LIBCATS=[["all",null,"All"],["chest",["chest"],"Chest"],["back",["back"],"Back"],["shoulders",["shoulders"],"Shoulders"],["arms",["biceps","triceps","forearms"],"Arms"],
  ["legs",["quads","hamstrings","calves"],"Legs"],["glutes",["glutes"],"Glutes"],["core",["core"],"Core"],["power",["power"],"Power"],["mobility",["mobility"],"Mobility"],["prevention",["prevention"],"Prevention"]];
var CATNAME={chest:"Chest",back:"Back",shoulders:"Shoulders",biceps:"Biceps",triceps:"Triceps",forearms:"Forearms and grip",quads:"Quads",hamstrings:"Hamstrings",glutes:"Glutes",
  calves:"Calves and shins",core:"Core",power:"Power and explosive",mobility:"Mobility and warm-up",prevention:"Prevention and isometrics"};
var LIBEQ=[["any","Any"],["machine","Machine"],["cable","Cable"],["dumbbell","Dumbbell"],["barbell","Barbell"],["bodyweight","Bodyweight"],["other","Band and other"]];
var KINDNAME={compound:"Compound",isolation:"Isolation",hold:"Hold",drill:"Drill"};
var LF={cat:"all",eq:"any",q:""}, LCUR=null;
function libLoad(cb){
  if(window.LIB) return cb();
  var sc=document.createElement("script"); sc.src="library.js";
  sc.onload=cb; sc.onerror=function(){ toast(t("The library couldn't load. Open Hunt once with internet.")); };
  document.head.appendChild(sc);
}
function LL(){ return LANG==="it"||LANG==="es"||LANG==="de"?LANG:"en"; }
function ltx(e){ return e.t[LL()]||e.t.en; }
function lname(e){ return ltx(e).n; }
function llab(k){ var l=LIBL[k]; return l?(l[LL()]||l.en):k; }
function norm(x){ return String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""); }
function libOpen(){ libLoad(function(){ LF.q=""; $("libQ").value=""; libChips(); libDraw(); openView("libView"); }); }
function libChips(){
  var a=$("libCats"), b=$("libEq"); a.textContent=""; b.textContent="";
  LIBCATS.forEach(function(c){ a.append(h("button",{type:"button","aria-pressed":String(LF.cat===c[0]),text:t(c[2]),onclick:function(){ LF.cat=c[0]; libChips(); libDraw(); }})); });
  LIBEQ.forEach(function(c){ b.append(h("button",{type:"button","aria-pressed":String(LF.eq===c[0]),text:t(c[1]),onclick:function(){ LF.eq=c[0]; libChips(); libDraw(); }})); });
}
function libDraw(){
  var box=$("libList"); box.textContent="";
  var cats=null; LIBCATS.forEach(function(c){ if(c[0]===LF.cat) cats=c[1]; });
  var words=norm(LF.q).split(/\s+/).filter(Boolean);
  var hits=LIB.filter(function(e){
    if(cats&&cats.indexOf(e.cat)<0) return false;
    if(LF.eq!=="any"&&e.eq!==LF.eq) return false;
    if(!words.length) return true;
    var hay=norm(e.q); return words.every(function(w){ return hay.indexOf(w)>=0; });
  });
  if(!hits.length){ box.append(h("p",{class:"lempty",text:t("No exercises found. Try another word, or add a custom exercise.")})); return; }
  Object.keys(CATNAME).forEach(function(cat){
    var list=hits.filter(function(e){ return e.cat===cat; }); if(!list.length) return;
    box.append(h("div",{class:"lgh",text:t(CATNAME[cat])+" · "+list.length}));
    var g=h("div",{class:"lgrp"});
    list.forEach(function(e){
      g.append(h("button",{class:"lrow",type:"button",onclick:function(){ cardOpen(e.id); }},
        h("span",{class:"t"},h("b",{text:lname(e)}),h("span",{text:t(LIBEQ.filter(function(x){return x[0]===e.eq})[0][1])+" · "+e.main.map(llab).join(", ")})),
        icon("M9 6l6 6-6 6")));
    });
    box.append(g);
  });
}
$("libQ").addEventListener("input",function(){ LF.q=this.value; libDraw(); });
$("libCancel").addEventListener("click",function(){ closeView("libView"); });
$("libCustom").addEventListener("click",function(){
  openEx({day:S.ui.day,week:S.ui.week,isNew:true,item:{id:newId(),name:LF.q.trim(),note:"",sets:3,min:8,max:12,rest:90},
    onSave:function(d){ DAYDRAFT.push(d); closeView("libView"); drawDay(); }, onRemove:function(){} });
});
function libSugText(e){ return e.sets+" × "+(e.min===e.max?e.min:e.min+"–"+e.max)+(e.sec?" s":"")+" · "+t("rest")+" "+mmss(e.rest); }
function cardOpen(id){
  var e=LIB.filter(function(x){return x.id===id})[0]; if(!e) return; LCUR=e;
  var x=ltx(e), body=$("cardBody"); body.textContent="";
  $("cardName").textContent=x.n;
  var tags=$("cardTags"); tags.textContent="";
  [t(CATNAME[e.cat]),t(LIBEQ.filter(function(q){return q[0]===e.eq})[0][1]),t(KINDNAME[e.kind])].forEach(function(s){ tags.append(h("span",{text:s})); });
  $("cardMus").textContent=t("Main: {0}",e.main.map(llab).join(", "))+(e.also.length?" · "+t("Also: {0}",e.also.map(llab).join(", ")):"");
  var reg=function(arr){ var r=[]; arr.forEach(function(k){ (LIBL[k]?LIBL[k].r:[]).forEach(function(z){ if(r.indexOf(z)<0) r.push(z); }); }); return r; };
  var mainR=reg(e.main), alsoR=reg(e.also).filter(function(z){ return mainR.indexOf(z)<0; });
  $("cardMap").innerHTML=BodyMap.svg(mainR,alsoR,$("cardMus").textContent)+'<div class="lg"><span><i style="background:'+BodyMap.MAIN+'"></i>'+t("Main")+'</span><span><i style="background:'+BodyMap.ALSO+'"></i>'+t("Also")+'</span></div>';
  $("cardSug").textContent=t("Suggested: {0}",libSugText(e));
  function sec(title,node){ body.append(h("div",{class:"csec",text:t(title)}),node); }
  sec("Setup",h("p",{text:x.s}));
  var ol=h("ol"); x.h.forEach(function(s){ ol.append(h("li",{text:s})); }); sec("How to",ol);
  var ul=h("ul"); x.c.forEach(function(s){ ul.append(h("li",{text:s})); }); sec("Cues",ul);
  var um=h("ul"); x.m.forEach(function(s){ um.append(h("li",{text:s})); }); sec("Common mistakes",um);
  if(e.swap&&e.swap.length){
    var sw=h("div",{class:"cswap"});
    e.swap.forEach(function(sid){ var o=LIB.filter(function(q){return q.id===sid})[0]; if(o) sw.append(h("button",{type:"button",text:lname(o),onclick:function(){ cardOpen(sid); $("cardView").scrollTop=0; }})); });
    sec("Swap for",sw);
  }
  if(x.t) body.append(h("div",{class:"ctip",text:x.t}));
  $("cardAdd").textContent=t("Add to {0}",dname(S.ui.day));
  if(!$("cardView").classList.contains("open")) openView("cardView"); else fitTitles($("cardView"));
}
/* the how-to copied into the exercise's notes, in the app's language; first line = setup */
function libNotes(e){
  var x=ltx(e), out=[x.s,"",t("How to")];
  x.h.forEach(function(s,i){ out.push((i+1)+". "+s); });
  out.push("",t("Cues")); x.c.forEach(function(s){ out.push("• "+s); });
  out.push("",t("Common mistakes")); x.m.forEach(function(s){ out.push("• "+s); });
  if(x.t) out.push("",x.t);
  return out.join("\n");
}
$("cardBack").addEventListener("click",function(){ closeView("cardView"); });
$("cardAdd").addEventListener("click",function(){
  var e=LCUR; if(!e) return;
  var it={id:newId(),name:lname(e),note:libNotes(e),sets:e.sets,min:e.min,max:e.max,rest:e.rest,lib:e.id,sec:!!e.sec};
  if(e.min===e.max){ it.reps=e.max; it.fixed=true; }
  DAYDRAFT.push(it); closeView("cardView"); closeView("libView"); drawDay();
  toast(t("{0} added",it.name));
});

/* ---------- program builder (Settings › Programs › New program › Build for me) ---------- */
var BO=null, BR=null, BCOL=["#5E6243","#1F2E4D","#7A5C3E","#5E1A1C","#1F5052","#4A2846"];
var BGOALS=[["hyp","Hypertrophy","Muscle size and shape, with progressive overload."],["str","Strength and power","Heavy main lifts, jumps and throws, plus accessories."],["res","Prevention and mobility","Joint-friendly strength, isometrics and mobility."]];
var BADD=[["warm","Warm-up"],["power","Power primer"],["core","Core finisher"],["prev","Prevention block"]];
var BFOC=[["shoulders","Shoulders"],["chest","Chest"],["back","Back"],["arms","Arms"],["glutes","Glutes"],["legs","Legs"],["core","Core"]];
var BPROT=[["knees","Knees"],["back","Lower back"],["shoulders","Shoulders"]];
function bldOpen(){
  libLoad(function(){
    BO=clone(S.prefs.bld||{sex:"m",days:4,time:60,goal:"hyp",add:{},exp:"int",eq:"gym",focus:[],prot:[]}); BO.seed=0;
    bldDraw(); openView("bldView");
  });
}
function bSeg(id,opts,key){
  var box=$(id); box.textContent=""; box.setAttribute("role","radiogroup");
  opts.forEach(function(o){ box.append(h("button",{type:"button",role:"radio","aria-checked":String(BO[key]===o[0]),text:o[1],onclick:function(){ BO[key]=o[0]; bldDraw(); }})); });
}
function bChips(id,opts,get,set){
  var box=$(id); box.textContent="";
  opts.forEach(function(o){ var on=get(o[0]); box.append(h("button",{type:"button","aria-pressed":String(on),text:t(o[1]),onclick:function(){ set(o[0],!on); bldDraw(); }})); });
}
function bldDraw(){
  bSeg("bSex",[["m",t("Male")],["f",t("Female")]],"sex");
  bSeg("bDays",[2,3,4,5,6].map(function(n){ return [n,String(n)]; }),"days");
  bSeg("bTime",[30,45,60,75,90].map(function(n){ return [n,String(n)]; }),"time");
  bSeg("bExp",[["beg",t("Beginner")],["int",t("Intermediate")],["adv",t("Advanced")]],"exp");
  bSeg("bEq",[["gym",t("Full gym")],["db",t("Dumbbells")],["bw",t("Bodyweight")]],"eq");
  var g=$("bGoal"); g.textContent="";
  BGOALS.forEach(function(x){ g.append(h("button",{type:"button","aria-pressed":String(BO.goal===x[0]),onclick:function(){ BO.goal=x[0]; bldDraw(); }},h("b",{text:t(x[1])}),h("span",{text:t(x[2])}))); });
  bChips("bAdd",BADD.filter(function(a){ return !(BO.goal==="res"&&a[0]==="warm")&&!(BO.goal!=="hyp"&&a[0]==="power"); }),function(k){ return !!BO.add[k]; },function(k,v){ BO.add[k]=v; });
  bChips("bFocus",BFOC,function(k){ return BO.focus.indexOf(k)>=0; },function(k,v){ BO.focus=BO.focus.filter(function(x){return x!==k}); if(v) BO.focus.push(k); });
  bChips("bProt",BPROT,function(k){ return BO.prot.indexOf(k)>=0; },function(k,v){ BO.prot=BO.prot.filter(function(x){return x!==k}); if(v) BO.prot.push(k); });
}
$("bldCancel").addEventListener("click",function(){ closeView("bldView"); });
$("bldGo").addEventListener("click",function(){
  S.prefs.bld=clone(BO); delete S.prefs.bld.seed; persist();
  var g=BGOALS.filter(function(x){return x[0]===BO.goal})[0];
  $("prvName").value=uniqueName(t(g[1])+" · "+t("{0} days",BO.days));
  prvDraw(); openView("prvView");
});
var BROLE={warm:"Warm-up",power:"Power",prev:"Protect",core:"Core"};
function bDayName(d){ return t(d.name)+(d.letter?" "+d.letter:""); }
function prvDraw(){
  BR=Builder.make(BO,LIB);
  var by={}; LIB.forEach(function(e){ by[e.id]=e; });
  var box=$("prvDays"); box.textContent="";
  var avg=Math.round(BR.days.reduce(function(a,d){ return a+d.minutes; },0)/BR.days.length);
  $("prvSum").textContent=t("{0} days a week, about {1} minutes each.",BO.days,avg)+" "+t("Weights start empty: in week 1 pick loads that leave 2–3 reps in reserve.");
  BR.days.forEach(function(d,i){
    var ol=h("ol");
    d.slots.forEach(function(sl){
      var e=by[sl.id], li=h("li",{class:BROLE[sl.role]?"tag":""},lname(e),h("span",{text:sl.sets+" × "+(sl.min===sl.max?sl.min:sl.min+"–"+sl.max)+(sl.sec?" s":"")+(BROLE[sl.role]?" · "+t(BROLE[sl.role]):"")}));
      ol.append(li);
    });
    var hd=h("h3",{},bDayName(d),h("small",{text:wdU(BR.dow[i])+" · ~"+d.minutes+" min"})); hd.style.background=BCOL[i%BCOL.length];
    box.append(h("div",{class:"pday"},hd,ol));
  });
}
$("prvBack").addEventListener("click",function(){ closeView("prvView"); });
$("prvShuffle").addEventListener("click",function(){ BO.seed=(BO.seed||0)+1; prvDraw(); $("prvView").scrollTop=0; toast(t("Other exercises picked")); });
$("prvCreate").addEventListener("click",function(){
  var by={}; LIB.forEach(function(e){ by[e.id]=e; });
  var meta=[], days=[];
  BR.days.forEach(function(d,i){
    var name=bDayName(d), key=name; while(meta.some(function(m){return m.key===key})) key+="·";
    meta.push({key:key,name:name,dow:BR.dow[i],focus:t(d.focus),color:BCOL[i%BCOL.length],on:"#F2EDE3"});
    days.push({key:key,items:d.slots.map(function(sl){
      var e=by[sl.id], it={id:newId(),name:lname(e),note:libNotes(e),sets:sl.sets,min:sl.min,max:sl.max,rest:sl.rest,lib:e.id,sec:!!e.sec};
      if(sl.min===sl.max){ it.reps=sl.max; it.fixed=true; } return it; })});
  });
  var name=$("prvName").value.trim()||t("My program");
  addPlan(planFrom(uniqueName(name),meta,days,{rir:true}));
  stack.slice().forEach(closeView); window.scrollTo(0,0); renderAll(); hdrMeasureSafe();
  toast(t("{0} created",name));
});

/* ---------- app icon colors (Settings › App icon) ---------- */
var ICON_DEF={bg:"#0d0e10",fg:"#F2EDE3"};
var ICON_COLORS=[["Black","#0d0e10"],["Cream","#F2EDE3"]].concat(CATALOG);
function iconCols(){ var i=S.prefs.icon; return i&&i.bg&&i.fg?i:ICON_DEF; }
/* barbell A, drawn the same way as the icon files (1024 grid) */
function iconPNG(bg,fg,size){
  var c=document.createElement("canvas"); c.width=c.height=size; var x=c.getContext("2d"), k=size/1024;
  x.fillStyle=bg; x.fillRect(0,0,size,size); x.fillStyle=fg;
  [[-330,-100,58,200],[-262,-160,70,320],[192,-160,70,320],[272,-100,58,200],[-200,-24,400,48]].forEach(function(r){
    var X=(512+r[0])*k, Y=(512+r[1])*k, W=r[2]*k, H=r[3]*k, R=Math.min(14*k,W/2,H/2);
    x.beginPath(); x.moveTo(X+R,Y); x.lineTo(X+W-R,Y); x.quadraticCurveTo(X+W,Y,X+W,Y+R); x.lineTo(X+W,Y+H-R); x.quadraticCurveTo(X+W,Y+H,X+W-R,Y+H);
    x.lineTo(X+R,Y+H); x.quadraticCurveTo(X,Y+H,X,Y+H-R); x.lineTo(X,Y+R); x.quadraticCurveTo(X,Y,X+R,Y); x.closePath(); x.fill(); });
  return c.toDataURL("image/png");
}
function lum(hex){ var n=parseInt(hex.slice(1),16), a=[n>>16&255,n>>8&255,n&255].map(function(v){ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); }); return 0.2126*a[0]+0.7152*a[1]+0.0722*a[2]; }
function contrast(a,b){ var x=lum(a), y=lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); }
function iconLink(){ var i=iconCols(); return location.origin+location.pathname+"?icon="+i.bg.slice(1)+"-"+i.fg.slice(1); }
function iconGrid(id,key){
  var box=$(id), cur=iconCols()[key]; box.textContent="";
  ICON_COLORS.forEach(function(k){
    var on=cur.toLowerCase()===k[1].toLowerCase(), dot=h("span",{class:"cdot"}); dot.style.background=k[1];
    if(on){ var ck=icon("M5 12.5l4.5 4.5L19 7.5"); ck.setAttribute("class","cck"); if(lum(k[1])>0.5) ck.style.stroke="#0d0e10"; dot.append(ck); }
    box.append(h("button",{class:"cbtn"+(on?" on":""),type:"button","aria-pressed":String(on),"aria-label":t(k[0]),onclick:function(){
      var i=clone(iconCols()); i[key]=k[1]; S.prefs.icon=i; persist(); iconDraw(); }},dot,h("small",{text:t(k[0])})));
  });
}
function iconDraw(){
  var i=iconCols(), src=iconPNG(i.bg,i.fg,192);
  $("iconPrev").src=src; $("rowIconImg").src=src;
  $("iconWarn").hidden=contrast(i.bg,i.fg)>=2;
  iconGrid("iconBgGrid","bg"); iconGrid("iconFgGrid","fg"); fitColorNames2();
}
function fitColorNames2(){ setTimeout(function(){ Array.prototype.forEach.call(document.querySelectorAll("#iconView .cbtn small"),function(el){
  el.style.fontSize=""; var sz=10.5; while(el.scrollWidth>el.clientWidth+0.5&&sz>8.5){ sz-=0.5; el.style.fontSize=sz+"px"; } }); },0); }
$("rowIcon").addEventListener("click",function(){ iconDraw(); openView("iconView"); });
$("iconBack").addEventListener("click",function(){ closeView("iconView"); });
$("iconDefault").addEventListener("click",function(){ delete S.prefs.icon; persist(); iconDraw(); });
$("iconBackup").addEventListener("click",function(){ share("hunt-backup-"+today()+".json","application/json",backup(),"Backup"); });
$("iconCopy").addEventListener("click",function(){
  var url=iconLink();
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function(){ toast(t("Link copied. Paste it in Safari.")); },function(){ prompt(t("Copy this link"),url); });
  else prompt(t("Copy this link"),url);
});
/* opened with ?icon=bg-fg: in Safari, offer that icon for Add to Home Screen; in the new Home Screen app, remember it */
function iconStartup(){
  var m=/[?&]icon=([0-9a-f]{6})-([0-9a-f]{6})/i.exec(location.search), ok=function(x){ return ICON_COLORS.some(function(k){ return k[1].toLowerCase()==="#"+x.toLowerCase(); }); };
  var i=m&&ok(m[1])&&ok(m[2])?{bg:"#"+m[1].toUpperCase(),fg:"#"+m[2].toUpperCase()}:null;
  if(i){ ICON_COLORS.forEach(function(k){ if(k[1].toLowerCase()===i.bg.toLowerCase()) i.bg=k[1]; if(k[1].toLowerCase()===i.fg.toLowerCase()) i.fg=k[1]; }); }
  var src=iconPNG((i||iconCols()).bg,(i||iconCols()).fg,180);
  var ln=document.querySelector('link[rel="apple-touch-icon"]'); if(ln&&(i||S.prefs.icon)) ln.href=src;
  if(!i) return;
  if(window.navigator.standalone){ S.prefs.icon=i; persist(); try{ history.replaceState(null,"",location.pathname); }catch(e){} return; }
  /* keep the colors in the start address: without the manifest, iOS starts the new icon at this page */
  var mf=document.querySelector('link[rel="manifest"]'); if(mf) mf.parentNode.removeChild(mf);
  $("iconAddImg").src=src; $("iconAdd").hidden=false;
  $("iconAddClose").addEventListener("click",function(){ $("iconAdd").hidden=true; });
}

/* ---------- share / import a single workout day ---------- */
function actionSheet(title,acts){
  var box=$("asList"); box.textContent=""; $("asTitle").textContent=title; $("asTitle").hidden=!title;
  acts.forEach(function(a){ var b=a.label?h(a.file?"label":"button",{class:"as-b"+(a.danger?" danger":""),type:a.file?null:"button",for:a.file||null,text:a.label,onclick:function(){ if(!a.file) asClose(); if(a.run) a.run(); if(a.file) setTimeout(asClose,0); }}):null; box.append(b); });
  $("asBg").classList.add("open");
}
function asClose(){ $("asBg").classList.remove("open"); }
$("asCancel").addEventListener("click",asClose);
$("asBg").addEventListener("click",function(e){ if(e.target===$("asBg")) asClose(); });
function slug(s){ return String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"day"; }
function dayPack(key,withNums){
  var d=meta(key), items=itemsAt(key,S.ui.week);
  var o={app:"hunt-day",v:1,day:{name:d.name,dow:d.dow||"",focus:d.focus||"",color:d.color},
    items:items.map(function(it){ return {name:it.name,note:it.note||"",sets:it.sets,min:it.min,max:it.max,reps:it.reps,fixed:!!it.fixed,rest:it.rest,warm:it.warm||[],wrest:it.wrest}; })};
  if(withNums){ o.logs=items.map(function(it){ var L=S.logs[it.id]||{}, out={};
    Object.keys(L).forEach(function(w){ var e=L[w]; out[w]={kg:e.kg,sets:(e.sets||[]).map(function(s){ return {reps:s.reps,rir:s.rir,done:!!s.done}; })}; });
    return out; }); }
  return o;
}
function shareDay(key,withNums){
  var d=meta(key), text=JSON.stringify(dayPack(key,withNums)), name="hunt-day-"+slug(d.name)+".json";
  try{
    var f=new File([text],name,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){ navigator.share({files:[f],title:d.name}).catch(function(){}); return; }
  }catch(e){}
  try{ navigator.clipboard.writeText(text).then(function(){ toast(t("Day copied. Paste it to a friend.")); },function(){ toast(t("Sharing isn't available here")); }); }catch(e){ toast(t("Sharing isn't available here")); }
}
$("deShare").addEventListener("click",function(){
  var key=CUR;
  actionSheet(t("Share {0}",meta(key).name),[
    {label:t("Program only"),run:function(){ shareDay(key,false); }},
    {label:t("Program with Kg, Reps and RIR"),run:function(){ shareDay(key,true); }}]);
});
$("dayImportRow").addEventListener("click",function(){
  actionSheet(t("Import workout day"),[
    {label:t("Choose file"),file:"dayFile"},
    {label:t("Paste copied day"),run:function(){
      try{ navigator.clipboard.readText().then(importDay,function(){ toast(t("Paste was blocked. Use Choose file.")); }); }catch(e){ toast(t("Paste isn't available here. Use Choose file.")); } }}]);
});
$("dayFile").addEventListener("change",function(){ asClose(); var f=this.files[0]; this.value=""; if(f) f.text().then(importDay); });
function importDay(text){
  var o; try{ o=JSON.parse(text); }catch(e){ o=null; }
  if(!o||o.app!=="hunt-day"||!o.day||!Array.isArray(o.items)){ toast(t("That isn't a shared Hunt day")); return; }
  var name=String(o.day.name||"Day").slice(0,18), base=name, n=2;
  while(DAYS.some(function(d){return d.name===name})) name=base+" ("+(n++)+")";
  var key="d"+Date.now().toString(36);
  var items=o.items.map(function(it){ var x={id:newId(),name:String(it.name||"Exercise"),note:String(it.note||""),
      sets:Math.min(10,Math.max(1,+it.sets||3)),min:+it.min||8,max:+it.max||12,rest:Math.min(600,Math.max(15,+it.rest||90))};
    if(it.reps!=null) x.reps=+it.reps; if(it.fixed) x.fixed=true;
    if(Array.isArray(it.warm)) x.warm=it.warm.slice(0,5).map(function(wu){ return {kg:wu.kg==null?null:num(String(wu.kg)),reps:Math.min(30,Math.max(1,+wu.reps||10))}; });
    if(it.wrest!=null) x.wrest=Math.min(600,Math.max(15,+it.wrest||45)); return x; });
  DAYS.push({key:key,name:name,dow:String(o.day.dow||""),focus:String(o.day.focus||""),color:/^#[0-9a-f]{6}$/i.test(o.day.color)?o.day.color:PALETTE[DAYS.length%PALETTE.length],on:"#F2EDE3"});
  S.programs.forEach(function(p){ p.days.push({key:key,items:clone(items)}); });
  var nums=0;
  if(Array.isArray(o.logs)) o.logs.forEach(function(L,k){ if(!items[k]||!L) return; Object.keys(L).forEach(function(w){ var e=L[w]; if(!(+w>=1&&+w<=maxWeek())) return;
    (S.logs[items[k].id]=S.logs[items[k].id]||{})[w]={kg:num(e.kg==null?"":e.kg),variant:"",date:null,
      sets:(e.sets||[]).map(function(s){ return {reps:num(s.reps==null?"":s.reps,true),rir:num(s.rir==null?"":s.rir,true),done:!!s.done,t:null}; })}; nums++; }); });
  touch(); renderAll(); if($("planEdView").classList.contains("open")) drawDays();
  toast(t(nums?"Imported {0} with numbers":"Imported {0}",name));
}


/* ---------- Settings › Training block ---------- */
function blockLabel(b){ var w=blockWeeks(b); return t("Weeks {0}–{1}",w[0],w[w.length-1]); }
function canStartBlock(){ var b=S.blocks, from=(b-1)*BLOCK+10;
  if(S.ui.week>=from) return true;
  for(var w=from;w<=b*BLOCK;w++) if(weekHasData(w)) return true; return false; }
function openBlocks(){ drawBlocks(); openView("blockView"); }
function drawBlocks(){
  var box=$("blockList"); box.textContent=""; var cur=blockOf(S.ui.week);
  for(var b=1;b<=S.blocks;b++)(function(b){
    var ck=icon("M5 12.5l4.5 4.5L19 7.5"); ck.setAttribute("class","ck"+(b===cur?"":" off"));
    box.append(h("button",{class:"row",type:"button",onclick:function(){
        if(b!==cur){ var ws=blockWeeks(b), last=ws[0]; ws.forEach(function(w){ if(weekHasData(w)) last=w; }); S.ui.week=last; persist(); renderAll(); }
        drawBlocks(); settingsDraw(); }},
      h("span",{class:"rl"},h("span",{text:t("Block {0}",b)}),h("small",{class:"sub",text:blockLabel(b)})),ck));
  })(b);
  var nb=S.blocks+1, ok=canStartBlock(); $("blockNew").textContent=t("Start Block {0}",nb); $("blockNew").disabled=!ok; bDisarm();
  $("blockFoot").textContent=ok?t("Block {0} starts with your program as it is now. Weeks {1}–{2}, deloads on weeks {3} and {2}.",nb,S.blocks*BLOCK+1,nb*BLOCK,S.blocks*BLOCK+6)
    :t("Available from Week {0} of Block {1}.",(S.blocks-1)*BLOCK+10,S.blocks);
}
var bArmed=null;
function bDisarm(){ clearTimeout(bArmed); bArmed=null; $("blockNew").textContent=t("Start Block {0}",S.blocks+1); }
$("blockNew").addEventListener("click",function(){
  if(!canStartBlock()) return;
  if(!bArmed){ $("blockNew").textContent=t("Tap again to start Block {0}",S.blocks+1); bArmed=setTimeout(bDisarm,4000); return; }
  bDisarm(); S.blocks++; S.ui.week=(S.blocks-1)*BLOCK+1; touch(); renderAll(); drawBlocks(); settingsDraw(); toast(t("Block {0} started",S.blocks));
});
$("blockBack").addEventListener("click",function(){ closeView("blockView"); settingsDraw(); drawPlanEd(); });
$("rowBlock").addEventListener("click",function(){ $("blockBackLbl").textContent=pname(plan(S.cur)); openBlocks(); });
/* what goes into the spreadsheet table: picked each time in a small sheet */
var TS={blocks:null,days:null,mode:"share"};
function exportWeeks(){ var bl=TS.blocks||blockWeeksList(), out=[]; bl.forEach(function(b){ out=out.concat(blockWeeks(b)); }); return out; }
function exportDays(){ return DAYS.filter(function(d){ return !TS.days||TS.days.indexOf(d.key)>=0; }); }
function openTable(mode){
  TS={blocks:blockWeeksList(),days:DAYS.map(function(d){return d.key}),mode:mode};
  $("tsTitle").textContent=t(mode==="share"?"Share table":"Copy table");
  $("tsGo").textContent=t(mode==="share"?"Share":"Copy");
  drawTable(); $("tsBg").classList.add("open");
}
function tickRow(label,sub,on,fn){ var ck=icon("M5 12.5l4.5 4.5L19 7.5"); ck.setAttribute("class","ck"+(on?"":" off"));
  return h("button",{class:"row",type:"button","aria-pressed":String(on),onclick:fn},h("span",{class:"rl"},h("span",{text:label}),sub?h("small",{class:"sub",text:sub}):null),ck); }
function toggleIn(list,v){ var i=list.indexOf(v); if(i>=0){ if(list.length>1) list.splice(i,1); } else list.push(v); }
function drawTable(){
  var many=S.blocks>1; $("tsBlocksH").hidden=!many; $("tsBlocks").hidden=!many;
  var bx=$("tsBlocks"); bx.textContent="";
  if(many) blockWeeksList().forEach(function(b){ bx.append(tickRow(t("Block {0}",b),blockLabel(b),TS.blocks.indexOf(b)>=0,function(){ toggleIn(TS.blocks,b); TS.blocks.sort(function(x,y){return x-y}); drawTable(); })); });
  var dx=$("tsDays"); dx.textContent="";
  DAYS.forEach(function(d){ dx.append(tickRow(d.name,[wdU(d.dow),d.focus].filter(Boolean).join(" · "),TS.days.indexOf(d.key)>=0,function(){ toggleIn(TS.days,d.key); drawTable(); })); });
}
function closeTable(){ $("tsBg").classList.remove("open"); }
$("tsCancel").addEventListener("click",closeTable);
$("tsBg").addEventListener("click",function(e){ if(e.target===$("tsBg")) closeTable(); });
$("tsGo").addEventListener("click",function(){
  closeTable();
  if(TS.mode==="share") share("hunt-log-"+(S.plans.length>1?slug(pname(plan(S.cur)))+"-":"")+today()+".csv","text/csv",csv(tableRows()),"Table");
  else copy(tsv(tableRows()),"Table");
});
function blockWeeksList(){ var a=[]; for(var b=1;b<=S.blocks;b++) a.push(b); return a; }

/* ---------- export, backup, restore ---------- */
function allExercises(day){
  var seen={}, out=[];
  for(var w=maxWeek();w>=1;w--) itemsAt(day,w).forEach(function(ex){ if(!seen[ex.id]){ seen[ex.id]=1; out.push(ex); } });
  var latest=itemsAt(day,maxWeek()).map(function(x){return x.id});
  out.sort(function(a,b){ var ia=latest.indexOf(a.id), ib=latest.indexOf(b.id); return (ia<0?999:ia)-(ib<0?999:ib); });
  return out;
}
function tableRows(){
  var WK=exportWeeks(); var head=["Day","Exercise","Sets × reps","Parameter"]; WK.forEach(function(w){ head.push("Week "+w+(DL[w]?" (DL)":"")); });
  var rows=[head];
  exportDays().forEach(function(d){ allExercises(d.key).forEach(function(ex){
    var L=S.logs[ex.id]||{}, n=ex.sets;
    Object.keys(L).forEach(function(w){ n=Math.max(n,(L[w].sets||[]).filter(function(s){return s.reps!=null||s.rir!=null}).length); });
    var first=true;
    function lead(p){ var r=first?[(d.dow?d.dow+" – ":"")+d.name,ex.name,range(ex,WK[WK.length-1]),p]:["","","",p]; first=false; return r; }
    function col(fn){ return WK.map(function(w){ var e=L[w], v=e?fn(e):null; return v==null?"":v; }); }
    rows.push(lead(unit()==="lb"?"Lb":"Kg").concat(col(function(e){return e.kg})));
    for(var s=0;s<n;s++)(function(s){
      rows.push(lead("Set "+(s+1)+" – Reps").concat(col(function(e){return e.sets[s]?e.sets[s].reps:null})));
      rows.push(lead("Set "+(s+1)+" – RIR").concat(col(function(e){return e.sets[s]?e.sets[s].rir:null})));
    })(s);
    rows.push(lead("Variant").concat(col(function(e){return e.variant||null})));
    rows.push(lead("Note").concat(col(function(e){return e.note||null})));
  }); });
  return rows;
}
function tsv(r){ return r.map(function(x){ return x.map(function(c){ return String(c).replace(/[\t\r\n]+/g," "); }).join("\t"); }).join("\n"); }
function csv(r){ return r.map(function(x){ return x.map(function(c){ c=String(c); return /[",\n\r]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c; }).join(","); }).join("\n"); }
function backup(){ return JSON.stringify({app:"hunt",v:1,exported:new Date().toISOString(),dayMeta:S.dayMeta,programs:S.programs,modes:S.modes,prefs:S.prefs,blocks:S.blocks,logs:S.logs,name:plan(S.cur).name,plans:S.plans.filter(function(p){return p.id!==S.cur})}); }
function say(id,t,bad){ var m=$(id); m.textContent=t; m.className="msg"+(bad?" bad":""); }
function exported(){ S.backup=new Date().toISOString(); S.dirty=false; persist(); lastExport(); settingsDraw(); }
function lastExport(){
  var x=t("No export yet. Export at least once a week, and keep a backup in Files.");
  if(S.backup){ var d=Math.floor((Date.now()-Date.parse(S.backup))/864e5); x=t("Last export: {0}.",d<=0?t("today"):d===1?t("yesterday"):t("{0} days ago",d))+(S.dirty?" "+t("New entries since then."):""); }
  $("lastExport").textContent=x;
}
function copy(text,label){
  var done=function(){ say("msg",t(label+" copied. Paste it into Claude or Excel.")); exported(); };
  var fail=function(){ say("msg",t("Copy was blocked. Use the Share button instead."),true); };
  try{ navigator.clipboard.writeText(text).then(done,fail); }catch(e){ fail(); }
}
function share(name,type,text,label){
  try{
    var f=new File([text],name,{type:type});
    if(navigator.canShare&&navigator.canShare({files:[f]})){
      navigator.share({files:[f],title:name}).then(function(){ say("msg",t(label+" shared.")); exported(); },function(err){ if(err&&err.name==="AbortError") say("msg",t("Share cancelled."),true); else say("msg",t("Sharing failed. Try Copy instead."),true); });
      return;
    }
  }catch(e){}
  var a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([text],{type:type})); a.download=name; document.body.append(a); a.click(); a.remove();
  say("msg",t(label+" saved to Downloads.")); exported();
}
$("settingsBtn").addEventListener("click",function(){ settingsDraw(); openView("setView"); });
$("setDone").addEventListener("click",function(){ closeView("setView"); });
$("rowExport").addEventListener("click",function(){ lastExport(); say("msg",""); say("restoreMsg",""); openView("exportView"); });
function settingsDraw(){ var x=""; var ic=iconCols(); $("rowIconImg").src=iconPNG(ic.bg,ic.fg,58);
  if(S.backup){ var d=Math.floor((Date.now()-Date.parse(S.backup))/864e5); x=d<=0?t("Today"):d===1?t("Yesterday"):t("{0} days ago",d); } else x=t("Never");
  $("rowExportVal").textContent=x;  $("rowLangVal").textContent=(S.prefs.lang||"auto")==="auto"?t("Automatic"):LNAME[S.prefs.lang]; planCard();
  var md=modeAt(S.ui.week); $("swRir").checked=md.rir; $("swAwake").checked=S.prefs.awake!==false; $("swSound").checked=S.prefs.sound!==false; var snd=S.prefs.sound!==false; $("rowVol").hidden=!snd; $("rowSilent").hidden=!snd; $("swSilent").checked=S.prefs.silent!==false; $("silentSub").hidden=S.prefs.silent===false;
  var vv=S.prefs.vol!=null?S.prefs.vol:80; $("vol").value=vv; $("vol").style.setProperty("--v",((vv-5)/95*100)+"%");
  $("rowAwake").hidden=!("wakeLock" in navigator);
  Array.prototype.forEach.call(document.querySelectorAll("#segClock button"),function(o){ o.setAttribute("aria-checked",String(o.dataset.v===(S.prefs.clock||"stopwatch"))); });
  var w=S.ui.week;   Array.prototype.forEach.call(document.querySelectorAll("#segUnit button"),function(o){ o.setAttribute("aria-checked",String(o.dataset.v===unit())); });
  Array.prototype.forEach.call(document.querySelectorAll("#segGear button"),function(o){ o.setAttribute("aria-checked",String((o.dataset.v==="word")===(S.prefs.gear==="word"))); });
  $("swRst").checked=S.prefs.reset!==false; $("sw").classList.toggle("noreset",S.prefs.reset===false);
  Array.prototype.forEach.call(document.querySelectorAll("#segSwipe button"),function(o){ o.setAttribute("aria-checked",String(o.dataset.v===(S.prefs.swipe||"days"))); });
  Array.prototype.forEach.call(document.querySelectorAll("#segSwb button"),function(o){ o.setAttribute("aria-checked",String((o.dataset.v==="icons")===(S.prefs.swIcons===true))); }); }
$("rowShare").addEventListener("click",function(){
  var url=location.origin+location.pathname.replace(/index\.html$/,"");
  var text=t("Hunt, a simple gym log. Open the link in Safari, tap Share, then Add to Home Screen.");
  if(navigator.share){ navigator.share({title:"Hunt",text:text,url:url}).catch(function(){}); return; }
  try{ navigator.clipboard.writeText(url).then(function(){ toast(t("Link copied")); },function(){ toast(url); }); }catch(e){ toast(url); }
});
/* ---------- fonts: each choice sets the narrow face for titles and numbers and the regular face for words ---------- */
var FONTS=[
  {v:"saira",n:"Saira",d:"'Saira Condensed'",b:"'IBM Plex Sans'",full:"Saira Condensed + IBM Plex Sans"},
  {v:"plex",n:"Plex",d:"'IBM Plex Sans Condensed'",b:"'IBM Plex Sans'",full:"IBM Plex Sans Condensed + IBM Plex Sans"},
  {v:"roboto",n:"Roboto",d:"'Roboto Condensed'",b:"'Roboto'",full:"Roboto Condensed + Roboto"},
  {v:"fira",n:"Fira",d:"'Fira Sans Condensed'",b:"'Fira Sans'",full:"Fira Sans Condensed + Fira Sans"},
  {v:"barlow",n:"Barlow",d:"'Barlow Condensed'",b:"'Barlow'",full:"Barlow Condensed + Barlow"},
  {v:"archivo",n:"Archivo",d:"'Archivo Narrow'",b:"'Archivo'",full:"Archivo Narrow + Archivo"}];
function curFont(){ var v=S.prefs.font||"saira"; return FONTS.filter(function(f){ return f.v===v; })[0]||FONTS[0]; }
function applyFont(){ var f=curFont(), r=document.documentElement.style;
  r.setProperty("--display",f.d+",'Arial Narrow',sans-serif"); r.setProperty("--body",f.b+",-apple-system,system-ui,sans-serif");
  if($("rowFontVal")) $("rowFontVal").textContent=f.n;
  var refit=function(){ fitTitles(); if(typeof fitColorNames==="function") fitColorNames(); if(window.scrollY<5) hdrMeasure(); else hdrUpdate(); segAll(); SWB=""; swDraw(); };
  if(document.fonts&&document.fonts.load){ Promise.all(["700 20px "+f.d,"600 20px "+f.d,"400 16px "+f.b,"600 16px "+f.b].map(function(q){ return document.fonts.load(q).catch(function(){}); })).then(refit); } else refit();
}
$("rowFont").addEventListener("click",function(){ var cur=curFont().v;
  openChoice(t("Font"),t("Settings"),FONTS.map(function(f){ return {label:f.n,font:{d:f.d,b:f.b,sample:f.full},on:f.v===cur,pick:function(){ S.prefs.font=f.v; persist(); applyFont(); }}; }),
    t("Titles and numbers use the narrow style of each font; words and notes use the regular one."));
});
/* ---------- Credits ---------- */
var OWNER="Alessandro";
$("rowCredits").addEventListener("click",function(){
  $("crOwner").textContent="© 2026 "+OWNER;
  var box=$("crFonts"); box.textContent="";
  [["Saira Condensed","The Saira Project Authors"],["IBM Plex Sans · IBM Plex Sans Condensed","IBM Corp."],["Roboto · Roboto Condensed","The Roboto Project Authors"],["Fira Sans · Fira Sans Condensed","Mozilla Foundation, Telefonica S.A."],["Barlow · Barlow Condensed","The Barlow Project Authors"],["Archivo · Archivo Narrow","The Archivo Project Authors"]].forEach(function(f){
    box.append(h("div",{class:"row fline"},h("b",{text:f[0]}),h("span",{text:"© "+f[1]}))); });
  openView("creditsView"); });
$("crBack").addEventListener("click",function(){ closeView("creditsView"); });
/* ---------- Settings: big title folds into the top banner while scrolling ---------- */
function setBarDraw(){ var v=$("setView"), t=$("setTitle"), q=Math.max(0,Math.min(1,(v.scrollTop-4)/Math.max(20,t.offsetHeight*0.9)));
  $("setBar").parentNode.style.setProperty("--q",q.toFixed(3)); }
$("setView").addEventListener("scroll",function(){ requestAnimationFrame(setBarDraw); },{passive:true});
$("rowLang").addEventListener("click",function(){
  var cur=S.prefs.lang||"auto";
  openChoice(t("Language"),t("Settings"),[{v:"auto",l:t("Automatic")+" ("+LNAME[detectLang()]+")"}].concat(["en","it","es","de"].map(function(c){ return {v:c,l:LNAME[c]}; })).map(function(o){
    return {label:o.l,on:cur===o.v,pick:function(){ S.prefs.lang=o.v; persist(); setLang(); }}; }),
    t("Exercise and day names stay exactly as you typed them. Exports and backups are always in English."));
});
$("swRir").addEventListener("change",function(){ setMode(S.ui.week,"rir",this.checked); renderAll(); settingsDraw(); });
$("swAwake").addEventListener("change",function(){ S.prefs.awake=this.checked; persist(); if(this.checked) wake(); else unwake(); });
Array.prototype.forEach.call(document.querySelectorAll("#segGear button"),function(b){ b.addEventListener("click",function(){ S.prefs.gear=b.dataset.v; persist(); gearMode(); settingsDraw(); }); });
function gearMode(){ var hd=$("hdr"), on=S.prefs.gear==="word"; hd.classList.toggle("gword",on);
  if(on){ hd.style.setProperty("--gw",($("settingsBtn").offsetWidth+8)+"px"); }
  hdrMeasure(); }
Array.prototype.forEach.call(document.querySelectorAll("#segSwipe button"),function(b){ b.addEventListener("click",function(){ S.prefs.swipe=b.dataset.v; persist(); settingsDraw(); }); });

/* tapping a two-word switch anywhere flips it; the three-way one steps days → weeks → off → weeks → days … */
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest(".seg button"); if(!b) return;
  var seg=b.parentNode, bs=[].slice.call(seg.querySelectorAll("button")), cur=bs.filter(function(x){ return x.getAttribute("aria-checked")==="true"; })[0];
  if(!cur) return; var want=null, ci=bs.indexOf(cur);
  if(seg.dataset.cycle&&bs.length>2){
    var dir=+(seg.dataset.dir||1); if(ci+dir<0||ci+dir>=bs.length) dir=-dir;
    want=bs[ci+dir]; seg.dataset.dir=dir;
  } else if(bs.length===2&&b===cur) want=bs[1-ci];
  if(want&&want!==b){ e.preventDefault(); e.stopPropagation(); want.click(); }
},true);

/* ---------- swipe the workout page left/right: the next or previous day or week slides in right beside it ---------- */
var PG=null, pgEat=false, PGPARTS=["banner","list","editDayBtn"];
function pgNext(dir){ var mode=S.prefs.swipe||"days";
  if(mode==="days"){ var i=DAYS.indexOf(meta(S.ui.day))+dir; return i>=0&&i<DAYS.length?{day:DAYS[i].key,week:S.ui.week}:null; }
  if(mode==="weeks"){ var w=S.ui.week+dir; return w>=1&&w<=maxWeek()?{day:S.ui.day,week:w}:null; }
  return null; }
function pgTop(){ return HDR&&HDR.H?Math.max(0,HDR.H-HDR.min):0; }
/* a picture-perfect copy of the neighbour page, built ahead of time so a swipe starts instantly */
var GHOSTS={}, GV=0, ghostT=0;
function ghostKey(to){ return to.day+"|"+to.week+"|"+GV+"|"+LANG+"|"+(S.prefs.unit||""); }
function ghostBuild(to){
  var k=ghostKey(to); if(GHOSTS[k]) return GHOSTS[k];
  var keep=[S.ui.day,S.ui.week]; S.ui.day=to.day; S.ui.week=to.week; var g;
  try{
    g=h("div",{class:"pg-ghost","aria-hidden":"true"});
    if(DL[to.week]) g.append(h("div",{class:"banner",text:t("Deload week. About 60% of the sets, lighter loads, 4 or more reps in reserve.")}));
    if(S.ui.guide) g.append(guideCard());
    var items=itemsAt(to.day,to.week);
    if(!items.length) g.append(h("p",{class:"hint",text:t("No exercises on this day yet. Tap Edit to add some.")}));
    items.forEach(function(ex,i){ g.append(card(ex,i,to.week)); });
  } finally { S.ui.day=keep[0]; S.ui.week=keep[1]; }
  g.querySelectorAll("[id]").forEach(function(e){ e.removeAttribute("id"); });
  GHOSTS[k]=g; return g;
}
function ghostsStale(){ GV++; GHOSTS={}; clearTimeout(ghostT);
  ghostT=setTimeout(function(){ if(PG||stack.length||(S.prefs.swipe||"days")==="off") return; [1,-1].forEach(function(d){ var to=pgNext(d); if(to) ghostBuild(to); }); },350); }
function pgGhost(to){
  var g=ghostBuild(to), y=window.scrollY, yEnd=Math.min(y,pgTop()), b=$("banner");
  g.style.top=(b.offsetTop+(y-yEnd))+"px"; g.style.left=b.offsetLeft+"px"; g.style.width=b.offsetWidth+"px";
  g.style.height=(window.innerHeight+40)+"px"; g.style.transform="translate3d("+(window.innerWidth*2)+"px,0,0)";
  b.parentNode.append(g); return g;
}
function pgMove(x,gx){
  PGPARTS.forEach(function(id){ var el=$(id); el.style.transition="none"; el.style.willChange="transform"; el.style.transform=x?"translate3d("+x+"px,0,0)":""; });
  if(PG&&PG.g){ PG.g.style.transition="none"; PG.g.style.willChange="transform"; PG.g.style.transform="translate3d("+gx+"px,0,0)"; }
}
function pgClear(){ if(PG&&PG.g){ PG.g.remove(); PG.g.style.willChange=""; } PGPARTS.forEach(function(id){ var el=$(id); el.style.transition=""; el.style.transform=""; el.style.willChange=""; }); }
document.addEventListener("pointerdown",function(e){
  if(PG&&PG.busy) return; PG=null;
  if(e.button||stack.length||IP||OPENROW||(S.prefs.swipe||"days")==="off") return;
  if(!e.target.closest("main")||e.target.closest("input,textarea,select,.seg")) return;
  PG={from:S.ui.day,x:e.clientX,y:e.clientY,pid:e.pointerId,drag:false,lx:e.clientX,lt:Date.now(),vx:0,dir:0,g:null,to:null};
},true);
/* ---- the strip follows the swipe: weeks morph through a ball, days hand over a line and its colour ---- */
function hexRgb(c){ c=String(c||"#000").replace("#",""); if(c.length===3) c=c.replace(/./g,"$&$&"); var n=parseInt(c,16); return [n>>16&255,n>>8&255,n&255]; }
function mixHex(a,b,p){ var x=hexRgb(a), y=hexRgb(b); return "rgb("+x.map(function(v,i){ return Math.round(v+(y[i]-v)*p); }).join(",")+")"; }
function boxIn(el,cont){ var r=el.getBoundingClientRect(), c=cont.getBoundingClientRect(); return {l:r.left-c.left+cont.scrollLeft-cont.clientLeft,t:r.top-c.top+cont.scrollTop-cont.clientTop,w:r.width,h:r.height}; }
function ease(q){ return q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2; }
function mxInit(to){
  var mode=S.prefs.swipe||"days", M={mode:mode,to:to};
  if(mode==="days"){
    var c=$("days"), bs=[].slice.call(c.querySelectorAll(".day")), ia=DAYS.indexOf(meta(S.ui.day)), ib=DAYS.indexOf(meta(to.day));
    var A=bs[ia], B=bs[ib]; if(!A||!B) return null;
    M.c=c; M.A=A; M.B=B; M.a=boxIn(A,c); M.b=boxIn(B,c); M.la=boxIn(A.querySelector("b"),c); M.lb=boxIn(B.querySelector("b"),c);
    M.ca=meta(S.ui.day).color; M.cb=meta(to.day).color; M.oa=meta(S.ui.day).on; M.ob=meta(to.day).on;
    M.fa=h("i",{class:"mxfill"}); M.fb=h("i",{class:"mxfill"});
    var NS="http://www.w3.org/2000/svg"; M.ln=document.createElementNS(NS,"svg"); M.ln.setAttribute("class","mxline"); M.path=document.createElementNS(NS,"path"); M.ln.append(M.path);
    M.ln.style.width=c.scrollWidth+"px"; M.ln.style.height=c.scrollHeight+"px";
    c.append(M.fa,M.fb,M.ln); c.classList.add("mx"); A.classList.add("mxa"); B.classList.add("mxa");
  } else {
    var c2=$("weeks"), ws=[].slice.call(c2.querySelectorAll(".wk")), s0=(blockOf(S.ui.week)-1)*BLOCK;
    var A2=ws[S.ui.week-s0-1], B2=ws[to.week-s0-1]; if(!A2||!B2) return null;
    M.c=c2; M.a=boxIn(A2,c2); M.b=boxIn(B2,c2); M.blob=h("i",{class:"mxfill blob"}); c2.append(M.blob); c2.classList.add("mx");
  }
  var tgt=M.mode==="days"?M.B:B2; M.s0=M.c.scrollLeft; M.s1=M.c.scrollWidth>M.c.clientWidth?Math.max(0,Math.min(M.c.scrollWidth-M.c.clientWidth,tgt.offsetLeft-M.c.clientWidth/2+tgt.offsetWidth/2)):M.s0;
  return M;
}
function mxDraw(M,p){ if(!M) return; p=Math.max(0,Math.min(1,p));
  if(M.s1!==M.s0) M.c.scrollLeft=M.s0+(M.s1-M.s0)*p;
  if(M.mode==="days"){
    /* worked out as if moving right; a swipe to the previous day is the mirror image.
       The line's tail wipes the old colour out of its cell and leaves that day's own underline drawn behind it;
       its tip paints the new colour into the next cell and takes over that day's underline. */
    var sg=M.b.l>=M.a.l?1:-1, mir=function(x){ return sg>0?x:{l:-(x.l+x.w),w:x.w}; }, un=function(l,r){ return sg>0?[l,r]:[-r,-l]; };
    var a=mir(M.a), b=mir(M.b), la0=mir(M.la), lb0=mir(M.lb), tail=la0.l+(lb0.l-la0.l)*p, tip=la0.l+la0.w+((lb0.l+lb0.w)-(la0.l+la0.w))*p;
    var back=a.l+(tail-la0.l)*(a.w/Math.max(1,a.l+a.w-la0.l)), front=b.l+(tip-b.l)*(b.w/Math.max(1,lb0.l+lb0.w-b.l));
    var spans=[un(back,a.l+a.w),un(b.l,tip>b.l?front:b.l)];
    [[M.fa,M.a,M.ca,spans[0]],[M.fb,M.b,M.cb,spans[1]]].forEach(function(z){ var f=z[0], x=z[1], l=Math.max(z[3][0],x.l), r=Math.min(z[3][1],x.l+x.w);
      if(r-l<0.5){ f.style.display="none"; return; }
      f.style.display=""; f.style.left=l+"px"; f.style.width=(r-l)+"px"; f.style.top=x.t+"px"; f.style.height=x.h+"px"; f.style.background=z[2];
      var rl=l<=x.l+0.5?6:0, rr=r>=x.l+x.w-0.5?6:0; f.style.borderRadius=rl+"px "+rr+"px "+rr+"px "+rl+"px"; });
    /* own underlines: the old day's grows behind the tail, the new day's is eaten by the tip */
    var ua=un(la0.l,Math.min(Math.max(tail,la0.l),la0.l+la0.w)), ub=un(Math.max(Math.min(tip,lb0.l+lb0.w),lb0.l),lb0.l+lb0.w);
    function clip(btn,box,v){ var L=Math.max(0,v[0]-box.l), R=Math.max(0,box.l+box.w-v[1]); if(v[1]-v[0]<0.5){ L=box.w; R=0; }
      btn.style.setProperty("--ul",L+"px"); btn.style.setProperty("--ur",R+"px"); }
    clip(M.A,M.la,ua); clip(M.B,M.lb,ub);
    /* the moving line rides a smooth curve between the two underlines, so a cell with a weekday (higher line) joins one without */
    var la=M.la, lb=M.lb, ya=la.t+la.h-1.5, yb=lb.t+lb.h-1.5, x0=la.l+(lb.l-la.l)*p, x1=la.l+la.w+((lb.l+lb.w)-(la.l+la.w))*p;
    var Lb=la.l<lb.l?la:lb, Rb=la.l<lb.l?lb:la, yL=la.l<lb.l?ya:yb, yR=la.l<lb.l?yb:ya, g0=Lb.l+Lb.w, g1=Math.max(g0+1,Rb.l);
    var curve=function(x){ var u=Math.max(0,Math.min(1,(x-g0)/(g1-g0))); u=u*u*u*(u*(u*6-15)+10); return yL+(yR-yL)*u; };
    var pts=[], n=28, a0=x0+1.5, a1=Math.max(a0,x1-1.5); for(var k=0;k<=n;k++){ var xx=a0+(a1-a0)*k/n; pts.push((k?"L":"M")+xx.toFixed(1)+" "+curve(xx).toFixed(1)); }
    M.path.setAttribute("d",pts.join("")); M.path.setAttribute("stroke",mixHex(M.oa,M.ob,p));
    var pc=Math.round(p*32)/32; if(pc!==M.pc){ M.pc=pc; var root=document.documentElement.style; root.setProperty("--day",mixHex(M.ca,M.cb,pc)); root.setProperty("--on",mixHex(M.oa,M.ob,pc)); }
  } else {
    var D=20, A=M.a, B=M.b, mid={x:(A.l+A.w/2+B.l+B.w/2)/2,y:(A.t+A.h/2+B.t+B.h/2)/2}, from,to,q;
    if(p<=.5){ from=A; q=ease(p/.5); to=null; } else { from=B; q=ease((1-p)/.5); }
    var cx2=(from.l+from.w/2)+(mid.x-(from.l+from.w/2))*q, cy=(from.t+from.h/2)+(mid.y-(from.t+from.h/2))*q;
    var bw=from.w+(D-from.w)*q, bh=from.h+(D-from.h)*q, rad=6+(D/2-6)*q, bl=M.blob.style;
    bl.left=(cx2-bw/2)+"px"; bl.top=(cy-bh/2)+"px"; bl.width=bw+"px"; bl.height=bh+"px"; bl.borderRadius=rad+"px"; bl.background="var(--day)";
  }
}
function dayFadeIn(keys){ if(!keys) return; requestAnimationFrame(function(){
  var fc=$("dayFocus"); fc.style.transition="none"; fc.style.opacity="0"; void fc.offsetWidth; fc.style.transition="opacity .45s ease"; fc.style.opacity=""; setTimeout(function(){ fc.style.transition=""; },500); [].slice.call($("days").querySelectorAll(".day")).forEach(function(b,i){
    if(keys.indexOf(DAYS[i]&&DAYS[i].key)<0) return; var sp=b.querySelector("span"); if(!sp||!sp.textContent) return;
    sp.style.transition="none"; sp.style.opacity="0"; void sp.offsetWidth; sp.style.transition="opacity .45s ease"; sp.style.opacity="";
    setTimeout(function(){ sp.style.transition=""; },500); }); }); }
function mxClear(M,keep){ if(!M) return; [M.fa,M.fb,M.ln,M.blob].forEach(function(e){ if(e) e.remove(); }); M.c.classList.remove("mx");
  if(M.mode==="days"&&!keep) dayFadeIn([S.ui.day,M.to.day]);
  if(M.A){ M.A.classList.remove("mxa"); M.A.style.removeProperty("--ul"); M.A.style.removeProperty("--ur"); } if(M.B){ M.B.classList.remove("mxa"); M.B.style.removeProperty("--ul"); M.B.style.removeProperty("--ur"); } if(!keep){ M.c.scrollLeft=M.s0; applyColor(); } }
/* settle the page and the strip together, frame by frame */
function pgTween(g,x0,x1,dur,done){ var W=window.innerWidth, t0=performance.now();
  function f(now){ var q=Math.min(1,Math.max(0,(now-t0)/dur)), e=1-Math.pow(1-q,4), x=x0+(x1-x0)*e;
    pgMove(x,x+g.dir*W); mxDraw(g.mx,Math.abs(x)/W);
    if(q<1) requestAnimationFrame(f); else done(); }
  requestAnimationFrame(f); }

function pgFrame(){ var g=PG; if(!g||g.busy) return; g.raf=0;
  var dx=g.dx, dir=dx<0?1:-1, W=window.innerWidth;
  if(dir!==g.dir){ if(g.g) g.g.remove(); mxClear(g.mx); g.dir=dir; g.to=pgNext(dir); g.g=g.to?pgGhost(g.to):null; g.mx=g.to?mxInit(g.to):null; }
  if(g.to){ pgMove(dx,dx+dir*W); mxDraw(g.mx,Math.abs(dx)/W); } else pgMove(dx*0.3,0); }
document.addEventListener("pointermove",function(e){
  if(!PG||PG.busy||e.pointerId!==PG.pid) return;
  var dx=e.clientX-PG.x, dy=e.clientY-PG.y;
  if(!PG.drag){ if(Math.abs(dx)<10&&Math.abs(dy)<10) return; if(Math.abs(dy)*1.2>Math.abs(dx)){ PG=null; return; } PG.drag=true; }
  var now=Date.now(); if(now>PG.lt){ PG.vx=(e.clientX-PG.lx)/(now-PG.lt); PG.lx=e.clientX; PG.lt=now; }
  PG.dx=dx; e.preventDefault();
  if(!PG.raf) PG.raf=requestAnimationFrame(pgFrame);
},{passive:false});
function pgEnd(e){
  if(!PG||PG.busy||(e&&e.pointerId!==PG.pid)) return; var g=PG; if(!g.drag){ PG=null; return; }
  pgEat=true; setTimeout(function(){ pgEat=false; },80);
  var W=window.innerWidth, dx=e.clientX-g.x, dir=g.dir;
  var go=g.to&&e.type==="pointerup"&&(Math.abs(dx)>W*0.25||(Math.abs(g.vx)>0.4&&Math.abs(dx)>30&&(g.vx<0)===(dir>0)));
  if(g.raf){ cancelAnimationFrame(g.raf); g.raf=0; pgFrame(); }
  g.busy=true; var x0=g.to?dx:dx*0.3;
  if(!go){ pgTween(g,x0,0,280,function(){ mxClear(g.mx); pgClear(); PG=null; }); return; }
  var rest=W-Math.abs(x0), sp=Math.max(0.6,Math.abs(g.vx)), dur=Math.max(170,Math.min(380,rest/sp*1.8));
  pgTween(g,x0,-dir*W,dur,function(){
    var gvt=g.g.getBoundingClientRect().top;
    S.ui.day=g.to.day; S.ui.week=g.to.week; persist();
    mxClear(g.mx,true); pgClear(); renderAll(); if(g.mx&&g.mx.mode==="days") dayFadeIn([g.to.day,g.from]);
    var nt=$("banner").getBoundingClientRect().top+window.scrollY; window.scrollTo(0,Math.max(0,nt-gvt)); hdrUpdate();
    PG=null;
  });
}
document.addEventListener("pointerup",pgEnd,true); document.addEventListener("pointercancel",pgEnd,true);
document.addEventListener("click",function(e){ if(pgEat){ e.preventDefault(); e.stopPropagation(); } },true);
$("swRst").addEventListener("change",function(){ S.prefs.reset=this.checked; persist(); settingsDraw(); });
$("swSound").addEventListener("change",function(){ S.prefs.sound=this.checked; persist(); settingsDraw(); if(this.checked){ unlockAudio(); beep(); } });
$("vol").addEventListener("input",function(){ S.prefs.vol=+this.value; this.style.setProperty("--v",((this.value-5)/95*100)+"%"); });
$("vol").addEventListener("change",function(){ S.prefs.vol=+this.value; persist(); unlockAudio(); beep(true); });
$("swSilent").addEventListener("change",function(){ S.prefs.silent=this.checked; persist(); settingsDraw(); unlockAudio(); beep(true); });
Array.prototype.forEach.call(document.querySelectorAll("#segSwb button"),function(b){ b.addEventListener("click",function(){ S.prefs.swIcons=b.dataset.v==="icons"; persist(); settingsDraw(); swDraw(); }); });
Array.prototype.forEach.call(document.querySelectorAll("#segUnit button"),function(b){ b.addEventListener("click",function(){ S.prefs.unit=b.dataset.v; persist(); settingsDraw(); renderAll(); }); });
Array.prototype.forEach.call(document.querySelectorAll("#segClock button"),function(b){ b.addEventListener("click",function(){ S.prefs.clock=b.dataset.v; touch(); settingsDraw(); swDraw(); }); });
$("exportClose").addEventListener("click",function(){ closeView("exportView"); });
$("shareTable").addEventListener("click",function(){ openTable("share"); });
$("copyTable").addEventListener("click",function(){ openTable("copy"); });
$("shareBackup").addEventListener("click",function(){ share("hunt-backup-"+today()+".json","application/json",backup(),"Backup"); });
$("copyBackup").addEventListener("click",function(){ copy(backup(),"Backup"); });
$("restoreFile").addEventListener("change",function(){ var f=this.files[0]; if(!f) return; f.text().then(function(txt){ $("restoreText").value=txt; say("restoreMsg",t("File loaded. Tap Restore.")); }); this.value=""; });
var rArmed=null;
$("restoreBtn").addEventListener("click",function(){
  var b=$("restoreBtn");
  if(!rArmed){ b.textContent=t("Tap again to merge"); rArmed=setTimeout(function(){ rArmed=null; b.textContent=t("Restore"); },4000); return; }
  clearTimeout(rArmed); rArmed=null; b.textContent=t("Restore");
  try{
    var o=JSON.parse($("restoreText").value), n=0;
    if(!o||!o.logs||(o.app!=="hunt"&&o.app!=="gymlog")) throw 0;
    if(o.app==="hunt"&&o.programs&&o.programs.length){ S.programs=o.programs;
      S.dayMeta=o.dayMeta||metaFrom(S.programs); S.dayMeta.forEach(function(d){ if(!d.name) d.name=d.key; });
      DAYS=S.dayMeta; if(!meta(S.ui.day)) S.ui.day=DAYS[0].key; if(o.modes) S.modes=o.modes; if(o.prefs) S.prefs=o.prefs; if(o.blocks>S.blocks) S.blocks=o.blocks;
      if(o.plans){ var keep=plan(S.cur); keep.name=o.name||keep.name; S.plans=[keep].concat(o.plans.filter(function(p){ return p.id!==S.cur&&p.dayMeta&&p.programs; })); } }
    Object.keys(o.logs).forEach(function(id){ Object.keys(o.logs[id]).forEach(function(w){ (S.logs[id]=S.logs[id]||{})[w]=o.logs[id][w]; n++; }); });
    if(o.app==="gymlog"&&o.rest) S.programs.forEach(function(p){ p.days.forEach(function(d){ d.items.forEach(function(it){ if(o.rest[it.id]!=null) it.rest=o.rest[it.id]; }); }); });
    touch(); renderAll(); say("restoreMsg",t("Restored {0} logged exercise-weeks.",n)); $("restoreText").value="";
  }catch(e){ say("restoreMsg",t("That isn't a Hunt or Gym day log backup. Paste the whole backup and try again."),true); }
});


/* ---------- first-launch guide ---------- */
function guideCard(){
  var steps=[];
  if(window.navigator.standalone===false) steps.push(t("Install: tap Share in Safari, then Add to Home Screen. Always open Hunt from its icon."));
  steps.push(t("Build your program: pick a day, then tap Edit at the bottom of the list to add exercises with sets, reps and rest."));
  steps.push(t("Log a set: tap Kg, Reps or RIR to scroll the wheels, or Type for the keypad. Tap ✓ when the set is done to start the rest clock."));
  steps.push(t("Settings (the gear): your programs and workout days, rest clock, RIR, units, export and backup."));
  steps.push(t("Your workouts stay on this phone. Save a backup from Settings every week."));
  return h("div",{class:"guide"},h("div",{class:"guide-h"},h("b",{text:t("Welcome to Hunt")}),
      h("button",{class:"btn small",type:"button",text:t("Got it"),onclick:function(){ S.ui.guide=false; persist(); renderList(); }})),
    h("ol",{},steps.map(function(s){ return h("li",{text:s}); })));
}

/* ---------- notes pop-up ---------- */
var NOTE=null;
function noteLabel(text,ref){
  if(text) return h("span",{class:"nt",text:text.split("\n")[0]});
  return h("span",{class:"nt ph",text:ref&&ref.e.note?t("Last: {0}",ref.e.note.split("\n")[0]):t("Add note")});
}
function openNote(ex,w,btn){
  var e=entry(ex,w,false), ref=lastNote(ex,w);
  NOTE={ex:ex,w:w,btn:btn};
  $("noteWeek").textContent=t("Week {0}",w); $("noteTitle").textContent=ex.name;
  $("noteText").value=e&&e.note?e.note:"";
  $("noteLast").hidden=!ref; if(ref){ $("noteLastLbl").textContent=t("Week {0}",ref.week); $("noteLastText").textContent=ref.note; }
  $("noteBg").classList.add("open"); document.body.style.overflow="hidden";
  $("noteText").focus();
}
function lastNote(ex,w){ for(var p=w-1;p>=1;p--){ var e=S.logs[ex.id]&&S.logs[ex.id][p]; if(e&&e.note) return {week:p,note:e.note}; } return null; }
$("noteText").addEventListener("input",function(){ var en=entry(NOTE.ex,NOTE.w,true); en.note=$("noteText").value.replace(/\s+$/,""); stamp(en); touch(); });
function closeNote(){
  if(!NOTE) return; var e=entry(NOTE.ex,NOTE.w,false), b=NOTE.btn;
  b.textContent=""; b.append(noteLabel(e&&e.note,lastRef(NOTE.ex,NOTE.w))); b.classList.toggle("has",!!(e&&e.note));
  $("noteBg").classList.remove("open"); if(!stack.length) document.body.style.overflow=""; $("noteText").blur(); NOTE=null; write();
}
$("noteDone").addEventListener("click",closeNote);
$("noteBg").addEventListener("click",function(e){ if(e.target===$("noteBg")) closeNote(); });

/* ---------- header that compacts into a bar as you scroll ---------- */
var HDR={H:0,min:0,p:-1};
function hdrMeasure(){
  var hd=$("hdr"); hd.style.height="auto"; hd.style.setProperty("--p","0"); hd.classList.remove("compact");
  $("h1").style.fontSize=""; $("eyebrow").style.maxHeight=""; $("dayFocus").style.maxHeight=""; $("panel").style.padding="";
  HDR.H=hd.offsetHeight; $("hdrSpacer").style.height=HDR.H+"px";
  HDR.min=$("panel").offsetTop+52+8; HDR.p=-1; hdrUpdate();
}
function hdrUpdate(){
  var range=Math.max(1,HDR.H-HDR.min), p=Math.min(1,Math.max(0,window.scrollY/range));
  if(p===HDR.p) return; HDR.p=p;
  var q=Math.min(1,Math.max(0,(p-0.45)/0.55)), hd=$("hdr");
  hd.style.height=(HDR.H-range*p)+"px";
  hd.style.setProperty("--p",p.toFixed(3)); hd.style.setProperty("--q",q.toFixed(3)); $("h1wk").style.display=q>0?"":"none";
  $("h1").style.fontSize=(40-19*p)+"px";
  $("eyebrow").style.maxHeight=(18*(1-Math.min(1,p*1.6)))+"px";
  $("dayFocus").style.maxHeight=(22*(1-Math.min(1,p*1.6)))+"px";
  $("panel").style.padding=(9*q)+"px "+(10*q)+"px "+(9*q)+"px "+(14*q)+"px";
  hd.classList.toggle("compact",q>0.6);
}
var hdrRaf=0;
addEventListener("scroll",function(){ if(!hdrRaf) hdrRaf=requestAnimationFrame(function(){ hdrRaf=0; hdrUpdate(); }); },{passive:true});
addEventListener("resize",function(){ hdrMeasure(); });
$("panel").addEventListener("click",function(e){ if($("hdr").classList.contains("compact")&&!e.target.closest("#settingsBtn")) window.scrollTo({top:0,behavior:"smooth"}); });


/* ---------- languages ---------- */
var LANG="en", DEC=".", LNAME={en:"English",it:"Italiano",es:"Español",de:"Deutsch"};
function detectLang(){ var l=((navigator.languages&&navigator.languages[0])||navigator.language||"en").slice(0,2).toLowerCase(); return LNAME[l]?l:"en"; }
function t(s){ var d=(window.I18N&&I18N[LANG])||{}, out=d[s]!=null?d[s]:s, a=arguments;
  return out.replace(/\{(\d)\}/g,function(_,i){ var v=a[+i+1]; return v==null?"":String(v); }); }
var WD_LONG={Mon:"Monday",Tue:"Tuesday",Wed:"Wednesday",Thu:"Thursday",Fri:"Friday",Sat:"Saturday",Sun:"Sunday"};
function wdU(d){ return d?t("wd:"+d)!=="wd:"+d?t("wd:"+d):d:""; }
function wdLong(d){ return t(WD_LONG[d]); }
var STATIC=null;
function collectStatic(){
  STATIC=[]; var walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,null);
  var n; while((n=walk.nextNode())){ var s=n.nodeValue.trim(); if(s&&/[A-Za-z]{2}/.test(s)&&!n.parentNode.closest("script")) STATIC.push({n:n,en:s,raw:n.nodeValue}); }
  document.querySelectorAll("[aria-label],[placeholder]").forEach(function(e){
    ["aria-label","placeholder"].forEach(function(a){ var v=e.getAttribute(a); if(v) STATIC.push({e:e,a:a,en:v}); }); });
}
var SMALLW=/^(a|an|and|as|at|but|by|for|in|nor|of|on|or|per|the|to|vs|via)$/i;
function titleCase(str){ var w=str.split(" "); return w.map(function(x,i){ if(!x) return x; if(i>0&&i<w.length-1&&SMALLW.test(x)) return x.toLowerCase();
  return x.split("-").map(function(y,k){ return (k>0&&SMALLW.test(y))?y:y.charAt(0).toUpperCase()+y.slice(1); }).join("-"); }).join(" "); }
function settingsLabel(n){ var pe=n.parentNode; return pe&&pe.classList&&pe.classList.contains("rl")&&pe.closest(".view.ios")&&!pe.closest(".act"); }
function applyStatic(){ STATIC.forEach(function(x){ var v=t(x.en); if(x.n){ var tx=x.raw.replace(x.en,v); if(LANG==="en"&&settingsLabel(x.n)) tx=titleCase(tx); x.n.nodeValue=tx; } else x.e.setAttribute(x.a,v); }); }
function setLang(){
  var p=(S&&S.prefs&&S.prefs.lang)||"auto"; LANG=p==="auto"?detectLang():p; DEC=LANG==="en"?".":",";
  document.documentElement.lang=LANG; applyStatic(); renderAll(); swDraw(); if(typeof settingsDraw==="function") settingsDraw(); fitTitles(); if(typeof gearMode==="function") gearMode();
}

/* ---------- misc ---------- */
var tT=null;
function toast(t){ var x=$("toast"); x.textContent=t; x.classList.add("on"); clearTimeout(tT); tT=setTimeout(function(){ x.classList.remove("on"); },1800); }
document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&$("tsBg").classList.contains("open")){ closeTable(); return; } if(e.key==="Escape"&&$("asBg").classList.contains("open")){ asClose(); return; } if(e.key==="Escape"&&IP){ inlineClose(false); return; } if(e.key==="Escape"&&PK){ closePicker(false); return; } if(e.key==="Escape"&&NOTE){ closeNote(); return; } if(e.key==="Escape"&&stack.length){ closeView(stack[stack.length-1]); } });
function renderAll(){ renderPicker(); renderList(); ghostsStale(); var y=window.scrollY; if(y<5) hdrMeasure(); else hdrUpdate(); }

/* ---------- sliding thumb for every segmented control ---------- */
var segRO=window.ResizeObserver?new ResizeObserver(function(es){ es.forEach(function(e){ segPos(e.target,false); }); }):null;
function segInit(seg){ if(!seg._th){ seg._th=h("i",{class:"segth","aria-hidden":"true"}); if(segRO) segRO.observe(seg); } if(seg._th.parentNode!==seg) seg.prepend(seg._th); segPos(seg,false); }
function segPos(seg,anim){
  var th=seg._th; if(!th) return; var b=seg.querySelector('button[aria-checked="true"]');
  if(!b||!seg.offsetWidth){ if(!b) th.style.opacity="0"; return; }
  if(!anim||th.style.opacity!=="1") th.style.transition="none";
  th.style.opacity="1"; th.style.width=b.offsetWidth+"px"; th.style.height=b.offsetHeight+"px"; th.style.transform="translate("+b.offsetLeft+"px,"+b.offsetTop+"px)";
  if(th.style.transition==="none"){ void th.offsetWidth; th.style.transition=""; }
}
function segAll(){ document.querySelectorAll(".seg").forEach(segInit); }
new MutationObserver(function(ms){ var todo=[];
  ms.forEach(function(m){ var seg=m.target.closest&&m.target.closest(".seg"); if(!seg) return;
    if(m.type==="childList"&&seg._th&&seg._th.parentNode!==seg) seg.prepend(seg._th);
    if(todo.indexOf(seg)<0) todo.push(seg); });
  todo.forEach(function(seg){ if(!seg._th) segInit(seg); else segPos(seg,true); });
}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["aria-checked"]});
collectStatic(); load(); applyFont(); setLang(); swLoop(); wake(); iconStartup(); segAll();
/* first launch: the starter days take the phone's language (Giorno 1, Día 1, Tag 1) */
if(FRESH){ S.dayMeta.forEach(function(d,i){ d.name=t("Day {0}",i+1); }); DAYS=S.dayMeta; touch(); renderAll(); }
if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost")) navigator.serviceWorker.register("sw.js").catch(function(){});
})();

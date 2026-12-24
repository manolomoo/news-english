/* 貴婦新聞沙龍・沙龍遊樂場（salon-arcade.js）
   五款街機：精品消消樂、下午茶記憶翻牌、單字雨、60 秒限時挑戰、無限生存模式。
   全部透過 SalonP2（salon-p2-common.js）取素材、給 XP、記錯題、存最佳紀錄。 */
(function(){
"use strict";
const P2=window.SalonP2;if(!P2)return;
const fmtT=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const hearts=(n,max)=>Array.from({length:max||3},(_,i)=>`<span class="${i<n?"":"off"}">${i<n?"❤️":"🤍"}</span>`).join("");
/* 同一組裡中文、英文都不能撞 */
function uniqueSet(list,n,used){const out=[],zs=new Set(),ws=new Set();for(const v of list){if(used&&used.has(v.k+v.uid))continue;if(zs.has(v.zs)||ws.has(v.w.toLowerCase()))continue;zs.add(v.zs);ws.add(v.w.toLowerCase());out.push(v);if(out.length>=n)break}return out}

/* ============ 1. 精品消消樂 ============ */
const MOT=["👜","🫧","🧴","💎","💍","🎀","👠","🕶️"];
P2.reg({id:"match",tab:"arcade",ico:"💎",cls:"c-match",name:"精品消消樂",desc:"英文精品卡配中文精品卡，連擊越多倍率越高",
 rules:["點一張英文卡、再點一張中文卡，意思對就成對消除","連續配對會累積連擊倍率 ×1.5、×2…","共 3 輪，每輪越快完成，時間獎勵越多"],
 bestText:b=>b&&b.score!=null?b.score+" 分・最高連擊 "+(b.combo||0):"",
 start(c){const{s,D,el,esc,shuf}=c;const R=3,N=5;let round=0,score=0,combo=0,maxC=0,miss=0,tR=0,tAll=Date.now();const used=new Set(),missed=new Set();
  const pool=shuf(D.V.filter(v=>v.w.length<=30));
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip" id="mR"></span><span class="p2-chip gold" id="mS">0</span><span class="p2-chip" id="mT">0:00</span><span class="p2-combo" id="mC"></span>${c.ladyHTML("p2")}</div><div class="p2-mgrid" id="mG"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  s.every(1000,()=>{$("mT").textContent=fmtT((Date.now()-tR)/1000)});
  const mult=()=>1+Math.min(4,Math.floor(combo/2))*.5;
  function hud(){$("mR").textContent="第 "+(round+1)+" / "+R+" 輪";$("mS").textContent=score;const m=mult();const cc=$("mC");cc.textContent=combo>=2?"🔥 ×"+m+"（"+combo+" 連擊）":"";cc.classList.toggle("on",combo>=2)}
  function deal(){let set=uniqueSet(pool,N,used);if(set.length<N){used.clear();set=uniqueSet(shuf(pool),N)}set.forEach(v=>used.add(v.k+v.uid));
   const en=shuf(set.map((v,i)=>i)),zh=shuf(set.map((v,i)=>i));tR=Date.now();let sel={e:null,z:null},left=set.length,lock=false;
   $("mG").innerHTML=`<div class="p2-mcol">${en.map((i,j)=>`<button type="button" class="p2-lux en" data-i="${i}"><span class="mo" aria-hidden="true">${MOT[(j+round)%MOT.length]}</span><span class="tx">${esc(set[i].w)}</span></button>`).join("")}</div>
    <div class="p2-mcol">${zh.map((i,j)=>`<button type="button" class="p2-lux zh" data-i="${i}"><span class="mo" aria-hidden="true">${MOT[(j+3+round)%MOT.length]}</span><span class="tx">${esc(set[i].zs)}</span></button>`).join("")}</div>`;
   hud();
   $("mG").querySelectorAll(".p2-lux").forEach(b=>b.onclick=()=>{if(lock||b.classList.contains("gone"))return;const isE=b.classList.contains("en");const k=isE?"e":"z";
    $("mG").querySelectorAll(".p2-lux."+(isE?"en":"zh")).forEach(x=>x.classList.remove("sel"));if(sel[k]===b){sel[k]=null;return}sel[k]=b;b.classList.add("sel");
    if(isE&&set[+b.dataset.i].au)c.say(set[+b.dataset.i].au);
    if(sel.e&&sel.z){const ei=+sel.e.dataset.i,zi=+sel.z.dataset.i;const A=sel.e,B=sel.z;sel={e:null,z:null};
     if(ei===zi){const v=set[ei];combo++;maxC=Math.max(maxC,combo);const pts=Math.round(100*mult());score+=pts;[A,B].forEach(x=>{x.classList.remove("sel");x.classList.add("pop")});
      c.burst(B,10,["💎","✨","💍","✨"]);c.floatXP(B,"+"+pts);c.sfx("match");c.award(v,!missed.has(v.k+v.uid));
      if(combo>=3){c.lady(combo>=5?"big":"dance",1300);c.bub(combo>=5?"太優雅了！":"連擊！")}else c.lady("cheer",800);
      s.after(380,()=>{A.classList.add("gone");B.classList.add("gone")});left--;hud();
      if(!left){const secs=(Date.now()-tR)/1000;const bonus=200+Math.max(0,Math.round(45-secs))*5;score+=bonus;hud();c.sfx("clear");c.toast("第 "+(round+1)+" 輪完成！獎勵 +"+bonus);c.lady("big",1400);
       round++;lock=true;s.after(1000,()=>{if(round>=R)end();else deal()})}}
     else{const v=set[ei];combo=0;miss++;hud();[A,B].forEach(x=>{x.classList.remove("sel","shake");void x.offsetWidth;x.classList.add("shake")});c.sfx("bad");c.lady("angry",900);c.bub("配錯了～",true);
      if(!missed.has(v.k+v.uid)){missed.add(v.k+v.uid);c.wrongV(v,"en_to_zh");c.award(v,false)}s.after(450,()=>{A.classList.remove("shake");B.classList.remove("shake")})}}})}
  c.award=(v,ok)=>s.award(v,ok,"vocab");
  function end(){const secs=Math.round((Date.now()-tAll)/1000);c.finish({title:"💎 精品全數配對！",sub:"3 輪精品配對完成",score,rec:{score,combo:maxC},spec:{score:"max",combo:"max"},
   kpi:[["最高連擊",maxC],["配錯",miss],["總用時",fmtT(secs)]]})}
  deal()}});

/* ============ 2. 下午茶記憶翻牌 ============ */
const BACKS=["🥐","🥂","🫖","☕","🧁","🍰","🍓","🫧","👜","🍪","🌹","💍"];
P2.reg({id:"memory",tab:"arcade",ico:"🫖",cls:"c-memory",name:"下午茶記憶翻牌",desc:"翻開下午茶點心牌，找出英文和中文的一對",
 rules:["每次翻兩張：一張英文、一張中文，意思相同就配成一對","配對成功會聽到 Andrew 的發音","步數越少星星越多（4×3＝6 對、4×4＝8 對）"],
 bestText:b=>{if(!b)return"";const a=[];if(b.e6&&b.e6.moves)a.push("6 對 "+b.e6.moves+" 步");if(b.e8&&b.e8.moves)a.push("8 對 "+b.e8.moves+" 步");return a.join("・")},
 introOpts:pf=>`<div class="p2-diff" role="group" aria-label="難度"><button type="button" class="p2-wb${pf.memDiff===6?" on":""}" data-d="6" aria-pressed="${pf.memDiff===6}">🫖 4×3（6 對）</button><button type="button" class="p2-wb${pf.memDiff===8?" on":""}" data-d="8" aria-pressed="${pf.memDiff===8}">🥂 4×4（8 對）</button></div>`,
 bindIntro(el){el.querySelectorAll(".p2-diff .p2-wb").forEach(b=>b.onclick=()=>{P2.setPref("memDiff",+b.dataset.d);el.querySelectorAll(".p2-diff .p2-wb").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)})})},
 start(c){const{s,D,el,esc,shuf}=c;const N=c.prefs().memDiff;const short=shuf(D.V.filter(v=>v.w.length<=16&&v.zs.length<=10));let set=uniqueSet(short,N);if(set.length<N)set=uniqueSet(shuf(D.V),N);
  const cards=shuf(set.flatMap((v,i)=>[{i,en:1},{i,en:0}]));let open=[],lock=false,moves=0,found=0,streak=0;const t0=Date.now();
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip">👣 <b id="fM">0</b> 步</span><span class="p2-chip">💞 <b id="fF">0</b>/${set.length}</span><span class="p2-chip" id="fT">0:00</span>${c.ladyHTML("p2")}</div>
   <div class="p2-fgrid r${N===6?3:4}" id="fG">${cards.map((k,j)=>{const v=set[k.i];return`<button type="button" class="p2-fc" data-j="${j}" aria-label="翻牌 ${j+1}"><span class="p2-fci"><span class="p2-face back" aria-hidden="true">${BACKS[j%BACKS.length]}</span><span class="p2-face front ${k.en?"en":"zh"}"><span class="tx">${esc(k.en?v.w:v.zs)}</span>${k.en&&v.au?`<span class="p2-fau" data-say="${esc(v.au)}" role="button" aria-label="播放">🔊</span>`:""}</span></span></button>`}).join("")}</div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);s.every(1000,()=>{$("fT").textContent=fmtT((Date.now()-t0)/1000)});
  $("fG").addEventListener("click",e=>{const au=e.target.closest(".p2-fau");const b=e.target.closest(".p2-fc");if(!b)return;
   if(au&&b.classList.contains("up")){e.stopPropagation();c.say(au.dataset.say);return}
   if(lock||b.classList.contains("up"))return;b.classList.add("up");b.setAttribute("aria-label",b.querySelector(".tx").textContent);const k=cards[+b.dataset.j];if(k.en&&set[k.i].au)c.say(set[k.i].au);
   open.push(b);if(open.length<2)return;moves++;$("fM").textContent=moves;const[A,B]=open;open=[];const ka=cards[+A.dataset.j],kb=cards[+B.dataset.j];
   if(ka.i===kb.i&&ka.en!==kb.en){const v=set[ka.i];found++;streak++;$("fF").textContent=found;A.classList.add("got");B.classList.add("got");c.sfx("match");c.burst(B,10,["✨","🫖","💎"]);c.say(v.au);s.award(v,true,"vocab");
    c.lady(streak>=2?"dance":"cheer",1100);if(streak>=2)c.bub("連續配對！");if(found===set.length){lock=true;s.after(900,end)}}
   else{streak=0;lock=true;c.sfx("bad");s.after(850,()=>{[A,B].forEach(x=>{x.classList.remove("up");x.setAttribute("aria-label","翻牌")});lock=false})}});
  function end(){const secs=Math.round((Date.now()-t0)/1000);const stars=moves<=Math.ceil(N*1.5)?3:moves<=Math.ceil(N*2.2)?2:1;c.lady("big",1500);
   /* 最佳步數依難度分開存（best.memory.e6／e8） */
   c.finish({title:"🫖 下午茶全部配對！",sub:(N===6?"4×3":"4×4")+"・"+N+" 對",stars,score:moves,scoreLabel:"使用步數",scoreText:moves+" 步",
    rec:{moves,time:secs,stars},spec:{moves:"min",time:"min",stars:"max"},bestSub:"e"+N,kpi:[["星等","★".repeat(stars)],["用時",fmtT(secs)]]})}
 }});

/* ============ 3. 單字雨 ============ */
P2.reg({id:"rain",tab:"arcade",ico:"🌧️",cls:"c-rain",name:"單字雨",desc:"英文單字從香檳金天空落下，點下方中文把它們接住",
 rules:["點下面的中文意思，就能打掉最下面那個單字","單字掉到底或點錯，會失去一顆心（共 3 顆）","速度會慢慢變快；可以隨時暫停"],
 bestText:b=>b&&b.score!=null?b.score+" 分・接住 "+(b.zaps||0)+" 個":"",
 start(c){const{s,D,el,esc,shuf}=c;
  const pool=shuf(D.V.filter(v=>v.w.length<=24));let qi=0;
  el.innerHTML=`<div class="p2-hud"><span class="sl-hearts" id="rH">${hearts(3)}</span><span class="p2-chip gold" id="rS">0</span><span class="p2-combo" id="rC"></span><button type="button" class="p2-pause" id="rP" aria-label="暫停">⏸</button>${c.ladyHTML("p2")}</div>
   <div class="p2-sky" id="rSky"><div class="p2-skyf" aria-hidden="true"></div><div class="p2-ground" aria-hidden="true"></div><div class="p2-pov" id="rOv" hidden><div><b>⏸ 暫停中</b><button type="button" class="sl-btn go" id="rGo">▶ 繼續</button></div></div></div>
   <div class="p2-ropts" id="rO">${[0,1,2,3].map(i=>`<button type="button" class="sl-opt p2-ro" data-i="${i}"></button>`).join("")}</div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);const sky=$("rSky");
  const W0=sky.clientWidth;const lanes=W0<520?3:4;
  const H=()=>sky.clientHeight;
  let drops=[],opts=[null,null,null,null],hp=3,score=0,combo=0,maxC=0,zaps=0,paused=false,over=false,last=0,acc=2.2,lv=0;
  /* v52 自動唸：最下面（目前目標）的單字換人時唸一次；兩次之間至少 1.2 秒，不排隊補播舊目標 */
  let saidT=null,sayAt=-1e9;const GAP=1200;
  function autoTarget(){if(paused||over)return;let t=null;for(const d of drops)if(d.y>=0&&(!t||d.y>t.y))t=d;if(!t||t===saidT)return;const now=performance.now();if(now-sayAt<GAP)return;
   saidT=t;if(!t.v.au||!c.hasA(t.v.au))return;sayAt=now;c.autoSay(t.v.au,()=>!paused&&!over&&drops.indexOf(t)>=0,0)}
  const laneW=()=>sky.clientWidth/lanes;
  function nextWord(){for(let g=0;g<pool.length;g++){const v=pool[qi++%pool.length];if(!drops.some(d=>d.v.zs===v.zs||d.v.w===v.w))return v}return null}
  function spawn(){const free=[...Array(lanes).keys()].filter(l=>!drops.some(d=>d.lane===l&&d.y<90));if(!free.length)return;const v=nextWord();if(!v)return;const lane=free[Math.floor(Math.random()*free.length)];
   const e=document.createElement("div");e.className="p2-drop";e.textContent=v.w;e.style.width=(laneW()-10)+"px";sky.appendChild(e);const d={v,lane,y:-e.offsetHeight-4,el:e,h:e.offsetHeight};drops.push(d);place(d);fillOpts()}
  function place(d){d.el.style.transform=`translate3d(${d.lane*laneW()+5}px,${d.y}px,0)`}
  function fillOpts(){const act=drops.slice().sort((a,b)=>b.y-a.y);const need=[...new Set(act.slice(0,2).map(d=>d.v.zs))];const live=new Set(act.map(d=>d.v.zs));
   need.forEach(z=>{if(opts.indexOf(z)>=0)return;let slot=opts.findIndex(o=>o==null||!live.has(o));if(slot<0)slot=opts.findIndex(o=>need.indexOf(o)<0);if(slot>=0)opts[slot]=z});
   for(let i=0;i<4;i++){if(opts[i]==null){const cand=c.shuf(D.V).find(v=>opts.indexOf(v.zs)<0&&!drops.some(d=>d.v.w===v.w));if(cand)opts[i]=cand.zs}}
   el.querySelectorAll(".p2-ro").forEach((b,i)=>{if(b.textContent!==opts[i]){b.textContent=opts[i]||"";b.classList.remove("wrong","right")}})}
  function speedNow(){return H()/Math.max(5,12-lv*.7)}
  function loop(ts){if(paused||over)return;const dt=last?Math.min(.05,(ts-last)/1000):0;last=ts;acc+=dt;
   const iv=Math.max(1.3,3-lv*.18);if(acc>=iv&&drops.length<lanes){acc=0;spawn()}
   const sp=speedNow(),h=H();for(const d of drops.slice()){d.y+=sp*dt;place(d);if(d.y+d.h>=h-6)missDrop(d)}
   if(!over){autoTarget();s.raf(loop)}}
  function hud(){$("rH").innerHTML=hearts(hp);$("rS").textContent=score;const cc=$("rC");cc.textContent=combo>=2?"🔥 "+combo:"";cc.classList.toggle("on",combo>=2)}
  function remove(d){drops=drops.filter(x=>x!==d)}
  function missDrop(d){remove(d);d.el.classList.add("miss");s.after(500,()=>d.el.remove());hp--;combo=0;hud();c.sfx("bad");c.lady("angry",900);
   const tip=document.createElement("div");tip.className="p2-tip";tip.textContent=d.v.w+" ＝ "+d.v.zs;sky.appendChild(tip);s.after(1800,()=>tip.remove());
   c.wrongV(d.v,"en_to_zh");s.award(d.v,false,"vocab");fillOpts();if(hp<=0)end()}
  function zap(d,btn){remove(d);d.el.classList.add("zap");s.after(450,()=>d.el.remove());combo++;maxC=Math.max(maxC,combo);zaps++;lv=Math.floor(zaps/4);
   const pts=10+Math.min(combo,10)*2+lv*2;score+=pts;hud();c.sfx("ok");c.say(d.v.au);sayAt=performance.now();c.burst(d.el,8,["✨","💎","⭐"]);s.award(d.v,true,"vocab");
   btn.classList.add("right");s.after(250,()=>btn.classList.remove("right"));if(combo>0&&combo%5===0){c.lady("big",1200);c.bub(combo+" 連擊！")}else c.lady("cheer",600);fillOpts()}
  el.querySelectorAll(".p2-ro").forEach((b,i)=>b.onclick=()=>{if(paused||over)return;const z=opts[i];if(!z)return;const hit=drops.filter(d=>d.v.zs===z).sort((a,b2)=>b2.y-a.y)[0];
   if(hit)zap(hit,b);else{hp--;combo=0;hud();b.classList.remove("wrong");void b.offsetWidth;b.classList.add("wrong");s.after(400,()=>b.classList.remove("wrong"));c.sfx("bad");c.lady("angry",900);c.bub("不是這個～",true);if(hp<=0)end()}});
  function pause(on){if(over)return;paused=on;$("rOv").hidden=!on;$("rP").textContent=on?"▶":"⏸";$("rP").setAttribute("aria-label",on?"繼續":"暫停");if(on){s.noraf()}else{last=0;s.raf(loop)}}
  $("rP").onclick=()=>pause(!paused);$("rGo").onclick=()=>pause(false);s.onHide=()=>pause(true);
  function end(){if(over)return;over=true;s.noraf();c.finish({title:hp<=0?"🌧️ 雨停了！":"🌧️ 單字雨結束",sub:"接住 "+zaps+" 個單字",score,rec:{score,zaps,combo:maxC},spec:{score:"max",zaps:"max",combo:"max"},
   kpi:[["接住單字",zaps],["最高連擊",maxC]]})}
  fillOpts();spawn();s.raf(loop)}});

/* ============ 4. 60 秒限時挑戰 ============ */
P2.reg({id:"blitz",tab:"arcade",ico:"⏱️",cls:"c-blitz",name:"60 秒限時挑戰",desc:"60 秒內連珠炮答題：英翻中、中翻英、聽音、克漏字",
 rules:["60 秒內答越多越好，答對連擊會加分","每 5 連擊再送 200 分","最後 10 秒計時條會閃爍，加把勁！"],
 bestText:b=>b&&b.score!=null?b.score+" 分・答對 "+(b.ok||0)+" 題":"",
 start(c){const{s,D,el}=c;const T=60000;let left=T,lastT=0,score=0,combo=0,maxC=0,ok=0,n=0,paused=false,over=false,lock=false;const recent=[];
  const kinds=["en2zh","zh2en","en2zh","zh2en"];if(D.V.some(v=>v.au))kinds.push("listen_word","listen_zh");if(D.S.some(x=>x.keys&&x.keys.length))kinds.push("cloze");if(D.G.length>=4)kinds.push("grammar");
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip gold" id="bS">0</span><span class="p2-chip">✔ <b id="bK">0</b></span><span class="p2-combo" id="bC"></span>${c.ladyHTML("p2")}</div>
   <div class="p2-tbar" id="bBar"><i id="bFill"></i><span id="bTx">60</span></div><div class="sl-card p2-qcard" id="bQ"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  function hud(){$("bS").textContent=score;$("bK").textContent=ok;const cc=$("bC");cc.textContent=combo>=2?"🔥 "+combo:"";cc.classList.toggle("on",combo>=2)}
  function tick(ts){if(over)return;if(!paused){const dt=lastT?Math.min(200,ts-lastT):0;left-=dt}lastT=ts;const sec=Math.max(0,left/1000);
   $("bFill").style.width=Math.max(0,left/T*100)+"%";$("bTx").textContent=Math.ceil(sec);$("bBar").classList.toggle("urgent",sec<=10);el.classList.toggle("p2-urgent",sec<=10);
   if(left<=0){end();return}s.raf(tick)}
  function next(){if(over)return;lock=false;const q=c.makeQ(D,kinds,recent);if(!q){end();return}recent.push(c.key(q.it));if(recent.length>8)recent.shift();const t0=Date.now();let R=null;
   R=P2.renderQ($("bQ"),q,(good)=>{if(over||lock)return;lock=true;n++;
    if(good){ok++;combo++;maxC=Math.max(maxC,combo);let pts=100+Math.min(combo,10)*10;if(combo%5===0){pts+=200;c.toast("🔥 "+combo+" 連擊 +200");c.lady("big",1100)}else c.lady("cheer",500);score+=pts;c.sfx("ok");
     s.award(q.it,true,q.sk,Date.now()-t0);hud();s.after(260,next)}
    else{combo=0;hud();c.sfx("bad");c.lady("angry",700);c.wrongQ(q);s.award(q.it,false,q.sk,Date.now()-t0);if(R)R.reveal();s.after(750,next)}})}
  s.onHide=()=>{paused=true};s.on(document,"visibilitychange",()=>{if(!document.hidden){paused=false;lastT=0}});
  function end(){if(over)return;over=true;s.noraf();const accp=n?Math.round(ok/n*100):0;
   c.finish({title:"⏱️ 時間到！",sub:"60 秒內答了 "+n+" 題",score,rec:{score,ok,combo:maxC},spec:{score:"max",ok:"max",combo:"max"},kpi:[["答對",ok+" / "+n],["正確率",accp+"%"],["最高連擊",maxC]]})}
  hud();next();s.raf(tick)}});

/* ============ 5. 無限生存模式 ============ */
P2.reg({id:"survival",tab:"arcade",ico:"♾️",cls:"c-surv",name:"無限生存模式",desc:"三顆心，題目越來越難：詞彙 → 聽力文法 → 重組句子與翻譯",
 rules:["答錯一題扣一顆心，三顆心用完遊戲結束","連續答對 5 題，小人會為妳慶祝","題型會隨題數升級：詞彙 → 聽力／拼字／文法 → 句子重組／克漏字／翻譯"],
 bestText:b=>b&&b.score!=null?b.score+" 分・最長連對 "+(b.streak||0):"",
 start(c){const{s,D,el,esc}=c;let hp=3,score=0,streak=0,maxS=0,n=0,ok=0;const recent=[];
  const TIERS=[["en2zh","zh2en"],["listen_word","listen_zh","missing","grammar","en2zh","zh2en"],["order","cloze","trans","qa","grammar","missing","listen_word"]];
  const tier=()=>n<6?0:n<14?1:2;
  el.innerHTML=`<div class="p2-hud"><span class="sl-hearts" id="vH">${hearts(3)}</span><span class="p2-chip gold" id="vS">0</span><span class="p2-chip" id="vL"></span><span class="p2-combo" id="vC"></span>${c.ladyHTML("p2")}</div>
   <div class="sl-card p2-qcard" id="vQ"></div><div class="p2-fb" id="vF" aria-live="polite"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  function hud(){$("vH").innerHTML=hearts(hp);$("vS").textContent=score;$("vL").textContent=["🌸 詞彙","🎧 進階","👑 高手"][tier()]+"・第 "+(n+1)+" 題";const cc=$("vC");cc.textContent=streak>=2?"🔥 連對 "+streak:"";cc.classList.toggle("on",streak>=2)}
  function next(){$("vF").innerHTML="";$("vF").className="p2-fb";hud();let kinds=TIERS[tier()];let q=c.makeQ(D,kinds,recent);if(!q)q=c.makeQ(D,TIERS[0],recent);if(!q){end();return}
   recent.push(c.key(q.it));if(recent.length>10)recent.shift();const t0=Date.now();let R=null;
   R=P2.renderQ($("vQ"),q,good=>{n++;const t=tier();
    if(good){ok++;streak++;maxS=Math.max(maxS,streak);score+=10*(1+(n>14?2:n>6?1:0))+Math.min(streak,10);c.sfx("ok");s.award(q.it,true,q.sk,Date.now()-t0);
     if(streak%5===0){c.lady("big",1500);c.bub("連對 "+streak+"！太美了");c.burst($("vQ"),18,["👑","💎","✨","💖"]);c.sfx("clear")}else c.lady("cheer",600);hud();
     $("vF").className="p2-fb ok on";$("vF").innerHTML=`<b>✨ 正確！</b> ${esc(q.en)}${q.zh?`<small>${esc(q.zh)}</small>`:""}`;s.after(streak%5===0?1300:800,next)}
    else{hp--;streak=0;c.sfx("bad");c.lady("angry",900);c.wrongQ(q);s.award(q.it,false,q.sk,Date.now()-t0);if(R)R.reveal();hud();
     $("vF").className="p2-fb bad on";$("vF").innerHTML=`<b>正解：</b>${esc(q.kind==="en2zh"||q.kind==="listen_zh"||q.kind==="trans"?q.ans:q.kind==="missing"?q.en:q.ans)}${q.kind!=="order"&&q.en&&q.en!==q.ans?`<small>${esc(q.en)}</small>`:""}${q.zh&&q.zh!==q.ans?`<small>${esc(q.zh)}</small>`:""}${q.au&&c.hasA(q.au)?`<button type="button" class="p2-say" data-say="${esc(q.au)}" aria-label="播放">🔊</button>`:""}<button type="button" class="sl-btn go" id="vNx">${hp<=0?"看結算 →":"下一題 →"}</button>`;
     P2.bindSay($("vF"));$("vNx").onclick=()=>{if(hp<=0)end();else next()};try{$("vNx").focus({preventScroll:true})}catch(e){}}})}
  function end(){c.finish({title:"♾️ 生存挑戰結束",sub:"撐過 "+n+" 題，最長連對 "+maxS+" 題",fail:false,score,rec:{score,streak:maxS,n},spec:{score:"max",streak:"max",n:"max"},kpi:[["作答",n],["答對",ok],["最長連對",maxS]]})}
  next()}});
})();

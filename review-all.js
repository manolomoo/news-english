/* 總複習：從 RW.UNITS 的每一課抓「練得少、容易錯」的單字，先翻卡（記得／不熟）再聽音選字。
   選字見 expo.js 的 Expo.pick；曝光計數寫在 neExpo1。本週最高分存 neReviewAll1（{k:"2026-W49",best:n}，Asia/Taipei 的 ISO 週）。
   XP 只走 RPG.gain({t:"quiz",ok,isNew,uid:該字所屬週})；不呼叫 window.quiz，不碰 neGames1／enNewsRW1／SRS。
   之後加新週：只改 rw.js 的 UNITS，並有 weekNN-data.js／weekNN-audio.js；這裡依 file 動態載入，缺檔就跳過。 */
(function(){
const LS="neReviewAll1",PTS=10,COMBO_AT=3,COMBO_MUL=1.5,LISTEN_N=10,LISTEN_MIN=8,RATE=0.85;
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const shuf=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const key=c=>c.say||c.w;
const hasAudio=t=>!!(window.UNIT_C&&window.UNIT_C[t]);
const posOf=c=>(c.pos||"").split(/[,，（(\[]/)[0].trim();
const zhOf=c=>c.zq||c.zh||"";
function smallIpa(c){const p=c.ipa||"",m=/US\s*(\/[^/]+\/)/.exec(p);return m?m[1]:(p.split(/[；;]/).length>1?"":p)}
const ver=()=>window.PAGEVER?"?v="+window.PAGEVER:"";

/* ===== 本週最高（Asia/Taipei ISO 週）===== */
function taipeiYMD(d){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).format(d||new Date())}
function isoWeekKey(ymd){const p=ymd.split("-").map(Number),t=new Date(Date.UTC(p[0],p[1]-1,p[2])),day=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-day);const y=t.getUTCFullYear();return y+"-W"+String(Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7)).padStart(2,"0")}
let MEM=null;
const ldB=()=>{try{const d=JSON.parse(localStorage.getItem(LS));if(d&&typeof d==="object")return d}catch(e){}return MEM||{}};
const svB=d=>{MEM=d;try{localStorage.setItem(LS,JSON.stringify(d))}catch(e){}};
const weekKey=()=>isoWeekKey(taipeiYMD());
function bestNow(){const d=ldB();return d.k===weekKey()&&typeof d.best==="number"&&isFinite(d.best)?d.best:0}
const setBest=v=>svB({k:weekKey(),best:v});

/* ===== 載入各週（不改資料檔：每份 data 都寫 window.WEEK，載完立刻收進陣列）===== */
function loadJS(src){return new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=()=>res();s.onerror=()=>rej(new Error("載入失敗 "+src));document.head.appendChild(s)})}
async function loadWeeks(){
 const out=[];const units=(window.RW&&RW.UNITS||[]).slice().sort((a,b)=>a.n-b.n);
 for(const U of units){
  const base=String(U.file||"").replace(/\.html.*$/,"");if(!base){continue}
  try{window.WEEK=undefined;await loadJS(base+"-data.js"+ver());const W=window.WEEK;
   if(!W||!W.groups)throw new Error(base+"-data.js 沒有 WEEK.groups");
   try{await loadJS(base+"-audio.js"+ver())}catch(e){console.warn("[review-all] 缺音檔，該週字會被略過：",base,e.message)}
   out.push({uid:U.id,U,W,cards:W.groups.flatMap(g=>g.cards)})}
  catch(e){console.warn("[review-all] 略過第 "+U.n+" 週：",e.message)}}
 window.WEEK=undefined;return out}

/* ===== 出題 ===== */
function pickBatch(weeks){
 const eweeks=weeks.map(w=>({uid:w.uid,cards:w.cards}));
 const map=Expo.snapshot(eweeks);
 const picks=Expo.pick(eweeks,map,{filter:c=>hasAudio(key(c))});
 const byUid={};weeks.forEach(w=>byUid[w.uid]=w);
 picks.forEach(p=>{p.wk=byUid[p.uid]});return picks}
/* 聽音題庫：以翻卡那批為主（不熟的優先），不足 LISTEN_MIN 再從各課其餘字依 priority 補 */
function listenItems(weeks,batch,unsure){
 let pool=batch.slice().sort((a,b)=>(unsure.has(b.uid+"|"+b.key)?1:0)-(unsure.has(a.uid+"|"+a.key)?1:0)||Math.random()-.5).slice(0,LISTEN_N);
 if(pool.length<LISTEN_MIN){
  const have=new Set(batch.map(p=>p.uid+"|"+p.key)),map=Expo.snapshot(weeks.map(w=>({uid:w.uid,cards:w.cards}))),rest=[];
  weeks.forEach(w=>w.cards.forEach(c=>{const k=key(c);if(!hasAudio(k)||have.has(w.uid+"|"+k))return;const s=map[w.uid+"|"+k],p=Expo.priority(s);rest.push({uid:w.uid,c,key:k,wk:w,pri:p.pri,tb:Math.random()})}));
  rest.sort((a,b)=>b.pri-a.pri||a.tb-b.tb);pool=pool.concat(rest.slice(0,LISTEN_MIN-pool.length))}
 return shuf(pool).map(p=>{const same=shuf(p.wk.cards.filter(x=>x!==p.c&&x.w!==p.c.w&&hasAudio(key(x))));
  const other=shuf(weeks.filter(w=>w!==p.wk).flatMap(w=>w.cards).filter(x=>x.w!==p.c.w&&hasAudio(key(x))));
  const ds=[];[...same,...other].forEach(x=>{if(ds.length<3&&!ds.some(d=>d.w===x.w))ds.push(x)});
  return Object.assign({},p,{ans:p.c.w,opts:shuf([p.c,...ds]).map(x=>x.w)})})}

/* ===== 介面 ===== */
let weeks=[],root=null,card=null,S=null,lastSay=0,lastTxt="";
const unlock=()=>{try{window.TTS&&TTS.unlock&&TTS.unlock()}catch(e){}};
const stopAudio=()=>{try{window.TTS&&TTS.cancel()}catch(e){}};
function say(t){if(!t||!hasAudio(t)||!window.TTS)return;const n=Date.now();if(t===lastTxt&&n-lastSay<400)return;lastSay=n;lastTxt=t;try{TTS.play(t,RATE)}catch(e){}}
const xpNow=()=>{try{return RPG.st().xp||0}catch(e){return 0}};
function gain(ok,isNew,uid){try{RPG.gain({t:"quiz",ok:!!ok,isNew:!!isNew,uid})}catch(e){}}
const buddy=(k,t)=>{if(card&&card._bd)card._bd.react(k,t)};
const wkName=p=>p.wk.U.name;
const wkChip=p=>`<span class="ra-chip ra-wk">${esc(p.wk.U.name)}・${esc(p.wk.U.dates)}</span>`;
const headHTML=()=>{const b=bestNow();return `🔁 總複習<span class="best">${b?"本週最高 "+b+" 分":"本週尚無紀錄"}</span>`};

function buildCard(){
 const el=document.createElement("div");el.className="box gm-box gm-zone";
 el.innerHTML=`<b class="gm-h"></b><div class="gm-prog"><div class="gm-bar"><i style="width:0"></i></div><span class="n"></span><span class="s"></span></div><div class="gm-body"></div>`;
 root.innerHTML="";root.appendChild(el);card=el;
 if(window.Games&&Games._buddy)Games._buddy(el);
 el.querySelector(".gm-h").innerHTML=headHTML();return el}
const body=()=>card.querySelector(".gm-body");
function stat(){if(!S){card.querySelector(".gm-bar i").style.width="0";card.querySelector(".n").textContent="";card.querySelector(".s").textContent="";return}
 const n=Math.min(S.n,S.total);card.querySelector(".gm-bar i").style.width=(S.total?n/S.total*100:0)+"%";
 card.querySelector(".n").textContent=S.phase==="flip"?"翻卡 "+Math.min(S.fn,S.flipTotal)+"/"+S.flipTotal:S.phase==="listen"?"聽音 "+Math.min(S.ln,S.listenTotal)+"/"+S.listenTotal:"";
 card.querySelector(".s").textContent="分數 "+S.score+(S.combo>=COMBO_AT?" 🔥"+S.combo:"")}

let preview=null;
function intro(){
 S=null;stopAudio();stat();card.querySelector(".gm-h").innerHTML=headHTML();
 const picks=pickBatch(weeks);preview=picks;
 if(!picks.length){body().innerHTML=`<div class="ra-intro"><p>目前沒有可以複習的單字（缺少各週資料或音檔）。</p><a class="b p" style="text-decoration:none;text-align:center" href="index.html">回首頁</a></div>`;return}
 const cnt={};picks.forEach(p=>{cnt[p.uid]=(cnt[p.uid]||0)+1});const weak=picks.filter(p=>p.need>0).length;
 body().innerHTML=`<div class="ra-intro"><p>從<b>每一課</b>自動抓出你<b>練得比較少</b>、或<b>答錯過</b>的單字：先翻卡（記得／不熟），再來一輪聽音選字。不熟的字會稍後再出現。</p><div class="ra-chips">${weeks.filter(w=>cnt[w.uid]).map(w=>`<span class="ra-chip">${esc(w.U.name)} ×${cnt[w.uid]}</span>`).join("")}</div><div class="mu" style="font-size:13px">本輪 ${picks.length} 張翻卡${weak?`（其中 ${weak} 張曾答錯／不熟）`:""}＋聽音選字</div><button class="b p ra-go" type="button">開始 →</button></div>`;
 body().querySelector(".ra-go").onclick=()=>{unlock();start(picks)}}

function start(batch){
 S={score:0,combo:0,right:0,tries:0,seen:new Set(),flipXp:new Set(),unsure:new Set(),xp0:xpNow(),phase:"flip",fn:0,ln:0,flipTotal:batch.length,listenTotal:0,n:0,total:batch.length+LISTEN_N,batch};
 runFlip(batch.slice())}
function hit(p,isFlip){S.tries++;S.right++;S.combo++;const pts=Math.round(PTS*(S.combo>=COMBO_AT?COMBO_MUL:1));S.score+=pts;
 const k=p.key,isNew=!S.seen.has(k);S.seen.add(k);
 try{Expo.inc(p.uid,k,"ok");if(Expo.get(p.uid,k).weak>0)Expo.inc(p.uid,k,"weak",-1)}catch(e){}
 if(!isFlip||!S.flipXp.has(k))gain(true,isNew,p.uid);if(isFlip)S.flipXp.add(k);
 buddy(S.combo>=5?"big":S.combo>=3?"dance":S.combo>=2?"sway":"ok")}
function miss(p,isFlip){S.tries++;S.combo=0;
 try{Expo.inc(p.uid,p.key,"bad");Expo.inc(p.uid,p.key,"weak",isFlip?2:1)}catch(e){}
 if(isFlip)S.unsure.add(p.uid+"|"+p.key);else gain(false,false,p.uid);
 buddy("angry")}

/* ---- 翻卡 ---- */
function runFlip(q){
 S.phase="flip";
 const next=()=>{if(!q.length){runListen();return}
  const p=q[0],c=p.c,ip=smallIpa(c),B=body();stat();
  const ph=c.photo?`<div class="ra-ph"><img src="${esc(c.photo)}" alt="" loading="lazy" onerror="this.parentNode.remove()"></div>`:"";
  const ex=c.ex?`<div class="ra-ex"><div class="ra-exn">${esc(c.ex)}</div>${c.exzh?`<div class="mu">${esc(c.exzh)}</div>`:""}${c.ex2?`<div class="ra-exn" style="margin-top:6px">${esc(c.ex2)}</div><div class="mu">${esc(c.ex2zh||"")}</div>`:""}</div>`:"";
  const exBtn=(c.ex&&hasAudio(c.ex))?`<button class="ra-sp ra-exb" type="button">🔊 念例句</button>`:"";
  B.innerHTML=`<div class="gm-flip ra-flip"><div class="gm-fc"><div class="gm-face gm-front"><div class="gm-w">${esc(c.w)}</div>${ip?`<div class="gm-ip">${esc(ip)}</div>`:""}<div class="mu gm-hint">點卡片翻面</div></div><div class="gm-face gm-bk ra-bk">${wkChip(p)}<div class="gm-zh">${esc(zhOf(c))}</div><div class="gm-pos">${esc(posOf(c))}</div>${window.MemHook?MemHook.slot(c.w,c.say):""}${ph}${ex}<div class="ra-btns"><button class="ra-sp ra-word" type="button">🔊 再聽一次</button>${exBtn}</div></div></div></div><div class="row gm-ans ra-ans off"><button class="b gm-no" type="button">😵 不熟</button><button class="b gm-yes" type="button">😎 記得</button></div>`;
  if(window.MemHook)MemHook.fill(B);
  const f=B.querySelector(".gm-flip"),fc=f.firstChild,a=B.querySelector(".gm-ans");let flipped=false,locked=false;
  f.onclick=()=>{if(flipped)return;flipped=true;unlock();fc.classList.add("on");a.classList.remove("off");say(p.key)};
  B.querySelector(".ra-word").onclick=e=>{e.stopPropagation();unlock();say(p.key)};
  const exb=B.querySelector(".ra-exb");if(exb)exb.onclick=e=>{e.stopPropagation();unlock();say(c.ex);try{Expo.inc(p.uid,p.key,"play")}catch(err){}};
  const fin=()=>{if(locked||!flipped)return false;locked=true;q.shift();return true};
  a.querySelector(".gm-yes").onclick=()=>{if(!fin())return;hit(p,true);S.n++;S.fn++;next()};
  a.querySelector(".gm-no").onclick=()=>{if(!fin())return;miss(p,true);q.splice(Math.min(q.length,1+2+Math.floor(Math.random()*4)-1),0,p);next()}};
 next()}

/* ---- 聽音選字（翻卡一結束就接著來，分數累計）---- */
function runListen(){
 S.phase="listen";const items=listenItems(weeks,S.batch,S.unsure);S.listenTotal=items.length;S.total=S.flipTotal+items.length;S.n=S.flipTotal;S.ln=0;
 const go=()=>{if(S.ln>=items.length){finish();return}
  const it=items[S.ln],B=body();stat();let answered=false;
  B.innerHTML=`<div class="gm-q"><button class="gm-play" type="button" aria-label="播放">🔊</button><button class="b gm-re" type="button">再聽一次</button></div><div style="text-align:center">${wkChip(it)}</div><div class="gm-opts">${it.opts.map(o=>`<button class="b gm-opt" data-o="${esc(o)}" type="button">${esc(o)}</button>`).join("")}</div><div class="gm-fb"></div><div class="gm-extra"></div><button class="b p gm-nx" type="button" style="display:none"></button>`;
  const again=()=>{unlock();say(it.key)};B.querySelector(".gm-play").onclick=again;B.querySelector(".gm-re").onclick=again;
  const btns=[...B.querySelectorAll(".gm-opt")];
  btns.forEach(b=>b.onclick=()=>{if(answered)return;answered=true;unlock();const ok=b.dataset.o===it.ans;
   if(ok)hit(it,false);else miss(it,false);S.ln++;S.n++;
   btns.forEach(x=>{x.disabled=true;if(x.dataset.o===it.ans)x.classList.add("ok");else if(x===b)x.classList.add("bad")});
   stat();B.querySelector(".gm-fb").innerHTML=ok?'<b class="gm-g">答對了！Well done 👏</b>':'<b class="gm-r">正確答案：'+esc(it.ans)+"</b>";
   const ip=smallIpa(it.c);B.querySelector(".gm-extra").innerHTML=`<div class="gm-zh2">${esc(it.c.w)} <span class="mu">${esc(ip)}</span></div><div class="mu">${esc(posOf(it.c))}　${esc(zhOf(it.c))}</div>`;
   const nb=B.querySelector(".gm-nx");nb.style.display="";nb.textContent=S.ln>=items.length?"看結果 ›":"下一題 ›";nb.onclick=()=>{unlock();go()}});
  again()};
 go()}

function finish(){
 stopAudio();S.phase="end";S.n=S.total;stat();
 const prev=bestNow(),rec=S.score>prev&&S.score>0;if(rec)setBest(S.score);
 const acc=S.tries?Math.round(S.right/S.tries*100):0,xp=Math.max(0,xpNow()-S.xp0);
 card.querySelector(".gm-h").innerHTML=headHTML();
 body().innerHTML=`<div class="gm-end"><div class="gm-trophy">${rec?"🏆":"🎀"}</div>${rec?'<div class="gm-rec">新紀錄！</div>':""}<div class="gm-big">${S.score}<small> 分</small></div><div class="gm-res"><div><b>${acc}%</b><span>正確率</span></div><div><b>+${xp}</b><span>本輪 XP</span></div><div><b>${Math.max(prev,S.score)}</b><span>本週最高</span></div></div><div class="row"><button class="b p ra-again" type="button">再玩一次</button><a class="b" style="text-decoration:none;text-align:center" href="index.html">回首頁</a></div></div>`;
 body().querySelector(".ra-again").onclick=()=>{unlock();stopAudio();intro()};
 if(rec&&window.GmDancer){GmDancer.confetti();GmDancer.mount(body().querySelector(".gm-end"))}}

async function init(el){
 root=el;
 try{weeks=await loadWeeks()}catch(e){console.warn("[review-all]",e);weeks=[]}
 if(!window.Expo){root.innerHTML='<div class="box mu">Expo 模組沒載入。</div>';return}
 buildCard();intro()}
window.ReviewAll={init,_isoWeekKey:isoWeekKey,_pickBatch:pickBatch,_st:()=>S};
})();

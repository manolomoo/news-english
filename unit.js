/* 單元頁引擎：單字圖卡（回音法）→ 課文跟讀 → 其他（三款小遊戲；舊的近義辨析／小測驗／口說區塊已移除，相關函式在沒有 DOM 時為 no-op）。資料來自 window.WEEK。
   注意：render / quiz / drill / play1 必須是全域函式（rw.js 會包裝它們來記錄💵與XP）。 */
const W=window.WEEK,$=id=>document.getElementById(id);
const G=W.groups,R=[0.7,0.85,1.0];
let g=0,i=0,rate=0.85,run=0,playing=false,score=0,done=0,qi=0,pk=null,dk=0,di=0;
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const plain=s=>s.replace(/\{\d*\|([^}]+)\}/g,"$1").replace(/\s*\[\[[^\]]*\]\]/g,"").replace(/\s+/g," ").trim();
const fmt=s=>esc(s).replace(/\{(\d*)\|([^}]+)\}/g,(m,n,w)=>'<mark class="kw">'+(n?'<sup>'+n+'</sup>':'')+w+'</mark>').replace(/\[\[([^\]]*)\]\]/g,'<span class="gl">$1</span>');
const key=c=>c.say||c.w;
const list=()=>G[g].cards;
const ALL=G.flatMap(x=>x.cards);
/* 起始卡：該組 pget 最小者（同分取講義順序最前），不重排卡片 */
function startIdx(k=g){const L=G[k].cards;let b=0,m=Infinity;for(let k=0;k<L.length;k++){const n=RW.pget(W.uid+"|cards|"+key(L[k]))||0;if(n<m){m=n;b=k}}return b}
function pickStart(){if(playing)return;i=startIdx();render()}
/* 曝光計數（Expo → neExpo1）：play＝念單字／例句／回音法每次播放（key 或其例句對到卡）；view＝使用者「換卡」才加，play()（回音法）內部 render 不算 */
const EXK={};ALL.forEach(c=>{EXK[key(c)]=key(c);[c.ex,c.ex2].forEach(e=>{if(e&&!EXK[e])EXK[e]=key(c)})});
try{if(window.Expo)Expo.seedAll(W.uid,ALL.map(key))}catch(e){}
function view1(){try{if(window.Expo){const c=list()[i];if(c)Expo.inc(W.uid,key(c),"view")}}catch(e){}}
function play1(k){try{if(window.Expo&&EXK[k])Expo.inc(W.uid,EXK[k],"play")}catch(e){}return TTS.play(k,rate)}
const wait=s=>{const t=TTS.sess();return new Promise(r=>setTimeout(()=>r(TTS.sess()===t),s*1000))};
async function seq(keys){let t=0;for(const k of keys){const d=await play1(k);if(d==null)return t;t+=d}return t}
function seg(el,opts,sel,on){el.innerHTML="";opts.forEach((o,k)=>{const b=document.createElement("button");b.textContent=o;if(k===sel)b.className="on";b.onclick=()=>{on(k);seg(el,opts,k,on)};el.appendChild(b)})}
function cueEl(el,p,lb){el.textContent=(p?lb||"":"")+({listen:"聽",echo:"回音・心裡默念",shadow:"跟讀・大聲說出來"}[p]||"");el.style.color=p==="shadow"?"var(--ac)":""}
const setCue=(p,lb)=>cueEl($("cue"),p,lb);
function clearHl(){document.querySelectorAll(".sn.hl").forEach(e=>e.classList.remove("hl"));document.querySelectorAll(".tx .cue").forEach(e=>{e.textContent="";})}
/* 回音法節奏（史嘉琳 Echo Method）：聽完短句 → 腦中「重播」一次（≈原速，故等於語音長度 d）→ 再大聲跟讀（略長於 d，給開口時間）。
   d 是實際音檔秒數，短的停短、長的停長；另設下限避免單字太倉促。 */
const echoGap=d=>Math.max(1,d+.3),shadowGap=d=>Math.max(1.5,d*1.25+.6);
function stop(){TTS.cancel();run++;playing=false;setCue("");clearHl();render()}
async function once(keys){if(window.TTS&&TTS.unlock)TTS.unlock();stop();await seq(keys)}
/* ===== 單字圖卡 ===== */
function smallIpa(c){const p=c.ipa||"",m=/US\s*(\/[^/]+\/)/.exec(p),u=m?m[1]:(p.split(/[；;]/).length>1?"":p);return u&&u.length<=20&&!/\s/.test(u)?u:""}
function grid(){$("ga").innerHTML=list().map((c,k)=>`<div class="ca${k===i?" cur":""}" data-k="${k}"><span class="sp">🔊</span>${(window.ICONS&&window.ICONS[c.w])?`<div class="ci">${window.ICONS[c.w]}</div>`:""}<div class="en">${esc(c.w)}</div>${smallIpa(c)?`<div class="ip">${esc(smallIpa(c))}</div>`:""}<div class="zh">${esc(c.zq||c.zh||"")}</div><div class="tg">${esc(c.pos.split(/[,，（(\[]/)[0].trim())}</div></div>`).join("");
 $("ga").querySelectorAll(".ca").forEach(el=>el.onclick=()=>{stop();i=+el.dataset.k;render();view1();once([key(list()[i])])})}
/* 課文「本篇較難單字」→ 切到單字分頁並跳到該卡（找不到卡就不動） */
function gotoCard(w){for(let a=0;a<G.length;a++){const k=G[a].cards.findIndex(c=>c.w===w);if(k>=0){if(typeof showSec==="function")showSec("v",true);g=a;i=k;render();view1();return true}}return false}
function cardKeys(c){return c.ex?[key(c),c.ex]:[key(c)]}
function render(){const L=list();if(i>=L.length)i=0;const c=L[i];$("pl").textContent=playing?"⏸ 暫停":"▶ 回音法播放";grpLabels();
 $("ic").innerHTML=(!c.photo&&window.ICONS&&window.ICONS[c.w])||"";$("w").textContent=c.w;$("tag").innerHTML=esc(c.pos.split(/[,，（(\[]/)[0].trim());$("ipa").textContent=c.ipa||"";
 $("def").textContent="";$("zh").textContent=c.zh||"";
 if(window.MemHook){let m=$("mh");if(!m){m=document.createElement("div");m.id="mh";m.className="mh";$("zh").insertAdjacentElement("afterend",m)}MemHook.mount(m,c.w,c.say)}
 if($("ph"))$("ph").innerHTML=c.photo?`<img src="${esc(c.photo)}" alt="" loading="lazy" onerror="this.parentNode.innerHTML=''">`:"";
 $("ex").innerHTML=c.ex?`<div class="exn">${esc(c.ex)}</div><div class="mu">${esc(c.exzh||"")}</div>`+(c.ex2?`<div class="exn" style="margin-top:6px">${esc(c.ex2)}</div><div class="mu">${esc(c.ex2zh||"")}</div>`:""):"";
 grid()}
async function play(){if(window.TTS&&TTS.unlock)TTS.unlock();TTS.cancel();const r=++run,s0=TTS.sess();playing=true;render();const ok=()=>run===r&&TTS.sess()===s0;const L=list();
 while(ok()&&i<L.length){render();const c=L[i],parts=cardKeys(c);
  for(let j=0;j<parts.length;j++){const rounds=j===0?2:1;for(let k=0;k<rounds;k++){setCue("listen",(j?"例句":"單字")+"｜");$("w").classList.add("hl");const d=await play1(parts[j]);$("w").classList.remove("hl");if(d==null||!ok())return;
   setCue("echo");if(!await wait(echoGap(d))||!ok())return;setCue("shadow");if(!await wait(shadowGap(d))||!ok())return}}
  if(!await wait(.5)||!ok())return;if(i+1<L.length)i++;else break}
 if(ok()){playing=false;i=startIdx();setCue("");render()}}
/* ===== 課文 ===== */
const SENT=[];let sj=0;
const zhOf=(t,pi,si)=>{const z=t.zh&&t.zh[pi]&&t.zh[pi][si];return z?`<div class="zhs">${esc(z)}</div>`:""};
const CARD={};ALL.forEach(c=>{CARD[c.w]=c});
function vocabHTML(t){return (t.vocab||[]).map(v=>{const c=CARD[v[0]],zh=v[1]||(c&&c.zh)||"",k=c?key(c):v[0],can=!!(window.UNIT_C&&window.UNIT_C[k]);
  return `<div class="vw${can?" pl":""}${c?" gc":""}"${can?` data-k="${esc(k)}"`:""}${c?` data-w="${esc(v[0])}"`:""}>${v[2]?`<b class="vn">${v[2]}.</b>`:""}<b>${esc(v[0])}</b>${can?" 🔊":""} <span class="mu">${esc(zh)}</span></div>`}).join("")}
const isFlash=t=>/Flash News/.test(t.tag||"");
function textsHTML(){const parts=W.texts.map(t=>{const ids=[];const body=t.paras.map((p,pi)=>`<div class="pa">`+p.map((s,si)=>{const j=sj++;const pl=plain(s);SENT.push(pl);ids.push(j);return `<div class="sn" id="s${j}" data-j="${j}"><span class="et">${fmt(s)}</span>${zhOf(t,pi,si)}</div>`}).join("")+`</div>`).join("");
  t.ids=ids;
  return `<div class="box tx ${isFlash(t)?"tx-flash":"tx-feature"}" id="tx-${t.id}"><b style="font-size:18px">${esc(t.title)}</b><div class="mu" style="font-size:13px">${esc(t.tag)}</div>
  ${t.photo?`<figure class="ph"><img src="${esc(t.photo)}" alt="${esc(t.title)}" loading="lazy" style="object-position:${esc(t.photopos||"50% 50%")}" onerror="this.parentNode.style.display='none'"></figure>`:""}
  <div class="row"><button class="b p" data-a="all">▶ 全文連播</button><button class="b" data-a="echo">回音法逐句</button><button class="b" data-a="stop">⏹ 停止</button></div><div class="cue" style="min-height:20px"></div>
  ${t.zh?`<div class="row"><button class="b" data-a="zh">顯示中文</button></div>`:""}
  <div class="story">${body}</div>${t.note?`<div class="mu" style="font-size:13px">${esc(t.note)}</div>`:""}<div class="mu" style="font-size:12px">點任一句可單獨聽。長按或雙擊單字、拖選片語，可加入「我的單字」。</div>${t.vocab?`<div class="vl"><b>本篇較難單字</b>${vocabHTML(t)}</div>`:""}</div>`});
  /* 連續的焦點快報包進 .tx-flashes（寬螢幕多欄；手機仍是單欄） */
  let out="",run=[];const flush=()=>{if(run.length){out+=`<div class="tx-flashes">${run.join("")}</div>`;run=[]}};
  W.texts.forEach((t,k)=>{if(isFlash(t))run.push(parts[k]);else{flush();out+=parts[k]}});flush();return out}
function bindTexts(){W.texts.forEach(t=>{const box=$("tx-"+t.id),cue=box.querySelector(".cue");
 box.querySelector('[data-a="stop"]').onclick=stop;
 const zb=box.querySelector('[data-a="zh"]');if(zb)zb.onclick=()=>{const on=box.classList.toggle("showzh");zb.textContent=on?"隱藏中文":"顯示中文"};
 box.querySelectorAll(".vw").forEach(e=>e.onclick=()=>{stop();if(e.dataset.k)play1(e.dataset.k);if(e.dataset.w&&CARD[e.dataset.w])gotoCard(e.dataset.w)});
 box.querySelector('[data-a="all"]').onclick=async()=>{stop();const r=run,s0=TTS.sess();const ok=()=>run===r&&TTS.sess()===s0;
  for(let n=0;n<t.ids.length&&ok();n++){const j=t.ids[n];const e=$("s"+j);e.classList.add("hl");cueEl(cue,"listen","【"+(n+1)+"/"+t.ids.length+"】");const d=await play1(SENT[j]);e.classList.remove("hl");if(d==null||!ok())return;if(!await wait(.35))return}if(ok())cue.textContent=""};
 box.querySelector('[data-a="echo"]').onclick=async()=>{stop();const r=run,s0=TTS.sess();const ok=()=>run===r&&TTS.sess()===s0;
  for(let n=0;n<t.ids.length&&ok();n++){const j=t.ids[n],e=$("s"+j),lb="【"+(n+1)+"/"+t.ids.length+"】";e.classList.add("hl");cueEl(cue,"listen",lb);const d=await play1(SENT[j]);if(d==null||!ok()){e.classList.remove("hl");return}
   cueEl(cue,"echo",lb);if(!await wait(echoGap(d))||!ok()){e.classList.remove("hl");return}cueEl(cue,"shadow",lb);if(!await wait(shadowGap(d))||!ok()){e.classList.remove("hl");return}e.classList.remove("hl")}if(ok())cue.textContent="完成 ✔"}})}
/* ===== 近義辨析 ===== */
function synHTML(){return W.syn.map((s,k)=>`<tr data-k="${k}"><td>🔊 ${esc(s[0])}</td><td>${esc(s[1])}</td></tr>`).join("")}
/* ===== 小測驗 ===== */
const Q=[];ALL.forEach(c=>{if(c.def)Q.push({t:"def",c});if(c.zh){Q.push({t:"w2zh",c});Q.push({t:"zh2w",c})}});
const shuf=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const zq=c=>c.zq||c.zh;
function prep(q){const c=q.c;q.say=key(c);q.k=q.t+"|"+key(c);
 if(q.t==="def"){const re=/\s|\//.test(c.w)?null:new RegExp("\\b"+c.w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\w*","gi");q.q=re?c.def.replace(re,"＿＿＿"):c.def;q.z="哪個單字的意思是？";q.a=c.w;q.o=shuf([c,...shuf(ALL.filter(x=>x!==c)).slice(0,3)]).map(x=>x.w)}
 else if(q.t==="w2zh"){q.q=c.w;q.z="中文意思是？（"+c.pos.split(/[,（(\[]/)[0]+"）";q.a=zq(c);const d=[];shuf(ALL.filter(x=>x!==c&&x.zh&&zq(x)!==q.a)).forEach(x=>{if(d.length<3&&!d.includes(zq(x)))d.push(zq(x))});q.o=shuf([q.a,...d])}
 else{q.q=zq(c);q.z="哪個英文單字／詞組？";q.a=c.w;q.o=shuf([c,...shuf(ALL.filter(x=>x!==c&&x.zh&&zq(x)!==zq(c))).slice(0,3)]).map(x=>x.w)}}
function quiz(){if(!$("qo"))return;const q=Q[qi];if(!q.o)prep(q);$("sc").textContent="答對 "+score+" / "+done;$("qw").textContent=q.q;$("qz").textContent=q.z;$("qo").innerHTML="";
 q.o.forEach(o=>{const b=document.createElement("button");b.className="b";b.textContent=o;if(pk&&o===q.a){b.style.background="var(--ok)";b.style.color="#fff"}else if(pk===o)b.style.color="var(--bad)";
  b.onclick=()=>{if(pk)return;pk=o;done++;if(o===q.a)score++;quiz();play1(q.say)};$("qo").appendChild(b)});
 $("qr").textContent=pk?(pk===q.a?"答對了！Well done 👏":"正確答案是 "+q.a):"";$("qr").style.color=pk===q.a?"var(--ok)":"var(--bad)";$("qn").style.display=pk?"":"none"}
if($("qn"))$("qn").onclick=()=>{pk=null;let n=qi;while(n===qi)n=Math.floor(Math.random()*Q.length);qi=n;Q[qi].o=null;quiz()};
/* ===== 口說練習：Say it／Practice／Q&A ===== */
const DK=W.decks;
function drill(){if(!$("dq"))return;const d=DK[dk],it=d.items[di];$("dlab").textContent=d.kind==="say"?"看到中文，先自己用英文說說看：":"先自己說說看（可以點題目聽一次）：";
 $("dq").textContent=it.q;$("da").textContent=d.kind==="say"?it.a.join(" / "):it.a[0];$("da").style.visibility="hidden";
 $("dnote").textContent=(it.note||"")+(it.tag?"（"+it.tag+"）":"")||"";$("dnote").style.display="none";$("dpos").textContent=d.name+"　"+(di+1)+" / "+d.items.length}
if($("dr"))$("dr").onclick=()=>{$("da").style.visibility="visible";$("dnote").style.display="";const d=DK[dk],it=d.items[di];once(d.kind==="say"?it.a:[it.a[0]])};
if($("dn"))$("dn").onclick=()=>{stop();const n=DK[dk].items.length;di=n>1?(di+1+Math.floor(Math.random()*(n-1)))%n:0;drill()};
if($("dq"))$("dq").onclick=()=>{if(DK[dk].kind==="qa")once([DK[dk].items[di].q.replace(/^(Q\d|Question):\s*/,"")])};
$("o1").onclick=()=>once([key(list()[i])]);$("o2").onclick=()=>{const e=list()[i].ex;if(e)once([e])};
$("pv").onclick=()=>{stop();i=(i-1+list().length)%list().length;render();view1()};$("nx").onclick=()=>{stop();i=(i+1)%list().length;render();view1()};$("pl").onclick=()=>playing?stop():play();
(function(){["pl","o1","o2"].forEach(function(id){var el=$(id);if(el&&TTS.unlock)el.addEventListener("pointerdown",function(){TTS.unlock()},{passive:true});});})();
$("texts").innerHTML=textsHTML();bindTexts();
/* 單擊句子＝延遲 300ms 播整句（讓雙擊／長按／拖選先開「我的單字」抽屜）；長按／雙擊／拖選＝查詞 */
if(window.MW){MW.bindRich($("texts"),{sel:".sn",onTap:c=>{stop();const e=c,j=+e.dataset.j;e.classList.add("hl");play1(SENT[j]).then(()=>e.classList.remove("hl"))}});
 MW.bindRich($("ex"),{sel:".exn"})}
if($("syn")){$("syn").innerHTML=synHTML();$("syn").querySelectorAll("tr").forEach(tr=>tr.onclick=()=>once([W.syn[+tr.dataset.k][0]]))}
const GN={"咖啡篇單字":"咖啡篇","快報焦點":"焦點快報","洞察篇單字":"洞察篇","太空篇單字":"太空篇","遊行專文單字":"遊行篇","棋局專文單字":"棋局篇","巴菲特專文單字":"巴菲特篇","投資智慧單字":"智慧篇","Punch 專文單字":"Punch 篇","聖誕追蹤專文單字":"聖誕追蹤篇"};
const gLast=G.map(()=>-1);
/* 分組按鈕：簡稱＋張數。選中組用目前 i，其他組用上次停留張數（沒去過則該組的起始張，同 startIdx 規則） */
function grpLabels(){gLast[g]=i;G.forEach((x,k)=>{const b=$("grp").children[k];if(!b)return;const n=x.cards.length,cur=k===g?i:(gLast[k]>=0?gLast[k]:startIdx(k));
 b.innerHTML=esc(GN[x.name]||x.name)+"<small>"+(cur+1)+"/"+n+"</small>";b.className=k===g?"on":""})}
(function(){const el=$("grp");el.innerHTML="";G.forEach((x,k)=>{const b=document.createElement("button");b.onclick=()=>{stop();g=k;i=startIdx();render();view1()};el.appendChild(b)})})();
seg($("rate"),R.map(r=>r+"x"),R.indexOf(rate),k=>{rate=R[k]});
if($("dkseg"))seg($("dkseg"),DK.map(x=>x.name),dk,k=>{stop();dk=k;di=0;drill()});
if(!TTS.supported())$("nov").style.display="";
try{qi=Math.floor(Math.random()*Q.length);setCue("");i=startIdx();render();view1();quiz();drill();window.__unitReady=1}catch(e){console.error(e);document.body.insertAdjacentHTML("afterbegin","<div style='padding:12px;color:#d64545'>載入失敗："+e+"</div>")}
RW.page(W.uid,{qans:()=>Q[qi].a,list:()=>list(),idx:()=>i,cardKey:c=>key(c),qkey:()=>Q[qi].k,drillFn:"drill",cards:ALL.map(key),exCard:Object.fromEntries(ALL.flatMap(c=>[c.ex,c.ex2].filter(Boolean).map(e=>[e,key(c)]))),story:SENT,score:()=>score,done:()=>done,speakBtn:$("dr"),speakText:()=>$("da")?$("da").textContent:""});RPG.page();

/* ===== 文法分頁（#sec-g）：資料 WEEK.grammar＝[{t:課文id, pts:[{p句型,z說明,en課文原句,hl[高亮片段],src}]}]；原句必為課文 plain 句，直接用既有 mp3，中譯取自 texts[].zh ===== */
function zhFind(en){for(const t of W.texts)for(let pi=0;pi<t.paras.length;pi++)for(let si=0;si<t.paras[pi].length;si++)if(plain(t.paras[pi][si])===en){const z=t.zh&&t.zh[pi]&&t.zh[pi][si];return z||""}return ""}
function hlHTML(en,hl){const r=[];(hl||[]).forEach(h=>{const a=en.indexOf(h);if(a>=0&&!r.some(x=>a<x[1]&&a+h.length>x[0]))r.push([a,a+h.length])});r.sort((a,b)=>a[0]-b[0]);let o="",c=0;r.forEach(x=>{o+=esc(en.slice(c,x[0]))+'<mark class="kw gr-hl">'+esc(en.slice(x[0],x[1]))+"</mark>";c=x[1]});return o+esc(en.slice(c))}
function grammarHTML(){const G2=(W.grammar||[]).filter(g=>g.pts&&g.pts.length);if(!G2.length)return '<div class="mu">本週沒有整理文法重點。</div>';
 return G2.map(g=>{const t=W.texts.find(x=>x.id===g.t);if(!t)return "";
  return `<div class="gr-grp"><div class="gr-h"><a href="#t" class="gr-go" data-t="${esc(t.id)}">${esc(t.title)}</a></div><div class="gr-cards">`+g.pts.map(p=>{const zh=zhFind(p.en);
   return `<div class="box gr-card"><div class="gr-p">${esc(p.p)}</div><div class="gr-z">${esc(p.z)}</div><div class="gr-en">${hlHTML(p.en,p.hl)}</div>${zh?`<div class="gr-tr">${esc(zh)}</div>`:""}<div class="row"><button type="button" class="b gr-play" data-en="${esc(p.en).replace(/"/g,"&quot;")}">▶ 播放</button></div></div>`}).join("")+`</div></div>`}).join("")}
if($("sec-g")){$("sec-g").innerHTML=grammarHTML();
 $("sec-g").addEventListener("click",e=>{const b=e.target.closest(".gr-play");if(b){once([b.dataset.en]);return}
  const a=e.target.closest(".gr-go");if(a){e.preventDefault();showSec("t",false);if(window.showText)showText(a.dataset.t,true);else{history.replaceState(null,"","#t");const el=$("tx-"+a.dataset.t);if(el)el.scrollIntoView({block:"start"})}}})}
/* ===== 課文目錄（#sec-t 頂部）：段落列（同單字分組名）＋多篇時的編號 chips；一次只顯示一篇。hash：#t/<課文id> ===== */
(function(){const sec=$("sec-t"),tx=$("texts");if(!sec||!tx||!W.texts||!W.texts.length)return;
 const kindOf=t=>/Flash/.test(t.tag||"")?"flash":/Insight/.test(t.tag||"")?"ins":/Wisdom/.test(t.tag||"")?"wis":"lead";
 const kinds=[];W.texts.forEach(t=>{const k=kindOf(t);if(!kinds.includes(k))kinds.push(k)});
 const FB={lead:"主文",wis:"智慧篇",flash:"焦點快報",ins:"洞察篇"};
 const label=k=>{const gi=kinds.indexOf(k);return kinds.length===G.length&&G[gi]?(GN[G[gi].name]||G[gi].name):FB[k]};
 const segs=kinds.map(k=>({k,name:label(k),items:W.texts.filter(t=>kindOf(t)===k)}));
 const short=t=>{let s=t.title.replace(/^快報｜/,"").replace(/（[^）]*）/g,"").trim();const c=s.indexOf("：");if(c>2)s=s.slice(0,c);return s};
 const num=new Map();W.texts.forEach((t,n)=>num.set(t.id,n+1));
 const chip=t=>`<button type="button" class="toc-c" data-id="${esc(t.id)}"><i>${num.get(t.id)}</i>${esc(short(t))}</button>`;
 const nav=document.createElement("div");nav.className="toc";
 nav.innerHTML=`<div class="seg toc-seg">${segs.map((s,k)=>`<button type="button" data-s="${k}">${esc(s.name)}<small>${s.items.length} 篇</small></button>`).join("")}</div><div class="toc-chips"></div>`;
 sec.insertBefore(nav,tx);
 let cur=W.texts[0].id;
 function apply(){const t=W.texts.find(x=>x.id===cur),k=segs.findIndex(s=>s.items.includes(t)),s=segs[k];
  W.texts.forEach(x=>{const e=$("tx-"+x.id);if(e)e.hidden=x.id!==cur});
  tx.querySelectorAll(".tx-flashes").forEach(w=>{w.hidden=!w.querySelector(".tx:not([hidden])")});
  nav.querySelectorAll(".toc-seg button").forEach((b,j)=>b.className=j===k?"on":"");
  nav.querySelector(".toc-chips").innerHTML=s.items.length>1?s.items.map(chip).join(""):"";nav.classList.toggle("toc-one",s.items.length<2);
  nav.querySelectorAll(".toc-c").forEach(b=>b.classList.toggle("on",b.dataset.id===cur))}
 window.curText=()=>cur;
 window.showText=(id,scroll,keepHash)=>{if(!W.texts.some(x=>x.id===id))id=cur;if(id!==cur){try{stop()}catch(e){}}cur=id;apply();
  if(!keepHash)history.replaceState(null,"","#t/"+encodeURIComponent(cur));
  if(scroll){const e=$("tx-"+cur);if(e)e.scrollIntoView({block:"start"})}};
 nav.addEventListener("click",e=>{const c=e.target.closest(".toc-c");if(c){showText(c.dataset.id,false);return}
  const b=e.target.closest(".toc-seg button");if(b){const s=segs[+b.dataset.s];showText(s.items[0].id,false)}});
 apply();
})();
/* ===== 分頁（單字／課文／文法／其他）：每週頁共用；hash #v #t #t/<課文id> #g #o ===== */
(function(){const nav=$("jump");if(!nav)return;
 const ids=[...nav.querySelectorAll("button[data-sec]")].map(b=>b.dataset.sec);
 function show(id,scroll){ids.forEach(s=>{const el=$("sec-"+s);if(el)el.hidden=s!==id});
  nav.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.sec===id));
  try{TTS&&TTS.cancel&&TTS.cancel()}catch(e){}
  if(id==="v"&&typeof pickStart==="function")pickStart();
  if(scroll)window.scrollTo({top:0,behavior:"instant"})}
 window.showSec=show;
 nav.addEventListener("click",e=>{const b=e.target.closest("button[data-sec]");if(!b)return;const id=b.dataset.sec;
  history.replaceState(null,"",id==="t"&&window.curText?"#t/"+encodeURIComponent(curText()):"#"+id);show(id,true)});
 const parse=()=>{const h=(location.hash||"").replace("#","").replace("sec-",""),k=h.indexOf("/");let id=k<0?h:h.slice(0,k),tid="";
  if(k>=0){try{tid=decodeURIComponent(h.slice(k+1))}catch(e){}}return [id,tid]};
 function apply(first){const [id,tid]=parse();if(!ids.includes(id))return;
  if(id==="t"&&window.showText){if(tid)showText(tid,false);else showText(curText(),false)}
  show(id,false)}
 /* 等其他 script（games.js、srs.js）初始化完再切，行為與舊的頁尾 inline script 相同 */
 setTimeout(()=>apply(true),0);
 addEventListener("hashchange",()=>apply())})();

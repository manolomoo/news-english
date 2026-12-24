/* 貴婦新聞沙龍・介面（salon-ui.js）
   View A 沙龍大廳（週別＋邀請函）→ View B 垂直闖關地圖 → View C 關卡作答 → 過關／失敗畫面。
   需先載入：speech.js、rw.js、rpg.js、srs.js、memhook.js、salon-gen.js、salon-engine.js。 */
(function(){
"use strict";
const E=window.SalonEngine,G=window.SalonGen;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const shuf=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const hasA=k=>!!(k&&window.UNIT_C&&window.UNIT_C[k]);
const unlock=()=>{try{window.TTS&&TTS.unlock()}catch(e){}};
const say=(k,r)=>{if(!k)return Promise.resolve(null);try{return TTS.play(k,r||1)}catch(e){return Promise.resolve(null)}};
const stopAudio=()=>{try{TTS.cancel()}catch(e){}};
const RM=()=>window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
let main,view="hub",curUid=null,run=null,QS=null,R=null;

/* ===== 小工具：吐司、彈窗、特效、小人 ===== */
function toast(m){let t=$("slToast");if(!t){t=document.createElement("div");t.id="slToast";t.className="sl-toast";t.setAttribute("role","status");document.body.appendChild(t)}t.textContent=m;t.classList.remove("on");void t.offsetWidth;t.classList.add("on");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("on"),2200)}
function modal(html,btns,cls){document.querySelectorAll(".sl-modal").forEach(x=>x.remove());const d=document.createElement("div");d.className="sl-modal "+(cls||"");d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
 d.innerHTML=`<div class="sl-mbox">${html}<div class="sl-mbt">${(btns||[{t:"關閉"}]).map((b,i)=>`<button type="button" class="sl-btn ${b.go?"go":""}" data-i="${i}">${esc(b.t)}</button>`).join("")}</div></div>`;
 const close=()=>d.remove();d.addEventListener("click",e=>{const b=e.target.closest("button[data-i]");if(b){const f=(btns||[])[+b.dataset.i];close();if(f&&f.fn)f.fn();return}if(e.target===d)close()});
 document.body.appendChild(d);const g=d.querySelector(".sl-btn.go")||d.querySelector(".sl-btn");if(g)try{g.focus({preventScroll:true})}catch(e){}return d}
function burst(el,n,set){if(!el||RM())return;const r=el.getBoundingClientRect();const box=document.createElement("div");box.className="sl-burst";box.style.left=(r.left+r.width/2)+"px";box.style.top=(r.top+r.height/2)+"px";
 const S=set||["✨","💎","⭐","💖","✨"];for(let i=0;i<(n||14);i++){const s=document.createElement("span");s.textContent=S[i%S.length];const a=Math.random()*Math.PI*2,d=50+Math.random()*90;s.style.setProperty("--dx",Math.cos(a)*d+"px");s.style.setProperty("--dy",Math.sin(a)*d-30+"px");s.style.animationDelay=Math.random()*.12+"s";box.appendChild(s)}
 document.body.appendChild(box);setTimeout(()=>box.remove(),1300)}
function floatXP(el,txt){if(!el)return;const r=el.getBoundingClientRect();const f=document.createElement("div");f.className="sl-fxp";f.textContent=txt;f.style.left=(r.left+r.width/2)+"px";f.style.top=(r.top+12)+"px";document.body.appendChild(f);setTimeout(()=>f.remove(),1500)}
function dressAngry(root){const head=root.querySelector(".dn-head");if(!head||head.querySelector(".dn-angry"))return;
 const smile=head.querySelector('path[d="M54 47q6 6 12 0"]');if(smile)smile.classList.add("dn-smile");
 [...head.querySelectorAll("circle")].forEach(c=>{if((c.getAttribute("fill")||"").toLowerCase()==="#ff9db8")c.classList.add("dn-cheek")});
 const NS="http://www.w3.org/2000/svg",g=document.createElementNS(NS,"g");g.setAttribute("class","dn-angry");
 [["M46 32l10 5","#2d1b2e","2.2"],["M74 32l-10 5","#2d1b2e","2.2"],["M54 51q6-6 12 0","#c4284f","2"]].forEach(([d,c,w])=>{const p=document.createElementNS(NS,"path");p.setAttribute("d",d);p.setAttribute("stroke",c);p.setAttribute("stroke-width",w);p.setAttribute("fill","none");p.setAttribute("stroke-linecap","round");g.appendChild(p)});head.appendChild(g)}
const SVG=()=>window.RPG&&RPG.dancerSVG||"";
function ladyHTML(cls){return`<div class="sl-lady ${cls||""}"><button type="button" class="gm-bd" aria-label="貴婦小人">${SVG()}</button><span class="sl-bub" aria-live="polite"></span></div>`}
function ladyInit(root){root.querySelectorAll(".sl-lady .gm-bd").forEach(b=>{dressAngry(b);b.onclick=()=>ladyDo("spin",700,b)})}
const KS=["cheer","sway","dance","big","angry","spin"];
function ladyDo(k,ms,btn){btn=btn||document.querySelector(".sl-play .sl-lady .gm-bd");if(!btn||RM()&&k!=="angry")return;btn.classList.remove(...KS);void btn.getBoundingClientRect();btn.classList.add(k);clearTimeout(btn._t);btn._t=setTimeout(()=>btn.classList.remove(k),ms||1200)}
function bubble(t,bad){const b=document.querySelector(".sl-play .sl-bub");if(!b)return;b.textContent=t;b.classList.toggle("bad",!!bad);b.classList.add("on");clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove("on"),1800)}
function audioBar(k,label){if(!hasA(k))return"";return`<div class="sl-au" data-k="${esc(k)}">${label?`<span class="sl-aul">${esc(label)}</span>`:""}<button type="button" data-r="1">🔊 正常</button><button type="button" data-r="0.75">🐢 慢速</button><button type="button" data-r="re">🔁 重播</button></div>`}
const lastRate={};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".sl-au button");if(!b)return;const k=b.parentNode.getAttribute("data-k");let r=b.dataset.r;if(r==="re")r=lastRate[k]||1;else r=+r;lastRate[k]=r;unlock();say(k,r)});
document.addEventListener("pointerdown",unlock,{passive:true,capture:true});

/* ===== 路由 ===== */
let routed=false;
function route(){stopAudio();const h=decodeURIComponent(location.hash.slice(1));const P2=window.SalonP2;
 if(P2)P2.stop();
 /* Phase 2：#arcade／#scenario／#g/<id>；第一次進來（沒有 hash）就回到上次選的頁籤 */
 if(P2&&!routed&&!h){routed=true;const t=P2.prefTab();if(t==="arcade"||t==="scenario"){history.replaceState(null,"","#"+t);return route()}}
 routed=true;
 if(P2&&P2.handles(h)){view="p2";P2.route(h,main,curUid);return}
 if(h.indexOf("a/")===0){const ak=h.slice(2);if(view==="play"&&run&&run.ak===ak)return;drawMap(ak);return}
 const U=G.units();const u=U.find(x=>x.id===h);curUid=u?u.id:(curUid||(U.length?U[U.length-1].id:null));drawHub()}
function go(h){if(location.hash==="#"+h)route();else location.hash=h}
function setPlaying(on){document.body.classList.toggle("sl-playing",!!on);if(!on)view=view==="play"?"x":view}

/* ===== View A：沙龍大廳 ===== */
function weekPct(uid){const W=G.weeks()[uid];const d=E.ld();if(W){const ps=W.W.texts.map(t=>G.plan(uid,t.id)).filter(Boolean);if(!ps.length)return 0;return Math.round(ps.reduce((a,p)=>a+E.pct(p,d),0)/ps.length)}
 const ks=Object.keys(d.progress).filter(k=>k.indexOf(uid+":")===0);if(!ks.length)return 0;return null}
function weekCrowns(uid){const W=G.weeks()[uid];if(!W)return 0;const d=E.ld();return W.W.texts.filter(t=>{const p=G.plan(uid,t.id);return p&&E.crowned(p,d)}).length}
function drawHub(){view="hub";setPlaying(false);const U=G.units();const d=E.ld();const r=E.getResume();const wl=E.wrongList();
 let lv=null;try{const s=RPG.st(),v=RPG.lvOf(s.xp);lv={L:v.L,t:RPG.TITLES[Math.min(v.L,RPG.TITLES.length)-1]}}catch(e){}
 const crowns=E.crownCount(d);
 main.innerHTML=`${window.SalonP2?SalonP2.tabsHTML("map"):""}<section class="sl-hero">${ladyHTML("hero")}<div class="sl-hx"><div class="sl-hk">✨ Salon de Nouvelles</div><div class="sl-ht">${lv?`歡迎光臨，${esc(lv.t[1])}`:"歡迎光臨"}</div>
  <div class="sl-hs">把每週課文變成闖關地圖・題型交錯・BOSS 戰・XP 直接連動貴婦養成</div><div class="sl-chips"><span>👑 精通皇冠 <b>${crowns}</b></span><span>⚔️ 錯題 <b>${wl.length}</b></span>${lv?`<span>💎 Lv <b>${lv.L}</b></span>`:""}</div></div></section>
 <div class="sl-quick">
  ${r?`<button type="button" class="sl-qb resume" id="slRes"><span class="i">▶</span><span class="x"><b>繼續上次挑戰</b><small>${esc(r.stageTitle||"")}・第 ${r.qIndex+1} / ${r.questions.length} 題</small><small class="t">${esc(r.title||"")}</small></span></button>`:""}
  ${wl.length?`<button type="button" class="sl-qb rev" id="slRevQ"><span class="i">⚔️</span><span class="x"><b>錯題復仇（${wl.length}）</b><small>答對就從錯題本畢業</small></span></button>`:`<div class="sl-qb none"><span class="i">🌷</span><span class="x"><b>錯題復仇</b><small>目前沒有錯題，繼續保持！</small></span></div>`}
  <button type="button" class="sl-qb ana" id="slAnaQ"><span class="i">📊</span><span class="x"><b>學習分析</b><small>易錯單字・技能正確率・速度</small></span></button>
 </div>
 <nav class="sl-weeks" aria-label="選擇週次">${U.map(u=>{const p=weekPct(u.id);return`<button type="button" class="sl-wk ${u.id===curUid?"on":""}" data-u="${u.id}" aria-pressed="${u.id===curUid}"><b>${esc(u.name)}</b><small>${p==null?"…":p+"%"}${weekCrowns(u.id)?" 👑"+weekCrowns(u.id):""}</small><i style="width:${p||0}%"></i></button>`}).join("")}</nav>
 <div id="slInv" class="sl-invs"><div class="sl-load">💌 邀請函準備中…</div></div>`;
 ladyInit(main);if(window.SalonP2)SalonP2.bindTabs(main,curUid);
 main.querySelectorAll(".sl-wk").forEach(b=>b.onclick=()=>go(b.dataset.u));
 const on=main.querySelector(".sl-wk.on");if(on&&on.scrollIntoView)try{on.scrollIntoView({block:"nearest",inline:"center"})}catch(e){}
 if($("slRes"))$("slRes").onclick=()=>resumeRun();
 if($("slRevQ"))$("slRevQ").onclick=startRevenge;
 $("slAnaQ").onclick=analytics;
 if(!curUid)return;const uid=curUid;
 G.loadWeek(uid).then(wk=>{if(view!=="hub"||curUid!==uid)return;drawInvites(wk)}).catch(e=>{const el=$("slInv");if(el)el.innerHTML=`<div class="sl-load">這一週的資料載入失敗（${esc(e.message)}）</div>`})}
function drawInvites(wk){const el=$("slInv");if(!el)return;const d=E.ld();const U=wk.U;
 el.innerHTML=`<div class="sl-wkh"><b>${esc(U.name)}｜${esc(U.dates)}</b><span>${esc(U.title)}</span></div>`+wk.W.texts.map(t=>{const p=G.plan(wk.uid,t.id);if(!p)return"";E.noteTotal(p);const pc=E.pct(p,d),cr=E.crowned(p,d);
  const sz={long:"長篇沙龍",medium:"中篇沙龍",flash:"快報速遞"}[p.size];const nC=p.nodes.filter(n=>n.type==="chest").length,nH=p.nodes.filter(n=>n.type==="hidden").length;
  return`<a class="sl-inv ${p.theme.cls}${cr?" crowned":""}" href="#a/${encodeURIComponent(p.ak)}"><span class="sl-ivi" aria-hidden="true">${p.theme.ico}</span><span class="sl-ivx">
  <span class="sl-ivb">${esc(p.theme.name)}・${sz}</span><span class="sl-ivt">${esc(t.title)}</span><span class="sl-ivm">${p.stages} 關${nC?"・🎁 寶箱":""}${nH?"・💎 神秘珍寶":""}・👑 BOSS</span>
  <span class="sl-pb"><i style="width:${pc}%"></i></span><span class="sl-ivp">${pc===100?"全部通關":pc?"完成 "+pc+"%":"尚未開始"}</span></span>${cr?'<span class="sl-crown" title="精通皇冠">👑</span>':""}<span class="sl-go">›</span></a>`}).join("")}

/* ===== 學習分析 ===== */
function analytics(){const d=E.ld(),s=d.stats;const acc=s.totalAnswered?Math.round(s.totalCorrect/s.totalAnswered*100):0;const wl=E.wrongList().slice().sort((a,b)=>(b.count||0)-(a.count||0)).slice(0,10);
 const bars=Object.entries(E.SKILLS).map(([k,n])=>{const b=s.bySkill[k]||{n:0,ok:0};const p=b.n?Math.round(b.ok/b.n*100):0;return`<div class="sl-sk"><span>${n}</span><span class="sl-pb"><i style="width:${p}%"></i></span><span class="v">${b.n?p+"%":"—"}<small>${b.n} 題</small></span></div>`}).join("");
 const html=`<div class="sl-mt">📊 學習分析</div><div class="sl-kpi"><div><b>${s.totalAnswered}</b><small>作答題數</small></div><div><b>${acc}%</b><small>首答正確率</small></div><div><b>${s.avgMs?(s.avgMs/1000).toFixed(1)+"s":"—"}</b><small>平均作答</small></div><div><b>${s.hintUsed}</b><small>使用提示</small></div></div>
 <div class="sl-ms">技能正確率</div>${bars}<div class="sl-ms">易錯單字・句子</div>${wl.length?`<ol class="sl-wl">${wl.map(e=>`<li><span class="w">${esc(e.word)}</span><span class="z">${esc(e.zh||"")}</span><span class="c">錯 ${e.count||1} 次</span>${hasA(e.say||e.word)?`<button type="button" class="sl-mini" data-say="${esc(e.say||e.word)}" aria-label="播放">🔊</button>`:""}</li>`).join("")}</ol>`:'<div class="sl-empty">目前沒有錯題，繼續保持！</div>'}`;
 const m=modal(html,E.wrongList().length?[{t:"⚔️ 錯題復仇",go:1,fn:startRevenge},{t:"關閉"}]:[{t:"關閉",go:1}],"wide");
 m.querySelectorAll("[data-say]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();unlock();say(b.dataset.say)}))}

/* ===== View B：闖關地圖 ===== */
function drawMap(ak){view="map";setPlaying(false);const uid=ak.split(":")[0],tid=ak.slice(uid.length+1);curUid=uid;
 main.innerHTML='<div class="sl-load">🗺️ 地圖展開中…</div>';
 G.loadWeek(uid).then(()=>{if(view!=="map")return;const p=G.plan(uid,tid);if(!p){main.innerHTML='<div class="sl-load">找不到這篇課文。<a href="#'+uid+'">回大廳</a></div>';return}E.noteTotal(p);renderMap(p)}).catch(e=>{main.innerHTML=`<div class="sl-load">載入失敗：${esc(e.message)}</div>`})}
const XS=[50,76,50,24],GAP=112,TOP=64;
function renderMap(p){const d=E.ld(),st=E.states(p,d),pc=E.pct(p,d),cr=E.crowned(p,d),r=E.getResume();
 const pts=st.map((x,i)=>({x:XS[i%4],y:TOP+i*GAP}));const H=TOP*2+(st.length-1)*GAP+30;
 const path=pts.map((q,i)=>{if(!i)return`M${q.x} ${q.y}`;const a=pts[i-1],m=(a.y+q.y)/2;return`C${a.x} ${m} ${q.x} ${m} ${q.x} ${q.y}`}).join(" ");
 let ci=st.findIndex(x=>x.s==="current");const lastDone=st.map(x=>x.s==="done"||x.s==="opened").lastIndexOf(true);if(ci<0)ci=lastDone>=0?lastDone:0;
 const prog=pts.slice(0,ci+1).map((q,i,a)=>{if(!i)return`M${q.x} ${q.y}`;const b=a[i-1],m=(b.y+q.y)/2;return`C${b.x} ${m} ${q.x} ${m} ${q.x} ${q.y}`}).join(" ");
 const nodes=st.map((x,i)=>{const n=x.n,q=pts[i];let ico,cls="sl-node ty-"+n.type+" st-"+x.s,extra="";
  if(n.type==="chest"){ico=x.s==="opened"?"✨":x.s==="ready"?"🎁":"🎁"}else if(n.type==="hidden"){ico=x.s==="opened"?"💠":x.s==="ready"?"💎":"❔"}
  else{ico=x.s==="locked"?"🔒":n.type==="boss"?"👑":n.ico;if(x.c)extra=`<span class="sl-stars">${"★".repeat(x.c.stars)}${"☆".repeat(3-x.c.stars)}${x.c.perfect?" 💎":""}</span>`}
  const resumeHere=r&&r.articleKey===p.ak&&r.stageId===n.id;
  return`<button type="button" class="${cls}" style="left:${q.x}%;top:${q.y}px" data-i="${i}" aria-label="${esc(n.title)}（${{done:"已通過",current:"目前關卡",open:"可挑戰",locked:"未解鎖",ready:"可開啟",opened:"已開啟"}[x.s]}）">
   <span class="sl-nc">${ico}</span><span class="sl-nl">${esc(n.title)}</span>${extra}${resumeHere?'<span class="sl-rs">續玩</span>':""}</button>`}).join("");
 const lq=pts[ci],side=lq.x>=50?-1:1;
 main.innerHTML=`<div class="sl-maphd ${p.theme.cls}"><a class="sl-back2" href="#${p.uid}">‹ 大廳</a><div class="sl-mx"><span class="sl-ivb">${p.theme.ico} ${esc(p.theme.name)}</span><h2>${esc(p.title)}</h2>
  <div class="sl-mm"><span class="sl-pb"><i style="width:${pc}%"></i></span><span>${pc}%</span>${cr?'<span class="sl-crownb">👑 已精通</span>':'<span class="sl-crownb off">👑 擊敗 BOSS 解鎖皇冠</span>'}</div></div></div>
  ${r&&r.articleKey===p.ak?`<button type="button" class="sl-resbar" id="slMapRes">▶ 繼續「${esc(r.stageTitle)}」第 ${r.qIndex+1} / ${r.questions.length} 題</button>`:""}
  <div class="sl-map" style="height:${H}px"><svg class="sl-path" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" class="base"/><path d="${prog}" class="gold"/></svg>
  ${nodes}<div class="sl-maplady" style="left:calc(${lq.x}% + ${side*58}px);top:${lq.y-44}px">${ladyHTML("map")}</div></div>
  <p class="sl-foot">${esc(p.tag||"")}｜題目全部來自這篇課文的單字、句子與文法</p>`;
 ladyInit(main);
 if($("slMapRes"))$("slMapRes").onclick=()=>resumeRun();
 main.querySelectorAll(".sl-node").forEach(b=>b.onclick=()=>{const x=st[+b.dataset.i];nodeTap(p,x,b)});
 const cur=main.querySelector(".sl-node.st-current")||main.querySelector(".sl-node.st-ready");if(cur&&cur.scrollIntoView&&window.scrollY<10)setTimeout(()=>{try{cur.scrollIntoView({block:"center",behavior:RM()?"auto":"smooth"})}catch(e){}},120)}
function nodeTap(p,x,el){const n=x.n;
 if(n.type==="chest"){if(x.s==="ready")openChest(p,n,el);else if(x.s==="opened")toast("這個寶箱已經開過囉 ✨");else toast("通過前一關就能打開寶箱 🎁");return}
 if(n.type==="hidden"){if(x.s==="ready")openGem(p,n,el);else if(x.s==="opened")toast("神秘珍寶已收藏 💠");else toast("任一關全對，或通過一半關卡，就會出現神秘珍寶 💎");return}
 if(x.s==="locked"){toast("先通過前一關 🔒");return}
 const r=E.getResume();
 if(r&&r.articleKey===p.ak&&r.stageId===n.id){modal(`<div class="sl-mt">${esc(n.title)}</div><p>上次停在第 ${r.qIndex+1} / ${r.questions.length} 題，要接著玩嗎？</p>`,[{t:"▶ 繼續",go:1,fn:()=>resumeRun()},{t:"重新開始",fn:()=>startStage(p,n)}]);return}
 if(r){modal(`<div class="sl-mt">開始新挑戰？</div><p>你還有「${esc(r.stageTitle)}」沒完成（第 ${r.qIndex+1} 題）。開始新關卡會放棄那一局的進度。</p>`,[{t:"開始新關卡",go:1,fn:()=>startStage(p,n)},{t:"先去續玩",fn:()=>resumeRun()}]);return}
 startStage(p,n)}
const LUX=["香檳金珍珠胸針","玫瑰金絲巾扣","鑽石耳環一對","絲緞晚宴手拿包","粉鑽戒指","珍珠三層項鍊","法式蕾絲扇","白金手鍊"];
function openChest(p,n,el){burst(el,18,["💎","✨","🎁","👜","💍"]);E.sfx("chest");const xp=E.awardOnce("chest|"+p.ak+"|"+n.id,p.uid);E.setChest(p.ak,n.id,"chest");const lux=LUX[(p.ak.length+p.stages)%LUX.length];
 modal(`<div class="sl-chest"><span class="lid">🎁</span><span class="glow"></span></div><div class="sl-mt">貴婦寶箱開啟！</div><p>妳獲得了 <b>${lux}</b> 一件，沙龍名聲大增。</p><div class="sl-big">${xp?"+"+xp+" XP":"已領取過"}</div>`,[{t:"太好了",go:1,fn:()=>renderMap(p)}],"chest");if(window.RPG&&!RM())ladyDo("big",1500,document.querySelector(".sl-maplady .gm-bd"))}
function openGem(p,n,el){burst(el,16,["💎","💠","✨"]);E.sfx("chest");const xp=E.awardOnce("hidden|"+p.ak+"|"+n.id,p.uid);E.setChest(p.ak,n.id,"hidden");const W=G.weeks()[p.uid],t=W&&W.W.texts.find(x=>x.id===p.tid);
 modal(`<div class="sl-gem">💎</div><div class="sl-mt">發現神秘珍寶！</div>${t&&t.note?`<div class="sl-note"><b>沙龍秘辛</b>${esc(t.note)}</div>`:""}<div class="sl-big">${xp?"+"+xp+" XP":"已領取過"}</div>`,[{t:"收進珠寶盒",go:1,fn:()=>renderMap(p)}],"chest")}

/* ===== View C：作答 ===== */
function newRun(o){return Object.assign({qIndex:0,answers:[],combo:0,maxCombo:0,wrongCount:0,hearts:3,hints:0,hinted:{},awarded:{},startedAt:Date.now(),xp0:E.xpNow()},o)}
function toResume(r){return{articleKey:r.ak,stageId:r.sid,qIndex:r.qIndex,questions:r.questions,answers:r.answers,combo:r.combo,maxCombo:r.maxCombo,wrongCount:r.wrongCount,startedAt:r.startedAt,
 hearts:r.hearts,hints:r.hints,hinted:r.hinted,awarded:r.awarded,xp0:r.xp0,title:r.title,stageTitle:r.stageTitle,boss:r.boss,rev:r.rev,uid:r.uid}}
const save=()=>{if(run)E.saveResume(toResume(run))};
function startStage(p,n){const qs=G.genStage(p.uid,p.tid,n.id);if(!qs.length){toast("這一關素材不足，先跳過");return}
 run=newRun({ak:p.ak,sid:n.id,uid:p.uid,title:p.title,stageTitle:n.title,boss:n.type==="boss",questions:qs});save();drawPlay()}
function startRevenge(){const items=E.wrongList().slice(0,8);if(!items.length){toast("目前沒有錯題，繼续保持！".replace("续","續"));return}
 const uids=[...new Set(items.map(e=>e.uid))];main.innerHTML='<div class="sl-load">⚔️ 錯題整隊中…</div>';view="loading";
 Promise.all(uids.map(u=>G.loadWeek(u).catch(()=>null))).then(()=>{const qs=G.genRevenge(items);if(!qs.length){toast("錯題資料找不到對應課文");route();return}
  run=newRun({ak:"_rev",sid:"rev",uid:items[0].uid,title:"錯題復仇模式",stageTitle:"⚔️ 錯題復仇",rev:true,questions:qs});save();drawPlay()})}
function resumeRun(){const r=E.getResume();if(!r)return toast("沒有可續玩的挑戰");const uids=[...new Set(r.questions.map(q=>q.uid).filter(Boolean))];
 main.innerHTML='<div class="sl-load">▶ 回到上次的座位…</div>';view="loading";
 Promise.all(uids.map(u=>G.loadWeek(u).catch(()=>null))).then(()=>{run=newRun({ak:r.articleKey,sid:r.stageId,uid:r.uid||uids[0],title:r.title,stageTitle:r.stageTitle,boss:!!r.boss,rev:!!r.rev,questions:r.questions});
  ["qIndex","answers","combo","maxCombo","wrongCount","hearts","hints","hinted","awarded","startedAt","xp0"].forEach(k=>{if(r[k]!=null)run[k]=r[k]});
  if(run.qIndex>=run.questions.length)run.qIndex=run.questions.length-1;if(run.ak!=="_rev"&&location.hash!=="#a/"+encodeURIComponent(run.ak)){history.replaceState(null,"","#a/"+encodeURIComponent(run.ak))}drawPlay()})}
function quit(){stopAudio();save();const ak=run&&run.ak;run=null;setPlaying(false);view="x";toast("進度已保存，隨時回來續玩 💾");if(ak&&ak!=="_rev")drawMap(ak);else{location.hash=curUid||"";route()}}

function drawPlay(){view="play";setPlaying(true);window.scrollTo(0,0);
 main.innerHTML=`<div class="sl-play${run.boss?" boss":""}${run.rev?" rev":""}">
 <div class="sl-top"><button type="button" class="sl-x" id="slQuit" aria-label="離開並保存">✕</button><div class="sl-tt"><small>${esc(run.rev?"錯題復仇":run.title)}</small><b>${esc(run.stageTitle)}</b></div></div>
 <div class="sl-top2"><div class="sl-prog"><i id="slProg"></i></div><span class="sl-combo" id="slCombo"></span>${run.boss?'<span class="sl-hearts" id="slHearts"></span>':""}<button type="button" class="sl-hint" id="slHint">💡</button></div>
 ${run.boss?'<div class="sl-bossban">👑 BOSS 終極晚宴・答錯兩次會失去一顆心</div>':""}
 <div class="sl-stage">${ladyHTML("play")}<div class="sl-card" id="slCard"></div></div>
 <div class="sl-bar" id="slBar"></div>
 <div class="sl-sheet" id="slSheet" aria-live="polite"></div></div>`;
 ladyInit(main);$("slQuit").onclick=quit;$("slHint").onclick=useHint;renderQ()}
function hud(){const n=run.questions.length;$("slProg").style.width=Math.round(run.qIndex/n*100)+"%";const c=$("slCombo");c.textContent=run.combo>=2?"🔥 連擊 ×"+run.combo:"";c.classList.toggle("on",run.combo>=2);if(run.combo>=3){c.classList.remove("pulse");void c.offsetWidth;c.classList.add("pulse")}
 const h=$("slHearts");if(h)h.innerHTML=[0,1,2].map(i=>`<span class="${i<run.hearts?"":"off"}">${i<run.hearts?"❤️":"🤍"}</span>`).join("");
 const[mx,left]=E.hints();const hb=$("slHint");hb.textContent=mx?"💡 管家 "+left+"/"+mx:"💡 提示";hb.title=mx?"每日管家提示（貴婦等級能力）":"小提示（不扣次數）";hb.disabled=!!(QS&&QS.done)||(R&&R.noHint)}
function renderQ(){const q=run.questions[run.qIndex];QS={tries:0,firstDone:false,revealed:false,t0:Date.now(),done:false,hinted:!!run.hinted[run.qIndex]};
 const card=$("slCard"),T=G.TYPES[q.type]||{n:q.type,ico:"❓"};sheetHide();$("slBar").innerHTML="";$("slBar").classList.remove("on");
 card.className="sl-card in";void card.offsetWidth;
 R=RENDER[q.type]?RENDER[q.type](q):null;
 card.innerHTML=`<div class="sl-qh"><span class="sl-tb">${T.ico} ${esc(T.n)}</span><span class="sl-qn">${run.qIndex+1} / ${run.questions.length}</span></div><div class="sl-qb2">${R?R.html:"（題型載入失敗）"}</div><div class="sl-rv" id="slRv" hidden></div>`;
 if(R&&R.bind)R.bind(card);hud();
 /* v52：出題即自動唸（僅限畫面顯示的英文＝題目、音檔不是答案的題型；見 RENDER 的 {auto}）。夜間無聲時不播；先停前一段；被瀏覽器擋時靜默 */
 if(R&&R.auto&&hasA(R.auto)){const Rq=R;setTimeout(()=>{if(!run||run.questions[run.qIndex]!==q||R!==Rq||(QS&&QS.done))return;if(quietNow())return;try{window.TTS&&TTS.cancel()}catch(e){}const p=say(Rq.auto,1);if(p&&p.catch)p.catch(()=>{})},150)}}
const quietNow=()=>!!(window.SalonP3&&((SalonP3.quiet&&SalonP3.quiet())||(SalonP3.isQuiet&&SalonP3.isQuiet())));
const curQ=()=>run.questions[run.qIndex];

/* 第一次結果：寫帳本、XP、統計（每題只一次；重新整理也不會再給） */
function first(ok){if(QS.firstDone)return;QS.firstDone=true;const q=curQ(),qi=run.qIndex;if(run.awarded[qi])return;run.awarded[qi]=1;save();
 const r=E.awardAnswer(q,ok);E.record(q,ok,Date.now()-QS.t0,q.type!=="echo_speak");if(q.wb)E.wrongResolve(q.wb,ok);
 if(r.xp)floatXP($("slCard"),"+"+r.xp+" XP");save()}
function correct(){if(QS.done)return;QS.done=true;const q=curQ();first(true);const clean=QS.tries===0&&!QS.revealed;
 run.answers[run.qIndex]={ok:clean,tries:QS.tries,hint:QS.hinted};if(clean){run.combo++;run.maxCombo=Math.max(run.maxCombo,run.combo)}
 E.sfx("ok");burst($("slCard"),clean?16:8);ladyDo(clean&&run.combo>=3?"big":clean?"dance":"cheer",1500);
 const B_OK=["Olé!","太優雅了！","Bravo!","完美！","讚！"],B_RE=["記住囉！","很好，這次對了！"];bubble(clean?(run.combo>=3?"連擊 ×"+run.combo+"！":B_OK[run.qIndex%B_OK.length]):B_RE[run.qIndex%2]);
 save();hud();sheetOK(q,clean)}
function wrong(v){if(QS.done)return;const q=curQ();QS.tries++;first(false);run.combo=0;run.wrongCount++;E.sfx("bad");ladyDo("angry",1000);
 const B=["哼！再想想","不對啦～","差一點！"];bubble(B[Math.min(QS.tries,3)-1],true);
 if(run.boss&&QS.tries===2){run.hearts=Math.max(0,run.hearts-1);const h=$("slHearts");if(h){h.classList.remove("hit");void h.offsetWidth;h.classList.add("hit")}}
 let step=Math.min(QS.tries,3);if(R&&R.wrong){const r=R.wrong(step,v);if(r==="reveal")step=3}
 if(step>=3&&!QS.revealed){QS.revealed=true;if(R&&R.reveal)R.reveal();if(q.type!=="match_pairs")E.wrongAdd(q,q.info&&q.info.w?q.info:null)}
 save();hud();sheetWrong(q,step)}
function useHint(){if(!QS||QS.done||!R)return;const q=curQ();const[mx,left]=E.hints();let used="";
 if(left>0&&R.strong&&R.canStrong&&R.canStrong()&&E.useButler()){R.strong();used="butler"}
 if(!QS.hinted){QS.hinted=true;run.hinted[run.qIndex]=1;run.hints++;E.hintUsedInc()}
 if(used){bubble("管家出手了 🤵");toast("🤵 管家提示：今天剩 "+E.hints()[1]+" 次")}else{sheetMsg("hint","💡 小提示",esc(q.hint||"再聽一次、看看中文提示。"),"知道了")}
 save();hud()}

/* ===== 回饋抽屜 ===== */
function sheetHide(){const s=$("slSheet");if(s){s.className="sl-sheet";s.innerHTML=""}}
function sheetShow(cls,html){const s=$("slSheet");s.className="sl-sheet "+cls;s.innerHTML=`<div class="sl-shi">${html}</div>`;void s.offsetWidth;s.classList.add("on");return s}
function explain(q){const k=q.fau||q.au||(q.info&&hasA(q.info.say)?q.info.say:null);let h="";
 if(q.type==="match_pairs")h+=`<ul class="sl-pl">${q.pairs.map(p=>`<li><b>${esc(p.w)}</b><span>${esc(p.zh)}</span>${hasA(p.au)?`<button type="button" class="sl-mini" data-say="${esc(p.au)}" aria-label="播放 ${esc(p.w)}">🔊</button>`:""}</li>`).join("")}</ul>`;
 else if(q.type==="reading_qa")h+=`<div class="sl-en">Q: ${esc(q.q)}</div><div class="sl-en">A: ${esc(q.ans)}</div>`;
 else if(q.type==="grammar_fill")h+=`<div class="sl-gp">⚗️ ${esc(q.pat||q.ans)}</div><div class="sl-en">${esc(q.en)}</div><div class="sl-zh">${esc(q.zh)}</div>`;
 else{h+=`<div class="sl-en">${esc(q.en)}${q.ipa?` <span class="sl-ipa">${esc(q.ipa)}</span>`:""}</div>${q.zh?`<div class="sl-zh">${esc(q.zh)}</div>`:""}`}
 if(q.type==="reading_tf"&&q.expl)h+=`<div class="sl-ex">${esc(q.expl)}</div>`;
 if(k&&q.type!=="match_pairs")h+=audioBar(k);
 if(q.ex&&q.type!=="grammar_fill"){h+=`<div class="sl-ex">📝 ${esc(q.ex)}${q.exzh?`<small>${esc(q.exzh)}</small>`:""}</div>`;if(q.exau&&q.exau!==k)h+=audioBar(q.exau,"例句")}
 if(q.info&&window.MemHook)h+=MemHook.slot(q.info.w,q.info.say);return h}
function bindSheet(s){s.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>{unlock();say(b.dataset.say)});if(window.MemHook)MemHook.fill(s)}
function sheetOK(q,clean){const last=run.qIndex>=run.questions.length-1;const dead=run.boss&&run.hearts<=0;
 const s=sheetShow("ok"+(clean?"":" re"),`<div class="sl-sht">${clean?"✨ 答對了！":"👍 很好，這次記住了"}${clean&&run.combo>=3?` <span class="sl-cb">連擊 ×${run.combo}</span>`:""}</div><div class="sl-shb">${explain(q)}</div><button type="button" class="sl-btn go sl-next" id="slNext">${dead?"看結果 →":last?"看成績 →":"下一題 →"}</button>`);
 bindSheet(s);const nb=$("slNext");nb.onclick=next;try{nb.focus({preventScroll:true})}catch(e){}}
function sheetWrong(q,step){const T=["","🌹 再試一次","🧡 再給妳一次機會","💡 正確答案在這裡"];let body="";
 if(step===1)body=`<p>${esc(q.hint||"再想想看～")}</p>`;
 else if(step===2)body=`<p>${R&&R.clue2?R.clue2():esc(q.hint||"")}</p>`;
 else body=`<p class="sl-ans">正確答案：<b>${esc(ansText(q))}</b></p><div class="sl-shb">${explain(q)}</div><p class="sl-mu">已加入錯題本，之後會在「錯題復仇」再見面。${R&&R.again?R.again:"請自己再答一次，加深印象。"}</p>`;
 const s=sheetShow("bad s"+step,`<div class="sl-sht">${T[step]}</div>${body}<button type="button" class="sl-btn" id="slAgain">${step>=3?"我來答一次":"知道了，再試一次"}</button>`);bindSheet(s);$("slAgain").onclick=()=>{s.classList.remove("on");stopAudio();if(R&&R.focus)R.focus()}}
function sheetMsg(cls,t,body,btn){const s=sheetShow(cls,`<div class="sl-sht">${t}</div><p>${body}</p><button type="button" class="sl-btn" id="slAgain">${esc(btn)}</button>`);$("slAgain").onclick=()=>s.classList.remove("on")}
function ansText(q){if(q.type==="reading_tf")return q.ans==="T"?"正確 True":"錯誤 False";if(q.type==="match_pairs")return"見下方配對";return q.ans}
function next(){stopAudio();if(run.boss&&run.hearts<=0)return finish(true);run.qIndex++;if(run.qIndex>=run.questions.length)return finish(false);save();renderQ()}

/* ===== 過關／失敗 ===== */
function finish(failed){const qs=run.questions;const graded=qs.map((q,i)=>({q,a:run.answers[i]})).filter(x=>x.q.type!=="echo_speak");const ok=graded.filter(x=>x.a&&x.a.ok).length;
 const acc=graded.length?ok/graded.length:1;const stars=acc>=.9?3:acc>=.7?2:1;const perfect=acc===1&&!run.hints;const xpRun=Math.max(0,E.xpNow()-(run.xp0||0));const r=run;E.clearResume();run=null;
 if(r.rev){E.sfx("clear");resultScreen({title:"⚔️ 復仇完成！",sub:`首答正確 ${ok} / ${graded.length}，答對的錯題已從錯題本畢業`,stars:0,xp:xpRun,btns:[E.wrongList().length?{t:"再復仇一輪",go:1,fn:startRevenge}:{t:"回到大廳",go:1,fn:()=>{go(curUid||"")}},{t:"回到大廳",fn:()=>{location.hash=curUid||"";route()}}]});return}
 const uid=r.ak.split(":")[0],tid=r.ak.slice(uid.length+1);const p=G.plan(uid,tid);
 if(failed){resultScreen({fail:true,title:"BOSS 還在優雅地冷笑…",sub:"三顆心都用完了。錯題已收進錯題本，整理一下再來挑戰！",stars:0,xp:xpRun,btns:[{t:"再挑戰一次",go:1,fn:()=>{const n=p.nodes.find(x=>x.id===r.sid);startStage(p,n)}},{t:"回到地圖",fn:()=>drawMap(r.ak)}]});return}
 E.clearStage(r.ak,r.sid,{stars,perfect,acc});let bonus=E.awardOnce("clear|"+r.ak+"|"+r.sid,uid);if(r.boss)bonus+=E.awardOnce("crown|"+r.ak,uid);
 const xp=Math.max(0,E.xpNow()-(r.xp0||0));const st=E.states(p);const nx=st.find(x=>(x.n.type==="stage"||x.n.type==="boss")&&x.s==="current");const box=st.find(x=>(x.n.type==="chest"||x.n.type==="hidden")&&x.s==="ready");
 E.sfx("clear");const btns=[];if(box)btns.push({t:box.n.type==="chest"?"🎁 開寶箱":"💎 領神秘珍寶",go:1,fn:()=>{drawMap(r.ak);setTimeout(()=>{const el=document.querySelector('.sl-node.ty-'+box.n.type+'.st-ready');if(el)el.click()},400)}});
 if(nx)btns.push({t:"挑戰下一關 →",go:!box,fn:()=>startStage(p,nx.n)});btns.push({t:"回到地圖",go:!box&&!nx,fn:()=>drawMap(r.ak)});
 resultScreen({title:r.boss?"👑 BOSS 擊敗！":"🎉 過關！",sub:r.stageTitle,stars,perfect,crown:r.boss,acc,xp,bonus,combo:r.maxCombo,btns})}
function resultScreen(o){view="result";setPlaying(true);window.scrollTo(0,0);
 main.innerHTML=`<div class="sl-result${o.fail?" fail":""}${o.crown?" crown":""}">${ladyHTML("res")}<h2>${esc(o.title)}</h2><p class="sl-rsub">${esc(o.sub||"")}</p>
 ${o.stars?`<div class="sl-rstars">${[1,2,3].map(i=>`<span class="${i<=o.stars?"on":""}" style="animation-delay:${i*.18}s">★</span>`).join("")}</div>`:""}
 <div class="sl-rbadges">${o.perfect?'<span class="pf">💎 完美通關</span>':""}${o.crown?'<span class="cr">👑 精通皇冠</span>':""}${o.combo>=3?`<span>🔥 最高連擊 ${o.combo}</span>`:""}</div>
 <div class="sl-rkpi">${o.acc!=null?`<div><b>${Math.round(o.acc*100)}%</b><small>首答正確率</small></div>`:""}<div><b>+${o.xp}</b><small>本局 XP${o.bonus?"（含過關獎勵 "+o.bonus+"）":""}</small></div></div>
 <div class="sl-rbt">${o.btns.map((b,i)=>`<button type="button" class="sl-btn ${b.go?"go":""}" data-i="${i}">${esc(b.t)}</button>`).join("")}</div></div>`;
 ladyInit(main);main.querySelectorAll(".sl-rbt button").forEach(b=>b.onclick=()=>{setPlaying(false);o.btns[+b.dataset.i].fn()});
 const L=main.querySelector(".sl-lady .gm-bd");if(!o.fail){setTimeout(()=>ladyDo("big",1600,L),300);setTimeout(()=>burst(main.querySelector(".sl-rstars")||main.querySelector("h2"),24,["💎","✨","⭐","👑","💖"]),250)}else setTimeout(()=>ladyDo("angry",1000,L),300)}

/* ===== 題型渲染 ===== */
const TF={T:"✔ 正確 True",F:"✘ 錯誤 False"};
function mcq(q,head,opts){const long=q.opts.some(o=>String(o).length>14)||q.type==="reading_tf";
 return{html:head+`<div class="sl-opts${long?" long":""}">${q.opts.map((o,i)=>`<button type="button" class="sl-opt" data-i="${i}">${esc(q.type==="reading_tf"?TF[o]:o)}</button>`).join("")}</div>`,
 auto:opts&&opts.auto,
 bind(card){this.card=card;card.querySelectorAll(".sl-opt").forEach(b=>b.onclick=()=>{if(QS.done||b.disabled)return;const v=q.opts[+b.dataset.i];if(E.check(q,v)){b.classList.add("right");card.querySelectorAll(".sl-opt").forEach(x=>{if(x!==b)x.disabled=true});correct()}else{b.classList.add("wrong");b.disabled=true;wrong(v)}})},
 enabledWrong(){return[...this.card.querySelectorAll(".sl-opt")].filter(b=>!b.disabled&&q.opts[+b.dataset.i]!==q.ans)},
 wrong(step){const w=this.enabledWrong();if(step===2){shuf(w).slice(0,Math.max(0,w.length-1)).forEach(b=>{b.disabled=true;b.classList.add("gone")})}
  if(!this.enabledWrong().length)return"reveal"},
 reveal(){this.card.querySelectorAll(".sl-opt").forEach(b=>{if(q.opts[+b.dataset.i]===q.ans){b.classList.add("glow");b.disabled=false}else{b.disabled=true;b.classList.add("gone")}})},
 clue2(){return"已經幫妳刪掉錯的選項了。"+esc(q.hint||"")},
 canStrong(){return this.enabledWrong().length>1},strong(){const w=this.enabledWrong();if(w.length>1){const b=w[Math.floor(Math.random()*w.length)];b.disabled=true;b.classList.add("gone")}},
 again:"點一下發光的正確答案，加深印象。",focus(){}}}
const ipaSm=p=>{p=String(p||"");const m=/US\s*(\/[^/]+\/)/.exec(p);return m?m[1]:p.split(/[；;]/)[0]};
function bigPlay(k){return hasA(k)?`<button type="button" class="sl-bigplay" data-k="${esc(k)}" aria-label="播放">🔊</button>`:""}
function bindBig(card){card.querySelectorAll(".sl-bigplay").forEach(b=>b.onclick=()=>{unlock();b.classList.remove("ping");void b.offsetWidth;b.classList.add("ping");say(b.dataset.k,lastRate[b.dataset.k]||1)})}
function withBig(r){const b=r.bind;r.bind=function(card){b.call(this,card);bindBig(card)};return r}
const RENDER={
 en_to_zh:q=>mcq(q,`<div class="sl-pr">這個單字的中文意思是？</div><div class="sl-word">${esc(q.prompt)}</div><div class="sl-meta">${q.sub?`<span>${esc(q.sub)}</span>`:""}${q.ipa?`<span class="sl-ipa">${esc(ipaSm(q.ipa))}</span>`:""}</div>${audioBar(q.au)}`,{auto:q.au}),
 zh_to_en:q=>mcq(q,`<div class="sl-pr">選出對應的英文</div><div class="sl-word zh">${esc(q.prompt)}</div>`),
 listen_word:q=>withBig(mcq(q,`<div class="sl-pr">聽 Andrew 唸，選出聽到的單字</div>${bigPlay(q.au)}${audioBar(q.au)}`,{auto:q.au})),
 listen_zh:q=>withBig(mcq(q,`<div class="sl-pr">聽音，選出正確的中文意思</div>${bigPlay(q.au)}${audioBar(q.au)}`,{auto:q.au})),
 listen_blank:q=>mcq(q,`<div class="sl-pr">聽完整句子，選出空格裡的字詞</div>${audioBar(q.au)}<div class="sl-sent">${blankify(q.text)}</div>`,{auto:q.au}),
 grammar_fill:q=>q.mode==="fill"?mcq(q,`<div class="sl-pr">文法填空</div><div class="sl-gp">⚗️ ${esc(q.pat)}</div><div class="sl-sent">${blankify(q.text)}</div>`)
  :mcq(q,`<div class="sl-pr">這句話畫線的部分，用了哪一個文法重點？</div><div class="sl-sent">${hlify(q.text,q.hl)}</div>${audioBar(q.au)}`,{auto:q.au}),
 text_cloze:q=>mcq(q,`<div class="sl-pr">課文原句挖空：選出關鍵字</div><div class="sl-sent">${blankify(q.text)}</div>`),
 en_to_zh_sentence:q=>mcq(q,`<div class="sl-pr">選出這句課文的正確翻譯</div><div class="sl-sent">${esc(q.text)}</div>${audioBar(q.au)}`,{auto:q.au}),
 reading_tf:q=>mcq(q,`<div class="sl-pr">根據課文，這句話正確嗎？</div><div class="sl-sent quote">${esc(q.stmt)}</div>`),
 reading_qa:q=>mcq(q,`<div class="sl-pr">課文細節問答</div><div class="sl-sent quote">❓ ${esc(q.q)}</div>${audioBar(q.au)}`,{auto:q.au}),
 match_pairs:q=>matchR(q),letter_scramble:q=>tilesR(q),missing_letters:q=>missR(q),spell_full:q=>spellR(q),word_order:q=>orderR(q),echo_speak:q=>echoR(q)};
function blankify(t){return esc(t).replace("＿＿＿",'<span class="sl-blank">＿＿＿</span>')}
function hlify(t,hl){let s=esc(t);(hl||[]).forEach(h=>{const e=esc(h);s=s.replace(e,"<u>"+e+"</u>")});return s}

/* 英中配對 */
function matchR(q){const P=q.pairs;const en=shuf(P.map((p,i)=>i)),zh=shuf(P.map((p,i)=>i));const st={sel:{e:null,z:null},done:new Set(),miss:{}};let card;
 const r={html:`<div class="sl-pr">點一個英文、再點對應的中文，配對成功就會消失</div><div class="sl-match"><div class="col">${en.map(i=>`<button type="button" class="sl-mt-b en" data-e="${i}">${esc(P[i].w)}</button>`).join("")}</div><div class="col">${zh.map(i=>`<button type="button" class="sl-mt-b zh" data-z="${i}">${esc(P[i].zh)}</button>`).join("")}</div></div>`,
 noHint:false,
 bind(c){card=c;c.querySelectorAll(".sl-mt-b").forEach(b=>b.onclick=()=>tap(b))},
 canStrong(){return st.done.size<P.length},
 strong(){const i=P.findIndex((p,k)=>!st.done.has(k));if(i<0)return;const z=card.querySelector(`[data-z="${i}"]`),e=card.querySelector(`[data-e="${i}"]`);[z,e].forEach(x=>{x.classList.add("glow")})},
 clue2(){return"發亮的就是正確的另一半。"},focus(){}};
 function tap(b){if(QS.done||b.classList.contains("gone"))return;const isE=b.classList.contains("en");const k=isE?"e":"z";card.querySelectorAll(".sl-mt-b."+(isE?"en":"zh")).forEach(x=>x.classList.remove("sel"));
  st.sel[k]=+(isE?b.dataset.e:b.dataset.z);b.classList.add("sel");if(isE&&hasA(P[st.sel.e].au))say(P[st.sel.e].au);
  if(st.sel.e==null||st.sel.z==null)return;const e=st.sel.e,z=st.sel.z;st.sel={e:null,z:null};const eb=card.querySelector(`[data-e="${e}"]`),zb=card.querySelector(`[data-z="${z}"]`);
  if(e===z){[eb,zb].forEach(x=>{x.classList.remove("sel","glow","pulse");x.classList.add("gone")});st.done.add(e);E.sfx("match");burst(zb,6);
   if(st.done.size===P.length){correct()}return}
  [eb,zb].forEach(x=>{x.classList.remove("sel");x.classList.add("shake");setTimeout(()=>x.classList.remove("shake"),450)});
  const m=st.miss[e]=(st.miss[e]||0)+1;QS.tries++;first(false);run.combo=0;run.wrongCount++;E.sfx("bad");ladyDo("angry",1000);
  const right=card.querySelector(`[data-z="${e}"]`);
  if(run.boss&&QS.tries===2){run.hearts=Math.max(0,run.hearts-1)}
  if(m===1){bubble("哼！「"+P[e].w+"」不是這個意思",true)}
  else if(m===2){bubble("看看發亮的那張",true);right.classList.remove("pulse");void right.offsetWidth;right.classList.add("pulse")}
  else{right.classList.add("glow");bubble("就是它！點一下",true);if(m===3){QS.revealed=true;E.wrongAdd(q,P[e].info);toast("「"+P[e].w+"」已加入錯題本")}}
  save();hud()}
 return r}

/* 字母重組（可退回） */
function tilesR(q){const A=q.ans.split("");const st={slot:A.map(()=>null),lock:A.map(()=>false)};let card;
 const r={html:`<div class="sl-pr">把字母排成正確的單字</div><div class="sl-word zh sm">${esc(q.prompt)}</div><div class="sl-meta">${q.ipa?`<span class="sl-ipa">${esc(ipaSm(q.ipa))}</span>`:""}</div>${audioBar(q.au)}
  <div class="sl-show" hidden></div><div class="sl-slots">${A.map((c,i)=>`<button type="button" class="sl-slot" data-s="${i}" aria-label="第 ${i+1} 格"></button>`).join("")}</div><div class="sl-tiles">${q.tiles.map((c,i)=>`<button type="button" class="sl-tile" data-t="${i}">${esc(c)}</button>`).join("")}</div>`,
 bind(c){card=c;c.querySelectorAll(".sl-tile").forEach(b=>b.onclick=()=>put(+b.dataset.t));c.querySelectorAll(".sl-slot").forEach(b=>b.onclick=()=>take(+b.dataset.s));
  bar(`<button type="button" class="sl-btn" id="slUndo">⌫ 退回</button><button type="button" class="sl-btn" id="slClr">清除</button>`);$("slUndo").onclick=undo;$("slClr").onclick=()=>{clear();draw()}},
 wrong(step){if(step===2){st.slot.forEach((t,i)=>{if(t!=null&&q.tiles[t]===A[i])st.lock[i]=true})}clear();draw();if(step===2)card.querySelectorAll(".sl-slot.lk").forEach(x=>x.classList.add("hit"))},
 reveal(){const s=card.querySelector(".sl-show");s.hidden=false;s.textContent=q.ans;st.lock=A.map(()=>false);clear();draw()},
 clue2(){return"綠色的字母位置已經對了，其他再排排看。"+esc(q.hint)},canStrong(){return st.lock.some(x=>!x)},
 strong(){clear();const p=st.lock.indexOf(false);if(p<0)return;const t=q.tiles.findIndex((c,i)=>c===A[p]&&st.slot.indexOf(i)<0);if(t<0)return;st.slot[p]=t;st.lock[p]=true;draw()},focus(){}};
 function used(i){return st.slot.indexOf(i)>=0}
 function put(t){if(QS.done||used(t))return;const p=st.slot.findIndex((s,i)=>s==null&&!st.lock[i]);if(p<0)return;st.slot[p]=t;draw();if(st.slot.every(s=>s!=null)){const w=st.slot.map(i=>q.tiles[i]).join("");if(E.check(q,w)){card.querySelectorAll(".sl-slot").forEach(x=>x.classList.add("ok"));correct()}else wrong(w)}}
 function take(i){if(QS.done||st.lock[i])return;st.slot[i]=null;draw()}
 function undo(){for(let i=st.slot.length-1;i>=0;i--)if(st.slot[i]!=null&&!st.lock[i]){st.slot[i]=null;break}draw()}
 function clear(){st.slot=st.slot.map((s,i)=>st.lock[i]?s:null)}
 function draw(){card.querySelectorAll(".sl-slot").forEach((b,i)=>{const t=st.slot[i];b.textContent=t==null?"":q.tiles[t];b.classList.toggle("lk",st.lock[i]);b.classList.toggle("f",t!=null)});card.querySelectorAll(".sl-tile").forEach(b=>{b.disabled=used(+b.dataset.t)})}
 return r}
function bar(h){const b=$("slBar");b.innerHTML=h;b.classList.add("on")}

/* 缺字母 */
function missR(q){const H=q.holes,W=q.word;const st={fill:H.map(()=>null),lock:H.map(()=>false)};let card;
 const r={html:`<div class="sl-pr">補上缺少的字母</div><div class="sl-word zh sm">${esc(q.prompt)}</div><div class="sl-meta">${q.ipa?`<span class="sl-ipa">${esc(ipaSm(q.ipa))}</span>`:""}</div>${audioBar(q.au)}
  <div class="sl-show" hidden></div><div class="sl-miss">${W.split("").map((c,i)=>{const h=H.indexOf(i);return h>=0?`<button type="button" class="sl-hole" data-h="${h}" aria-label="空格"></button>`:c===" "?'<span class="sp"></span>':`<span class="ch">${esc(c)}</span>`}).join("")}</div>
  <div class="sl-tiles">${q.bank.map((c,i)=>`<button type="button" class="sl-tile" data-t="${i}">${esc(c)}</button>`).join("")}</div>`,
 bind(c){card=c;c.querySelectorAll(".sl-tile").forEach(b=>b.onclick=()=>put(+b.dataset.t));c.querySelectorAll(".sl-hole").forEach(b=>b.onclick=()=>{const h=+b.dataset.h;if(QS.done||st.lock[h])return;st.fill[h]=null;draw()});
  bar(`<button type="button" class="sl-btn" id="slClr">清除</button>`);$("slClr").onclick=()=>{clear();draw()}},
 wrong(step){if(step===2)st.fill.forEach((t,h)=>{if(t!=null&&q.bank[t]===W[H[h]].toLowerCase())st.lock[h]=true});clear();draw()},
 reveal(){const s=card.querySelector(".sl-show");s.hidden=false;s.textContent=W;st.lock=H.map(()=>false);clear();draw()},
 clue2(){return"綠色的格子已經對了。"+esc(q.hint)},canStrong(){return st.lock.some(x=>!x)},
 strong(){clear();const h=st.lock.indexOf(false);if(h<0)return;const t=q.bank.findIndex((c,i)=>c===W[H[h]].toLowerCase()&&st.fill.indexOf(i)<0);if(t<0)return;st.fill[h]=t;st.lock[h]=true;draw()},focus(){}};
 function put(t){if(QS.done||st.fill.indexOf(t)>=0)return;const h=st.fill.findIndex((x,i)=>x==null&&!st.lock[i]);if(h<0)return;st.fill[h]=t;draw();
  if(st.fill.every(x=>x!=null)){const w=W.split("").map((c,i)=>{const h2=H.indexOf(i);return h2>=0?q.bank[st.fill[h2]]:c}).join("");if(E.check(q,w)){card.querySelectorAll(".sl-hole").forEach(x=>x.classList.add("ok"));correct()}else wrong(w)}}
 function clear(){st.fill=st.fill.map((x,i)=>st.lock[i]?x:null)}
 function draw(){card.querySelectorAll(".sl-hole").forEach(b=>{const h=+b.dataset.h,t=st.fill[h];b.textContent=t==null?"":q.bank[t];b.classList.toggle("lk",st.lock[h]);b.classList.toggle("f",t!=null)});card.querySelectorAll(".sl-tile").forEach(b=>b.disabled=st.fill.indexOf(+b.dataset.t)>=0)}
 return r}

/* 完整拼寫 */
function spellR(q){let card,inp,last="";
 const r={html:`<div class="sl-pr">聽音＋看中文，拼出完整單字</div><div class="sl-word zh sm">${esc(q.prompt)}</div><div class="sl-meta">${q.pos?`<span>${esc(String(q.pos).split(/[,（(\[]/)[0])}</span>`:""}${q.ipa?`<span class="sl-ipa">${esc(ipaSm(q.ipa))}</span>`:""}</div>${audioBar(q.au)}
  <div class="sl-show" hidden></div><div class="sl-diff" hidden></div><input class="sl-in" id="slIn" type="text" inputmode="latin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="在這裡輸入英文" aria-label="輸入單字">`,
 bind(c){card=c;inp=c.querySelector("#slIn");inp.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();sub()}});bar(`<button type="button" class="sl-btn go" id="slOk">確認 ✓</button>`);$("slOk").onclick=sub},
 wrong(step){if(step===2){const a=q.ans.toLowerCase(),v=last.toLowerCase();let i=0;while(i<a.length&&a[i]===v[i])i++;const d=card.querySelector(".sl-diff");d.hidden=false;
   d.innerHTML=`妳的拼法：${esc(v.slice(0,i))}<mark>${esc(v.slice(i,i+1)||"＿")}</mark>${esc(v.slice(i+1))}<br>提示：${esc(a.split("").map((c,k)=>k<=i||c===" "||c==="-"?c:"_").join(" "))}`}
  inp.select&&inp.select()},
 reveal(){const s=card.querySelector(".sl-show");s.hidden=false;s.textContent=q.ans;inp.value="";},
 clue2(){return"紅色標記的是第一個拼錯的位置。"},canStrong(){return true},
 strong(){const a=q.ans,v=inp.value;let i=0;while(i<a.length&&a[i].toLowerCase()===(v[i]||"").toLowerCase())i++;inp.value=a.slice(0,i+1);inp.focus()},
 focus(){try{inp.focus()}catch(e){}},again:"照著上面的答案打一次。"};
 function sub(){if(QS.done)return;const v=inp.value.trim();if(!v){inp.focus();return}last=v;if(E.check(q,v)){inp.classList.add("ok");inp.disabled=true;correct()}else{inp.classList.remove("shake");void inp.offsetWidth;inp.classList.add("shake");wrong(v)}}
 return r}

/* 單字重組句子 */
function orderR(q){const T=q.tokens,C=q.chips;const st={seq:[],lock:0};let card;
 const r={html:`<div class="sl-pr">依照中文，把單字排回課文原句</div><div class="sl-zhp">${esc(q.zhP||"")}</div>${audioBar(q.au)}<div class="sl-show" hidden></div><div class="sl-ans2" aria-label="妳排的句子"></div><div class="sl-chips2">${C.map((w,i)=>`<button type="button" class="sl-chip" data-c="${i}">${esc(w)}</button>`).join("")}</div>`,
 bind(c){card=c;c.querySelectorAll(".sl-chip").forEach(b=>b.onclick=()=>{if(QS.done||st.seq.indexOf(+b.dataset.c)>=0)return;st.seq.push(+b.dataset.c);draw();chk()});
  bar(`<button type="button" class="sl-btn" id="slUndo">⌫ 退回</button><button type="button" class="sl-btn" id="slClr">清除</button>`);$("slUndo").onclick=()=>{if(st.seq.length>st.lock){st.seq.pop();draw()}};$("slClr").onclick=()=>{st.seq=st.seq.slice(0,st.lock);draw()};draw()},
 wrong(step){if(step===2){let i=0;while(i<st.seq.length&&C[st.seq[i]]===T[i])i++;st.lock=i}st.seq=st.seq.slice(0,st.lock);draw()},
 reveal(){const s=card.querySelector(".sl-show");s.hidden=false;s.textContent=q.ans;st.lock=0;st.seq=[];draw()},
 clue2(){return"前面綠色的部分已經對了，從那裡接下去。"},canStrong(){return st.lock<T.length-1},
 strong(){st.seq=st.seq.slice(0,st.lock);const p=st.lock;const c=C.findIndex((w,i)=>w===T[p]&&st.seq.indexOf(i)<0);if(c<0)return;st.seq.push(c);st.lock=p+1;draw()},focus(){},again:"照著上面的句子再排一次。"};
 function chk(){if(st.seq.length<T.length)return;const v=st.seq.map(i=>C[i]).join(" ");if(E.check(q,v)){card.querySelector(".sl-ans2").classList.add("ok");correct()}else wrong(v)}
 function draw(){const a=card.querySelector(".sl-ans2");a.innerHTML=st.seq.map((c,k)=>`<button type="button" class="sl-chip in${k<st.lock?" lk":""}" data-k="${k}">${esc(C[c])}</button>`).join("")||'<span class="sl-ph">點下面的單字，依序組成句子</span>';
  a.querySelectorAll(".sl-chip").forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(QS.done||k<st.lock)return;st.seq.splice(k,1);draw()});
  card.querySelectorAll(".sl-chips2 .sl-chip").forEach(b=>b.disabled=st.seq.indexOf(+b.dataset.c)>=0)}
 return r}

/* 回音法跟讀（自評，不會被判錯） */
function echoR(q){let card,busy=false;
 const r={noHint:true,html:`<div class="sl-pr">回音法：先聽 → 心裡回音 1.5 秒 → 大聲說出來</div><div class="sl-sent quote">${esc(q.text)}</div><details class="sl-zhd"><summary>看中文</summary>${esc(q.zh||"")}</details>${audioBar(q.au)}
  <div class="sl-echo" id="slEcho"><button type="button" class="sl-btn go" id="slEchoGo">▶ 開始回音</button><button type="button" class="sl-btn" id="slEchoSlow">🐢 慢速回音</button></div>`,
 bind(c){card=c;c.querySelector("#slEchoGo").onclick=()=>goE(1);c.querySelector("#slEchoSlow").onclick=()=>goE(.75)},focus(){}};
 function goE(rate){if(busy||QS.done)return;busy=true;unlock();const box=card.querySelector("#slEcho");box.innerHTML='<div class="sl-ephase">🎧 仔細聽…</div>';
  say(q.au,rate).then(d=>{if(!card.isConnected)return;if(d==null&&!document.body.contains(card))return;box.innerHTML='<div class="sl-ephase echo"><span class="ring"></span>🤫 心裡回音…</div>';
   setTimeout(()=>{if(!card.isConnected)return;busy=false;box.innerHTML=`<div class="sl-ephase speak">🗣️ 現在大聲說出來！</div><div class="sl-rate"><button type="button" class="sl-btn go" id="slE1">✨ 流暢說出</button><button type="button" class="sl-btn" id="slE2">🌱 還需練習</button></div><button type="button" class="sl-link" id="slE3">🔁 再聽一次</button>`;
    box.querySelector("#slE1").onclick=()=>done(true);box.querySelector("#slE2").onclick=()=>done(false);box.querySelector("#slE3").onclick=()=>{box.innerHTML='<button type="button" class="sl-btn go" id="slEchoGo">▶ 開始回音</button><button type="button" class="sl-btn" id="slEchoSlow">🐢 慢速回音</button>';box.querySelector("#slEchoGo").onclick=()=>goE(1);box.querySelector("#slEchoSlow").onclick=()=>goE(.75)}},1500)})}
 function done(ok){if(QS.done)return;QS.done=true;first(true);run.answers[run.qIndex]={ok:true,self:ok?"good":"practice"};
  if(ok){run.combo++;run.maxCombo=Math.max(run.maxCombo,run.combo);E.sfx("ok");burst(card,12);ladyDo("dance",1400);bubble("好優雅的發音！")}else{ladyDo("cheer",900);bubble("多跟讀幾次就順了 🌱")}
  save();hud();const last=run.qIndex>=run.questions.length-1;
  const s=sheetShow("ok",`<div class="sl-sht">${ok?"🎙️ 說得真好！":"🌱 練習就是進步"}</div><div class="sl-shb"><div class="sl-en">${esc(q.en)}</div><div class="sl-zh">${esc(q.zh||"")}</div>${audioBar(q.au)}</div><button type="button" class="sl-btn go sl-next" id="slNext">${last?"看成績 →":"下一題 →"}</button>`);bindSheet(s);$("slNext").onclick=next}
 return r}

/* ===== 啟動 ===== */
function init(){main=$("slMain");try{RPG.page()}catch(e){console.warn("[salon] RPG.page",e)}
 const mb=$("slMute");const upM=()=>{mb.textContent=E.muted()?"🔕":"🔔";mb.setAttribute("aria-label",E.muted()?"音效已關閉":"音效已開啟")};upM();mb.onclick=()=>{E.setMute(!E.muted());upM();if(!E.muted())E.sfx("match")};
 $("slRevH").onclick=()=>{if(view==="play")return;if(E.wrongList().length)startRevenge();else toast("目前沒有錯題，繼續保持！")};$("slAnaH").onclick=analytics;
 if(!E.LSOK())toast("⚠️ 這個瀏覽器無法儲存進度");
 window.addEventListener("hashchange",()=>{if(view==="play"&&run){save();run=null;setPlaying(false)}route()});
 route();
 G.loadAll(wk=>{wk.W.texts.forEach(t=>{const p=G.plan(wk.uid,t.id);if(p)E.noteTotal(p)});if(view==="hub"){const b=main.querySelector(`.sl-wk[data-u="${wk.uid}"]`);if(b){const p=weekPct(wk.uid);b.querySelector("small").textContent=(p==null?"…":p+"%")+(weekCrowns(wk.uid)?" 👑"+weekCrowns(wk.uid):"");b.querySelector("i").style.width=(p||0)+"%"}}})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.SalonUI={route,analytics,startRevenge,fx:{ladyHTML,ladyInit,ladyDo,burst,floatXP,toast,audioBar,modal}};
})();

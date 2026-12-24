/* 貴婦新聞沙龍・Phase 2 共用（salon-p2-common.js）
   沙龍遊樂場（5 款街機）＋貴婦專屬情境（4 款）的共用底座：分頁、週次篩選、素材池、出題、遊戲外殼、結算。
   存檔只寫進 ne_salon_v1 的新欄位 d.p2 = {best:{遊戲id:{…}}, prefs:{tab,week,memDiff}}（SalonEngine.ld() 會保留未知欄位）。
   XP 一律走 RPG.gain：每題 isNew 由 salon claimed 帳本「p2|日期|題目」決定；同一局同一題只算一次；
   結算小獎勵每局只發一次（記在記憶體裡的 session.settled），重新整理不會重發。
   錯題只寫進課文真的有的項目（v:/s:/g:/qa），錯題復仇可以原樣重出題。
   需先載入：salon-gen.js、salon-engine.js；SalonUI.fx（小人、特效）在執行時才取用。 */
(function(){
"use strict";
const E=window.SalonEngine,G=window.SalonGen;
const esc=s=>String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const shuf=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const nk=s=>String(s==null?"":s).toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim();
const hasA=k=>!!(k&&window.UNIT_C&&window.UNIT_C[k]);
const RM=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const FX=()=>(window.SalonUI&&SalonUI.fx)||{};
const words=s=>String(s||"").split(/\s+/).filter(Boolean);
function unlock(){try{window.TTS&&TTS.unlock()}catch(e){}}
function say(k,r){if(!hasA(k))return Promise.resolve(null);unlock();try{return TTS.play(k,r||1)}catch(e){return Promise.resolve(null)}}
function stopAudio(){try{window.TTS&&TTS.cancel()}catch(e){}}
/* v52 自動唸：夜間無聲時不播；先停前一段；Promise 失敗靜默。alive() 回傳 false 時（換題／離開）不播 */
const quietNow=()=>!!(window.SalonP3&&((SalonP3.quiet&&SalonP3.quiet())||(SalonP3.isQuiet&&SalonP3.isQuiet())));
function autoSay(k,alive,ms){if(!hasA(k))return;setTimeout(()=>{try{if(alive&&!alive())return;if(quietNow())return;stopAudio();const p=say(k);if(p&&p.catch)p.catch(()=>{})}catch(e){}},ms==null?120:ms)}
function toast(m){const f=FX();if(f.toast)f.toast(m)}
function sfx(k){try{E.sfx(k)}catch(e){}}

/* ===== 存檔（d.p2）===== */
function p2of(d){let p=d.p2;if(!p||typeof p!=="object"||Array.isArray(p))p=d.p2={};
 if(!p.best||typeof p.best!=="object"||Array.isArray(p.best))p.best={};if(!p.prefs||typeof p.prefs!=="object"||Array.isArray(p.prefs))p.prefs={};return p}
function upd(fn){const d=E.ld();const r=fn(p2of(d),d);E.sv(d);return r}
const getP2=()=>p2of(E.ld());
const TABS=["map","arcade","scenario"];
function prefs(){const p=getP2().prefs;const U=G.units();return{tab:TABS.indexOf(p.tab)>=0?p.tab:"map",week:(p.week==="all"||U.some(u=>u.id===p.week))?p.week:"all",memDiff:p.memDiff===8?8:6}}
function setPref(k,v){upd(p=>{p.prefs[k]=v})}
function best(id){const b=getP2().best[id];return b&&typeof b==="object"?b:null}
/* spec：{score:"max",moves:"min"}；第一個欄位是主要紀錄。sub＝子分類（例如翻牌難度）。回傳 {isBest,prev} */
function saveBest(id,o,spec,sub){let res={isBest:false,prev:null};upd(p=>{const B=p.best[id]&&typeof p.best[id]==="object"?p.best[id]:(p.best[id]={});
 B.plays=(B.plays||0)+1;B.last=Date.now();const T=sub?(B[sub]&&typeof B[sub]==="object"?B[sub]:(B[sub]={})):B;res.prev=Object.assign({},T);
 Object.keys(spec).forEach((k,i)=>{const v=o[k];if(typeof v!=="number"||!isFinite(v))return;const old=T[k];const better=typeof old!=="number"||(spec[k]==="min"?v<old:v>old);
  if(better){T[k]=v;if(i===0)res.isBest=true}});if(res.isBest)T.at=Date.now()});return res}
/* 只清掉「不是今天」的 p2 每日帳本，避免 claimed 無限長大；其他帳本一律不碰 */
function pruneClaims(){try{const d=E.ld(),t="p2|"+E.today()+"|",t2="p2end|"+E.today()+"|";let n=0;
 Object.keys(d.claimed).forEach(k=>{if((k.indexOf("p2|")===0&&k.indexOf(t)!==0)||(k.indexOf("p2end|")===0&&k.indexOf(t2)!==0)){delete d.claimed[k];n++}});if(n)E.sv(d)}catch(e){}}

/* ===== 素材池（依週次篩選；全部來自 WEEK 真實資料）===== */
const DC={};
function data(sel){if(DC[sel])return DC[sel];const U=G.units();const ids=sel==="all"?U.map(u=>u.id):[sel];
 const p=Promise.all(ids.map(id=>G.loadWeek(id).catch(e=>{console.warn("[salon-p2] 略過",id,e&&e.message);return null}))).then(w=>build(w.filter(Boolean)));
 p.catch(()=>{delete DC[sel]});return DC[sel]=p}
function build(wks){const V=[],S=[],GR=[],QA=[],T=[],seen=new Set();
 wks.forEach(wk=>{const CM={};wk.cards.forEach(c=>{CM[nk(c.w)]=CM[nk(c.w)]||c});
  wk.W.texts.forEach(t=>{const P=G.pool(wk,t.id);if(!P)return;const tx={uid:wk.uid,tid:t.id,title:t.title,theme:G.theme(t),S:[],V:[],QA:null};T.push(tx);
   P.V.forEach(v=>{const c=CM[nk(v.w)];const it=Object.assign({},v,{uid:wk.uid,tid:t.id,def:c&&c.def?String(c.def):""});tx.V.push(it);const key=nk(v.w);if(seen.has(key))return;seen.add(key);V.push(it)});
   P.S.forEach((s,i)=>{const it=Object.assign({},s,{uid:wk.uid,tid:t.id,i,tx});tx.S.push(it);S.push(it)});
   P.G.forEach(g=>GR.push(Object.assign({},g,{uid:wk.uid,tid:t.id})));
   if(P.QA){const q=Object.assign({},P.QA,{uid:wk.uid,tid:t.id,tx});tx.QA=q;QA.push(q)}})});
 return{V,S,G:GR,QA,T,wks:wks.map(w=>w.uid)}}
function vInfo(v){return{w:v.w,say:v.say,zh:v.zh,ipa:v.ipa,pos:v.pos,ex:v.ex,exzh:v.exzh}}
/* 挑 n 個不重複的干擾項；prefer＝同週優先；bad＝排除條件 */
function pick(list,ans,keyFn,n,prefer,bad){const out=[],seenK=new Set([nk(keyFn(ans))]);let L=shuf(list);if(prefer)L=L.map(x=>[x,prefer(x)?1:0]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 for(const x of L){if(x===ans)continue;const k=nk(keyFn(x));if(!k||seenK.has(k)||(bad&&bad(x)))continue;seenK.add(k);out.push(x);if(out.length>=n)break}return out}
const sameWk=a=>x=>x.uid===a.uid;
const spellable=w=>/^[a-z]{4,14}$/i.test(w);

/* ===== 出題（MCQ＋重組句子）。每題都帶回 Phase 1 相容的錯題形狀 ===== */
const MK={
 en2zh(D,v){const ds=pick(D.V,v,x=>x.zs,3,sameWk(v),x=>nk(x.w)===nk(v.w));if(ds.length<3)return null;return{kind:"en2zh",sk:"vocab",it:v,iv:1,wtype:"en_to_zh",ans:v.zs,opts:shuf([v].concat(ds)).map(x=>x.zs),en:v.w,zh:v.zh,au:v.au}},
 zh2en(D,v){const ds=pick(D.V,v,x=>x.w,3,sameWk(v),x=>x.zs===v.zs);if(ds.length<3)return null;return{kind:"zh2en",sk:"vocab",it:v,iv:1,wtype:"zh_to_en",ans:v.w,opts:shuf([v].concat(ds)).map(x=>x.w),en:v.w,zh:v.zh,au:v.au}},
 listen_word(D,v){if(!v.au)return null;const q=MK.zh2en(D,v);if(!q)return null;return Object.assign(q,{kind:"listen_word",sk:"listen",wtype:"listen_word"})},
 listen_zh(D,v){if(!v.au)return null;const q=MK.en2zh(D,v);if(!q)return null;return Object.assign(q,{kind:"listen_zh",sk:"listen",wtype:"listen_zh"})},
 missing(D,v){if(!spellable(v.w))return null;const w=v.w.toLowerCase();const idx=[];for(let i=1;i<w.length;i++)idx.push(i);const m=w.length<=6?2:3;const holes=shuf(idx).slice(0,m).sort((a,b)=>a-b);
  const ans=holes.map(i=>w[i]).join(" ");const AL="aeioulnrstmdcbpgh";const opts=new Set([ans]);let g=0;
  while(opts.size<4&&g++<60){const o=holes.map((i,j)=>Math.random()<.55||j===g%holes.length?AL[Math.floor(Math.random()*AL.length)]:w[i]).join(" ");if(o!==ans)opts.add(o)}if(opts.size<4)return null;
  const shown=w.split("").map((c,i)=>holes.indexOf(i)>=0?"_":c).join("");
  return{kind:"missing",sk:"spell",it:v,iv:1,wtype:"missing_letters",ans,opts:shuf([...opts]),shown,en:v.w,zh:v.zh,au:v.au}},
 cloze(D,s){if(!s.keys||!s.keys.length)return null;const k=shuf(s.keys)[0];const ctx=nk(s.en);
  const cands=D.S.filter(x=>x.uid===s.uid).flatMap(x=>x.keys||[]).concat(D.V.filter(x=>x.uid===s.uid).map(x=>x.w)).concat(D.S.flatMap(x=>x.keys||[]));
  const ds=[],seenK=new Set([nk(k)]);for(const c of shuf(cands).sort((a,b)=>Math.abs(words(a).length-words(k).length)-Math.abs(words(b).length-words(k).length))){const ck=nk(c);if(!ck||seenK.has(ck)||ctx.indexOf(ck)>=0||nk(k).indexOf(ck)>=0||ck.indexOf(nk(k))>=0)continue;seenK.add(ck);ds.push(c);if(ds.length>=3)break}
  if(ds.length<3)return null;return{kind:"cloze",sk:"reading",it:s,wtype:"text_cloze",ans:k,opts:shuf([k].concat(ds)),text:s.en.replace(k,"＿＿＿"),en:s.en,zh:s.zh,au:s.au}},
 grammar(D,g){const hl=(g.hl||[]).find(h=>words(h).length<=5);if(!hl)return null;const text=g.en.replace(hl,"＿＿＿");if(text===g.en)return null;
  const all=[...new Set(D.G.flatMap(x=>x.hl||[]).filter(h=>words(h).length<=5))];const ds=pick(all,hl,x=>x,3,null,x=>g.en.indexOf(x)>=0);if(ds.length<3)return null;
  return{kind:"grammar",sk:"grammar",it:g,wtype:"grammar_fill",ans:hl,opts:shuf([hl].concat(ds)),text,pat:g.p,en:g.en,zh:g.z,au:g.au}},
 trans(D,s){if(!s.zh||s.n<4)return null;const ds=pick(D.S.filter(x=>x.zh),s,x=>x.zh,3,x=>x.tid===s.tid);if(ds.length<3)return null;
  return{kind:"trans",sk:"sentence",it:s,wtype:"en_to_zh_sentence",ans:s.zh,opts:shuf([s].concat(ds)).map(x=>x.zh),text:s.en,en:s.en,zh:s.zh,au:s.au,long:1}},
 qa(D,q){const ds=pick(D.QA,q,x=>x.a,3);if(ds.length<2)return null;return{kind:"qa",sk:"reading",it:q,wtype:"reading_qa",ans:q.a,opts:shuf([q].concat(ds)).map(x=>x.a),text:q.q,en:q.a,zh:"",au:q.au,long:1}},
 order(D,s){if(s.n<4||s.n>11)return null;const t=words(s.en);let ch,g=0;do{ch=shuf(t.map((w,i)=>({w,i})))}while(ch.map(c=>c.i).join()===t.map((w,i)=>i).join()&&g++<10);
  return{kind:"order",sk:"sentence",it:s,wtype:"word_order",ans:s.en,tokens:t,chips:ch.map(c=>c.w),en:s.en,zh:s.zh,au:s.au}}};
const SRC={en2zh:"V",zh2en:"V",listen_word:"V",listen_zh:"V",missing:"V",cloze:"S",grammar:"G",trans:"S",qa:"QA",order:"S"};
/* 從 kinds 隨機出一題；recent＝避免最近出過的項目 */
function makeQ(D,kinds,recent){recent=recent||[];for(let g=0;g<24;g++){const kind=kinds[Math.floor(Math.random()*kinds.length)];const src=D[SRC[kind]];if(!src||!src.length)continue;
 let it=null;for(let h=0;h<8;h++){const x=src[Math.floor(Math.random()*src.length)];if(recent.indexOf(key(x))<0){it=x;break}}if(!it)it=src[Math.floor(Math.random()*src.length)];
 const q=MK[kind](D,it);if(q)return q}return null}
const key=it=>it.uid+":"+it.tid+"|"+(it.k||"");
const TYN={en2zh:"看英文選中文",zh2en:"看中文選英文",listen_word:"聽音選單字",listen_zh:"聽音選中文",missing:"補上缺少的字母",cloze:"課文關鍵字挖空",grammar:"文法填空",trans:"看英文選翻譯",qa:"課文細節問答",order:"打亂重組句子"};

/* 錯題本＋SRS：用 Phase 1 的 SalonEngine.wrongAdd，形狀與 Phase 1 相同 */
function wrongV(v,type){try{return E.wrongAdd({uid:v.uid,tid:v.tid,type:type||"en_to_zh",item:v.k,en:v.w,zh:v.zh},vInfo(v))}catch(e){console.warn("[salon-p2] wrongAdd",e)}}
function wrongQ(q){if(!q||!q.it)return;const it=q.it;if(q.iv)return wrongV(it,q.wtype);
 try{const base={uid:it.uid,tid:it.tid,type:q.wtype,item:it.k,en:q.en||"",zh:q.zh||""};if(q.kind==="grammar"){base.pat=it.p;base.ans=q.ans}return E.wrongAdd(base)}catch(e){console.warn("[salon-p2] wrongAdd",e)}}

/* ===== 遊戲 session：所有計時器／rAF／監聽都登記在這裡，離開時一次清乾淨 ===== */
let CUR=null,MAIN=null;const CAP=40;
function session(g){stop();const s={g,id:g.id,alive:true,T:new Set(),I:new Set(),R:0,L:[],ends:[],awarded:new Set(),okN:0,nGain:0,settled:false,finished:false,xp0:E.xpNow(),t0:Date.now()};
 s.after=(ms,fn)=>{const t=setTimeout(()=>{s.T.delete(t);if(s.alive)fn()},ms);s.T.add(t);return t};
 s.every=(ms,fn)=>{const t=setInterval(()=>{if(s.alive)fn()},ms);s.I.add(t);return t};
 s.clear=t=>{if(!t)return;clearTimeout(t);clearInterval(t);s.T.delete(t);s.I.delete(t)};
 s.raf=fn=>{if(s.R)cancelAnimationFrame(s.R);s.R=requestAnimationFrame(ts=>{s.R=0;if(s.alive)fn(ts)})};
 s.noraf=()=>{if(s.R)cancelAnimationFrame(s.R);s.R=0};
 s.on=(tg,ev,fn,o)=>{tg.addEventListener(ev,fn,o);s.L.push([tg,ev,fn,o])};
 s.onEnd=fn=>s.ends.push(fn);
 /* 每題 XP：同一局同一項目只算第一次；isNew＝今天第一次（salon 帳本） */
 s.award=(it,ok,sk,ms)=>{if(!s.alive||!it)return 0;const k=key(it);if(s.awarded.has(k))return 0;s.awarded.add(k);if(ok)s.okN++;
  const isNew=E.claim("p2|"+E.today()+"|"+k);try{E.record({sk:sk||"vocab"},ok,ms||0)}catch(e){}
  /* 防刷：今天答錯過的舊題再答錯不給 XP；每局最多 40 題給 XP */
  if((!ok&&!isNew)||s.nGain>=CAP)return 0;s.nGain++;const t=sk==="listen"?"story":"quiz";const o=!ok?{t:"quiz",ok:false,uid:it.uid,isNew}:t==="quiz"?{t:"quiz",ok:true,uid:it.uid,isNew}:{t:"story",uid:it.uid,isNew};
  return gain(o)};
 CUR=s;return s}
function gain(o){const x0=E.xpNow();try{window.RPG&&RPG.gain(o)}catch(e){console.warn("[salon-p2] RPG.gain",e)}return Math.max(0,E.xpNow()-x0)}
function stop(){const s=CUR;if(!s)return;CUR=null;s.alive=false;s.T.forEach(clearTimeout);s.I.forEach(clearInterval);if(s.R)cancelAnimationFrame(s.R);
 s.L.forEach(([t,e,f,o])=>{try{t.removeEventListener(e,f,o)}catch(x){}});s.ends.forEach(f=>{try{f()}catch(e){}});stopAudio();
 document.querySelectorAll(".p2-ghost").forEach(x=>x.remove());document.body.classList.remove("sl-playing","p2-on")}

/* ===== 遊戲註冊 ===== */
const GAMES={},ORDER={arcade:[],scenario:[]};
function reg(def){GAMES[def.id]=def;(ORDER[def.tab]||(ORDER[def.tab]=[])).push(def.id)}
const TABN={map:"🗺️ 闖關地圖",arcade:"🕹️ 沙龍遊樂場",scenario:"👜 貴婦專屬情境"};
const TABS2={arcade:"沙龍遊樂場",scenario:"貴婦專屬情境"};

/* ===== 分頁列（大廳三個頁籤）===== */
function tabsHTML(active){return`<nav class="p2-tabs" role="tablist" aria-label="沙龍分頁">${TABS.map(t=>`<button type="button" role="tab" class="p2-tab${t===active?" on":""}" data-tab="${t}" aria-selected="${t===active}">${TABN[t]}</button>`).join("")}</nav>`}
function bindTabs(root,curUid){root.querySelectorAll(".p2-tab").forEach(b=>b.onclick=()=>{const t=b.dataset.tab;setPref("tab",t);const h=t==="map"?(curUid||""):t;
 if(decodeURIComponent(location.hash.slice(1))===h){if(window.SalonUI)SalonUI.route()}else location.hash=h})}
function weekLabel(w){if(w==="all")return"全部週次";const u=G.units().find(x=>x.id===w);return u?u.name:w}

/* ===== 遊樂場／情境 分頁 ===== */
function drawTab(tab,curUid){stop();window.scrollTo(0,0);const pf=prefs();const U=G.units();const ids=ORDER[tab]||[];
 MAIN.innerHTML=tabsHTML(tab)+`<section class="p2-head"><div class="p2-hk">${tab==="arcade"?"✨ Salon Arcade":"✨ Lady's Scenarios"}</div><h2>${tab==="arcade"?"沙龍遊樂場":"貴婦專屬情境"}</h2>
  <p>${tab==="arcade"?"五款快節奏小遊戲，單字、聽力、句子全部來自課文。":"走進精品店、名媛派對、私人機場與拍賣會，用課文英文過關。"}</p></section>
  <div class="p2-wf" role="group" aria-label="週次篩選"><span class="p2-wfl">素材週次</span><div class="p2-wfs">${[{id:"all",name:"全部週次"}].concat(U).map(u=>`<button type="button" class="p2-wb${u.id===pf.week?" on":""}" data-w="${u.id}" aria-pressed="${u.id===pf.week}">${esc(u.name)}</button>`).join("")}</div></div>
  <div class="p2-cards">${ids.map(id=>{const g=GAMES[id];const b=best(id);const bt=g.bestText?g.bestText(b):"";return`<a class="p2-card ${g.cls||""}" href="#g/${id}"><span class="p2-ci" aria-hidden="true">${g.ico}</span><span class="p2-cx"><b>${esc(g.name)}</b><small>${esc(g.desc)}</small><span class="p2-cb">${bt?"🏆 "+esc(bt):"尚未挑戰"}</span></span><span class="sl-go">›</span></a>`}).join("")}</div>
  <p class="sl-foot">每一題都來自課文的真實單字、句子與音檔｜答錯的單字會進「⚔️ 錯題復仇」</p>`;
 bindTabs(MAIN,curUid);
 MAIN.querySelectorAll(".p2-wb").forEach(b=>b.onclick=()=>{setPref("week",b.dataset.w);drawTab(tab,curUid)});
 const on=MAIN.querySelector(".p2-wb.on");if(on&&on.scrollIntoView)try{on.scrollIntoView({block:"nearest",inline:"center"})}catch(e){}}

/* ===== 遊戲外殼：開場 → 遊戲 → 結算 ===== */
function ladyHTML(cls){const f=FX();return f.ladyHTML?f.ladyHTML(cls):""}
function shell(g,inner){document.body.classList.add("sl-playing","p2-on");window.scrollTo(0,0);
 MAIN.innerHTML=`<div class="sl-play p2-g p2-${g.id}"><div class="sl-top"><button type="button" class="sl-x p2-back" aria-label="回到${TABS2[g.tab]}">‹</button><div class="sl-tt"><small>${TABS2[g.tab]}</small><b>${g.ico} ${esc(g.name)}</b></div></div><div class="p2-body" id="p2Body">${inner}</div></div>`;
 MAIN.querySelector(".p2-back").onclick=()=>{location.hash=g.tab};const f=FX();if(f.ladyInit)f.ladyInit(MAIN);return MAIN.querySelector("#p2Body")}
function intro(g){const pf=prefs();const b=best(g.id);const bt=g.bestText?g.bestText(b):"";
 const el=shell(g,`<div class="p2-intro">${ladyHTML("p2i")}<div class="p2-ii" aria-hidden="true">${g.ico}</div><h2>${esc(g.name)}</h2><p class="p2-idesc">${esc(g.desc)}</p>
  <ul class="p2-rules">${(g.rules||[]).map(r=>`<li>${esc(r)}</li>`).join("")}</ul>${g.introOpts?g.introOpts(pf):""}
  <div class="p2-imeta"><span>📚 ${esc(weekLabel(pf.week))}</span><span>🏆 ${bt?esc(bt):"尚未挑戰"}</span></div>
  <button type="button" class="sl-btn go p2-start" id="p2Start">開始遊戲 ✨</button></div>`);
 if(g.bindIntro)g.bindIntro(el);
 el.querySelector("#p2Start").onclick=()=>{unlock();const btn=el.querySelector("#p2Start");btn.disabled=true;btn.textContent="✨ 沙龍佈置中…";
  data(prefs().week).then(D=>{if(!document.body.contains(btn))return;if(D.V.length<6){btn.disabled=false;btn.textContent="開始遊戲 ✨";toast("這個週次素材不足，換成「全部週次」試試");return}start(g,D)})
  .catch(e=>{btn.disabled=false;btn.textContent="開始遊戲 ✨";toast("資料載入失敗："+(e&&e.message||e))})}}
function start(g,D){const s=session(g);const el=shell(g,"");const c=ctx(s,g,D,el);try{g.start(c)}catch(e){console.error("[salon-p2]",g.id,e);el.innerHTML=`<div class="sl-load">遊戲載入失敗：${esc(e.message)}</div>`}}
function ctx(s,g,D,el){const f=FX();return{s,g,D,el,esc,shuf,nk,hasA,say,stopAudio,autoSay,quietNow,sfx,toast,RM,makeQ,MK,TYN,wrongV,wrongQ,vInfo,pick,key,words,prefs,setPref,
 lady(k,ms){const b=el.querySelector(".sl-lady .gm-bd");if(b&&f.ladyDo)f.ladyDo(k,ms,b)},
 bub(t,bad){const b=el.querySelector(".sl-lady .sl-bub");if(!b)return;b.textContent=t;b.classList.toggle("bad",!!bad);b.classList.add("on");clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove("on"),1600)},
 ladyHTML,burst(e,n,set){if(f.burst&&e)f.burst(e,n,set)},floatXP(e,t){if(f.floatXP&&e)f.floatXP(e,t)},
 audioBar(k,l){return f.audioBar?f.audioBar(k,l):""},initLady(){if(f.ladyInit)f.ladyInit(el)},
 finish(o){finish(s,g,D,o)}}}
/* 結算：主要紀錄存 best、每局只發一次小獎勵 */
function finish(s,g,D,o){if(!s.alive||s.finished)return;s.finished=true;s.noraf();s.T.forEach(clearTimeout);s.T.clear();s.I.forEach(clearInterval);s.I.clear();stopAudio();
 const r=saveBest(g.id,o.rec||{},o.spec||{score:"max"},o.bestSub);let bonus=0;
 if(!s.settled){s.settled=true;if(s.okN>=3){const isNew=E.claim("p2end|"+E.today()+"|"+g.id);bonus=gain({t:"cards",uid:(D.wks.length===1?D.wks[0]:G.units().slice(-1)[0].id),isNew})}}
 const xp=Math.max(0,E.xpNow()-s.xp0);const fail=!!o.fail;
 const el=shell(g,`<div class="sl-result p2-res${fail?" fail":""}">${ladyHTML("res")}<h2>${esc(o.title||"🎉 遊戲結束")}</h2><p class="sl-rsub">${esc(o.sub||"")}</p>
  ${o.stars?`<div class="sl-rstars">${[1,2,3].map(i=>`<span class="${i<=o.stars?"on":""}" style="animation-delay:${i*.18}s">★</span>`).join("")}</div>`:""}
  <div class="p2-score"><small>${esc(o.scoreLabel||"本局分數")}</small><b>${esc(o.scoreText!=null?o.scoreText:o.score)}</b>${r.isBest?'<span class="p2-nb">🏆 新紀錄！</span>':""}</div>
  <div class="sl-rkpi">${(o.kpi||[]).map(k=>`<div><b>${esc(k[1])}</b><small>${esc(k[0])}</small></div>`).join("")}<div><b>+${xp}</b><small>本局 XP${bonus?"（含結算 "+bonus+"）":""}</small></div></div>
  <p class="p2-bestl">🏆 個人最佳：${esc(g.bestText?g.bestText(best(g.id)):"—")}</p>
  ${o.extra||""}
  <div class="sl-rbt"><button type="button" class="sl-btn go" id="p2Again">再玩一次</button><button type="button" class="sl-btn" id="p2Back">回到${TABS2[g.tab]}</button></div></div>`);
 el.querySelector("#p2Again").onclick=()=>{unlock();start(g,D)};el.querySelector("#p2Back").onclick=()=>{location.hash=g.tab};
 el.querySelectorAll("[data-say]").forEach(b=>b.onclick=()=>say(b.dataset.say));
 const L=el.querySelector(".sl-lady .gm-bd"),f=FX();sfx(fail?"bad":"clear");
 if(!fail){setTimeout(()=>{f.ladyDo&&f.ladyDo(r.isBest?"big":"dance",1800,L)},300);setTimeout(()=>{f.burst&&f.burst(el.querySelector(".p2-score"),24,["💎","✨","⭐","👑","💖"])},250)}else setTimeout(()=>{f.ladyDo&&f.ladyDo("angry",1000,L)},300)}

/* ===== 共用：MCQ 題卡渲染（60 秒挑戰、無限生存用）===== */
function qHead(q){const au=q.au&&hasA(q.au);
 switch(q.kind){
  case"en2zh":return`<div class="p2-qt">${TYN[q.kind]}</div><div class="p2-qw">${esc(q.en)}${au?`<button type="button" class="p2-say" data-say="${esc(q.au)}" aria-label="播放發音">🔊</button>`:""}</div>`;
  case"zh2en":return`<div class="p2-qt">${TYN[q.kind]}</div><div class="p2-qw zh">${esc(q.it.zs)}</div>`;
  case"listen_word":case"listen_zh":return`<div class="p2-qt">${TYN[q.kind]}</div><div class="p2-qw"><button type="button" class="p2-bigsay" data-say="${esc(q.au)}" aria-label="再聽一次">🔊</button><button type="button" class="p2-slow" data-say="${esc(q.au)}" data-r="0.75" aria-label="慢速">🐢</button></div>`;
  case"missing":return`<div class="p2-qt">${TYN[q.kind]}・${esc(q.it.zs)}</div><div class="p2-qw mono">${esc(q.shown.split("").join(" "))}</div>`;
  case"cloze":return`<div class="p2-qt">${TYN[q.kind]}</div><div class="p2-qs">${esc(q.text).replace("＿＿＿",'<span class="sl-blank">＿＿＿</span>')}</div>`;
  case"grammar":return`<div class="p2-qt">${TYN[q.kind]}・${esc(q.pat)}</div><div class="p2-qs">${esc(q.text).replace("＿＿＿",'<span class="sl-blank">＿＿＿</span>')}</div>`;
  case"trans":return`<div class="p2-qt">${TYN[q.kind]}</div><div class="p2-qs">${esc(q.text)}${au?`<button type="button" class="p2-say" data-say="${esc(q.au)}" aria-label="播放">🔊</button>`:""}</div>`;
  case"qa":return`<div class="p2-qt">${TYN[q.kind]}</div><div class="p2-qs">${esc(q.text)}${au?`<button type="button" class="p2-say" data-say="${esc(q.au)}" aria-label="播放">🔊</button>`:""}</div>`;
  case"order":return`<div class="p2-qt">${TYN[q.kind]}${q.zh?"・"+esc(q.zh):""}</div>`}return""}
/* 出題即自動唸的題型（畫面顯示的英文＝題目，不是答案）；zh2en/cloze/grammar/missing/order 播了會洩漏答案 */
const AUTO_K=new Set(["en2zh","trans","qa","listen_word","listen_zh"]);
/* onAns(ok,val)；回傳 {reveal()} */
function renderQ(box,q,onAns){let done=false;
 if(q.kind==="order"){const seq=[];box.innerHTML=`<div class="p2-q">${qHead(q)}<div class="sl-ans2 p2-oa"></div><div class="p2-chips">${q.chips.map((c,i)=>`<button type="button" class="sl-chip" data-i="${i}">${esc(c)}</button>`).join("")}</div><div class="p2-orow"><button type="button" class="sl-btn" data-act="undo">↶ 退一個</button><button type="button" class="sl-btn go" data-act="ok" disabled>確認 ✓</button></div></div>`;
  const A=box.querySelector(".p2-oa"),okb=box.querySelector('[data-act="ok"]');
  const draw=()=>{A.innerHTML=seq.map((i,k)=>`<button type="button" class="sl-chip in" data-k="${k}">${esc(q.chips[i])}</button>`).join("")||'<span class="sl-ph">點下面的單字，依序組成句子</span>';
   box.querySelectorAll(".p2-chips .sl-chip").forEach(b=>b.disabled=seq.indexOf(+b.dataset.i)>=0);okb.disabled=seq.length<q.chips.length;
   A.querySelectorAll(".sl-chip").forEach(b=>b.onclick=()=>{if(done)return;seq.splice(+b.dataset.k,1);draw()})};
  box.querySelectorAll(".p2-chips .sl-chip").forEach(b=>b.onclick=()=>{if(done||seq.indexOf(+b.dataset.i)>=0)return;seq.push(+b.dataset.i);draw()});
  box.querySelector('[data-act="undo"]').onclick=()=>{if(done)return;seq.pop();draw()};
  okb.onclick=()=>{if(done)return;done=true;const v=seq.map(i=>q.chips[i]).join(" ");const ok=E.norm(v)===E.norm(q.ans);A.classList.add(ok?"ok":"bad");box.querySelectorAll("button").forEach(b=>b.disabled=true);onAns(ok,v)};draw();
  bindSay(box);return{reveal(){A.innerHTML=`<span class="p2-revans">${esc(q.ans)}</span>`}}}
 box.innerHTML=`<div class="p2-q">${qHead(q)}<div class="sl-opts p2-opts${q.long||q.opts.some(o=>String(o).length>16)?" long":""}">${q.opts.map((o,i)=>`<button type="button" class="sl-opt" data-i="${i}">${esc(o)}</button>`).join("")}</div></div>`;
 box.querySelectorAll(".sl-opt").forEach(b=>b.onclick=()=>{if(done)return;done=true;const v=q.opts[+b.dataset.i];const ok=v===q.ans;b.classList.add(ok?"right":"wrong");box.querySelectorAll(".sl-opt").forEach(x=>{if(x!==b)x.disabled=true});onAns(ok,v)});
 bindSay(box);if(AUTO_K.has(q.kind)&&q.au){const card=box.firstElementChild;autoSay(q.au,()=>!done&&document.body.contains(box)&&box.firstElementChild===card)}
 return{reveal(){box.querySelectorAll(".sl-opt").forEach(b=>{if(q.opts[+b.dataset.i]===q.ans){b.classList.add("right");b.disabled=false}})}}}
function bindSay(root){root.querySelectorAll("[data-say]").forEach(b=>b.addEventListener("click",e=>{e.stopPropagation();say(b.dataset.say,+(b.dataset.r||1));b.classList.remove("ping");void b.offsetWidth;b.classList.add("ping")}))}

/* ===== 路由 ===== */
function handles(h){return h==="arcade"||h==="scenario"||h.indexOf("g/")===0}
function route(h,main,curUid){MAIN=main;stop();
 if(h==="arcade"||h==="scenario"){setPref("tab",h);drawTab(h,curUid);return}
 const id=h.slice(2),g=GAMES[id];if(!g){drawTab("arcade",curUid);return}intro(g)}
function prefTab(){return prefs().tab}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&CUR&&CUR.onHide)try{CUR.onHide()}catch(e){}});
pruneClaims();

window.SalonP2={reg,route,handles,stop,tabsHTML,bindTabs,prefTab,prefs,setPref,best,saveBest,data,games:()=>GAMES,renderQ,bindSay,cur:()=>CUR,
 util:{esc,shuf,nk,hasA,say,stopAudio,autoSay,quietNow,sfx,toast,RM,makeQ,MK,TYN,wrongV,wrongQ,vInfo,pick,key,words}};
})();

/* 貴婦新聞沙龍・引擎（salon-engine.js）
   存檔只用 localStorage「ne_salon_v1」。XP 一律走 RPG.gain（等級、早午餐、珍珠、名媛社交、寶藏都由 rpg.js 處理）；
   SRS 只透過 SRS.add／SRS.forget／SRS.remember；管家提示只讀寫 enLadyRPG1 的 day.h（與 rpg.js 的 hintUI 相同做法）。
   claimed＝冪等獎勵帳本：關卡首通、寶箱、神秘珍寶、每題「新題 XP」都先查帳，重新整理或重玩不會重複領。 */
(function(){
"use strict";
const KEY="ne_salon_v1";let MEM=null;
const SKILLS={vocab:"詞彙",listen:"聽力",spell:"拼寫",grammar:"文法",sentence:"句子",reading:"閱讀",speak:"口說"};
function fresh(){return{v:1,progress:{},claimed:{},resume:null,wrongBook:{},stats:{totalAnswered:0,totalCorrect:0,hintUsed:0,avgMs:0,bySkill:{}},settings:{}}}
function ld(){let d=null;try{const r=localStorage.getItem(KEY);if(r)d=JSON.parse(r)}catch(e){}if(!d||typeof d!=="object")d=MEM||fresh();
 const f=fresh();Object.keys(f).forEach(k=>{if(d[k]==null||typeof d[k]!==typeof f[k])d[k]=f[k]});
 const s=d.stats;["totalAnswered","totalCorrect","hintUsed","avgMs"].forEach(k=>{if(typeof s[k]!=="number"||!isFinite(s[k]))s[k]=0});if(!s.bySkill||typeof s.bySkill!=="object")s.bySkill={};
 Object.keys(SKILLS).forEach(k=>{const b=s.bySkill[k];if(!b||typeof b!=="object")s.bySkill[k]={n:0,ok:0}});return d}
let LSOK=true;
function sv(d){MEM=d;try{localStorage.setItem(KEY,JSON.stringify(d));LSOK=true}catch(e){LSOK=false}}
function upd(fn){const d=ld();const r=fn(d);sv(d);return r}

/* ===== 帳本 ===== */
const claimed=id=>!!ld().claimed[id];
function claim(id){return upd(d=>{if(d.claimed[id])return false;d.claimed[id]=1;return true})}

/* ===== 進度 ===== */
function prog(ak,d){d=d||ld();const p=d.progress[ak];return p&&typeof p==="object"?{cleared:p.cleared||{},chests:p.chests||{},hidden:p.hidden||{},total:p.total||0}:{cleared:{},chests:{},hidden:{},total:0}}
function ensureP(d,ak){const p=d.progress[ak]=d.progress[ak]&&typeof d.progress[ak]==="object"?d.progress[ak]:{};p.cleared=p.cleared||{};p.chests=p.chests||{};p.hidden=p.hidden||{};return p}
function noteTotal(plan){const d=ld();const p=d.progress[plan.ak];if(p&&p.total===plan.stages)return;ensureP(d,plan.ak).total=plan.stages;sv(d)}
function clearStage(ak,sid,r){return upd(d=>{const p=ensureP(d,ak);const o=p.cleared[sid];const first=!o;
 p.cleared[sid]={stars:Math.max(r.stars,o?o.stars:0),perfect:!!(r.perfect||(o&&o.perfect)),bestAcc:Math.max(r.acc,o?o.bestAcc||0:0),clearedAt:o?o.clearedAt:Date.now()};return{first,prev:o||null}})}
function setChest(ak,id,kind){upd(d=>{const p=ensureP(d,ak);(kind==="hidden"?p.hidden:p.chests)[id]=true})}
/* 節點狀態：關卡依序解鎖；寶箱在前一關通過後可開；神秘珍寶在任一關全對或過半時出現 */
function states(plan,d){const p=prog(plan.ak,d);const st=[];let prevClear=true,firstOpen=null;const stageNodes=plan.nodes.filter(n=>n.type==="stage"||n.type==="boss");
 const clearedN=stageNodes.filter(n=>p.cleared[n.id]).length,anyPerfect=stageNodes.some(n=>p.cleared[n.id]&&p.cleared[n.id].perfect);
 plan.nodes.forEach(n=>{if(n.type==="chest"){st.push({n,s:p.chests[n.id]?"opened":prevClear?"ready":"locked"});return}
  if(n.type==="hidden"){const reg=stageNodes.filter(x=>x.type==="stage").length;st.push({n,s:p.hidden[n.id]?"opened":(anyPerfect||clearedN>=Math.ceil(reg/2))?"ready":"locked"});return}
  const c=p.cleared[n.id];let s;if(c)s="done";else if(prevClear){s=firstOpen?"open":"current";if(!firstOpen)firstOpen=n.id}else s="locked";
  st.push({n,s,c});prevClear=!!c});return st}
function pct(plan,d){const p=prog(plan.ak,d);const ns=plan.nodes.filter(n=>n.type==="stage"||n.type==="boss");if(!ns.length)return 0;return Math.round(ns.filter(n=>p.cleared[n.id]).length/ns.length*100)}
function crowned(plan,d){const p=prog(plan.ak,d);return plan.nodes.some(n=>n.type==="boss"&&p.cleared[n.id])}
/* 沒載入的週也能估：用存下來的 total */
function pctByAk(ak,d){d=d||ld();const p=d.progress[ak];if(!p||!p.total)return null;return Math.round(Object.keys(p.cleared||{}).length/p.total*100)}
function crownCount(d){d=d||ld();let n=0;Object.keys(d.progress).forEach(ak=>{const c=(d.progress[ak]||{}).cleared||{};if(c.boss||c.mboss)n++});return n}

/* ===== 續玩 ===== */
const getResume=()=>{const r=ld().resume;return r&&r.articleKey&&Array.isArray(r.questions)&&r.questions.length&&typeof r.qIndex==="number"?r:null};
function saveResume(r){upd(d=>{d.resume=r})}
function clearResume(){upd(d=>{d.resume=null})}

/* ===== 統計 ===== */
function record(q,ok,ms,graded){upd(d=>{const s=d.stats;const b=s.bySkill[q.sk]||(s.bySkill[q.sk]={n:0,ok:0});b.n++;if(ok)b.ok++;
 if(graded!==false){s.totalAnswered++;if(ok)s.totalCorrect++;const m=Math.max(300,Math.min(ms||0,60000));s.avgMs=Math.round(s.avgMs+(m-s.avgMs)/Math.min(s.totalAnswered,50))}})}
function hintUsedInc(){upd(d=>{d.stats.hintUsed++})}

/* ===== XP（只走 RPG.gain）===== */
const RPGT={vocab:"quiz",spell:"quiz",grammar:"quiz",sentence:"quiz",reading:"quiz",listen:"story",speak:"speak"};
function xpNow(){try{return window.RPG?RPG.st().xp:0}catch(e){return 0}}
function gain(o){const x0=xpNow();try{window.RPG&&RPG.gain(o)}catch(e){console.warn("[salon] RPG.gain",e)}return Math.max(0,xpNow()-x0)}
/* 每題第一次作答結果：ok 才給該技能 XP；錯給 quiz ok:false（rpg.js 會歸零名媛社交連擊）。isNew 由帳本決定。 */
function awardAnswer(q,ok){const ck="q|"+q.uid+":"+q.tid+"|"+q.type+"|"+q.item;const isNew=claim(ck);
 if(q.type==="echo_speak")return{xp:gain({t:"speak",uid:q.uid,isNew}),isNew};
 if(!ok)return{xp:gain({t:"quiz",ok:false,uid:q.uid,isNew}),isNew};
 const t=RPGT[q.sk]||"quiz";return{xp:gain(t==="quiz"?{t,ok:true,uid:q.uid,isNew}:{t,uid:q.uid,isNew}),isNew}}
/* 一次性獎勵（關卡首通／寶箱／珍寶）：帳本有就不給 */
function awardOnce(id,uid){if(!claim(id))return 0;return gain({t:"crown",ok:true,isNew:true,uid})}

/* ===== 錯題本＋SRS ===== */
const INTERVALS=()=>window.SRS&&SRS.INTERVALS||[1,3,7,14,21];
function today(){try{return window.SRS?SRS.todayStr():new Date().toISOString().slice(0,10)}catch(e){return new Date().toISOString().slice(0,10)}}
function addDays(n){try{if(window.SRS&&SRS.addDays)return SRS.addDays(today(),n)}catch(e){}const t=new Date(Date.now()+n*864e5);return t.toISOString().slice(0,10)}
const kindOf=q=>String(q.item||"").split(":")[0];
function wbKey(q,info){const kind=info?"v":kindOf(q);return q.uid+"|"+q.tid+"|"+kind+"|"+(info?info.w:q.item)}
function wrongAdd(q,info){const k=wbKey(q,info);const kind=info?"v":kindOf(q);const w=info||q.info||null;
 upd(d=>{const o=d.wrongBook[k]||{};o.key=k;o.uid=q.uid;o.textId=q.tid;o.kind=kind;o.ref=info?"v:"+info.w:q.item;o.type=q.type;
  o.word=w?w.w:(kind==="g"?(q.pat||q.ans):String(q.en||"").slice(0,80));o.zh=w?w.zh:(q.zh||"");o.en=q.en||(w&&w.w)||"";o.ex=w&&w.ex||"";o.say=w&&w.say||"";
  o.count=(o.count||0)+1;o.lastWrong=Date.now();o.nextReview=addDays(INTERVALS()[0]);d.wrongBook[k]=o});
 if(w&&w.w)srsForget(q.uid,w);return k}
function srsForget(uid,w){try{if(!window.SRS)return;const card={w:w.w,say:w.say||w.w,zh:w.zh||"",pos:w.pos||""};if(w.ex){card.ex=w.ex;card.exzh=w.exzh||""}
 const r=SRS.add(uid,[card]);if(r>=0)SRS.forget(uid+"|"+w.w)}catch(e){console.warn("[salon] SRS",e)}}
function srsRemember(uid,w){try{if(window.SRS&&w)SRS.remember(uid+"|"+w)}catch(e){}}
/* 錯題復仇：第一次就答對＝熟了，移出錯題本；再錯就重新排 1 天後 */
function wrongResolve(key,ok){let e=null;upd(d=>{e=d.wrongBook[key];if(!e)return;if(ok){delete d.wrongBook[key]}else{e.count=(e.count||0)+1;e.lastWrong=Date.now();e.nextReview=addDays(INTERVALS()[0])}});
 if(ok&&e&&e.kind==="v")srsRemember(e.uid,e.word);return e}
function wrongList(){const d=ld(),t=today();return Object.values(d.wrongBook).filter(e=>e&&e.uid&&e.textId).sort((a,b)=>((a.nextReview||"")<=t?0:1)-((b.nextReview||"")<=t?0:1)||(b.count||0)-(a.count||0)||(b.lastWrong||0)-(a.lastWrong||0))}

/* ===== 管家提示（RPG.hints）===== */
function hints(){try{return window.RPG?RPG.hints():[0,0]}catch(e){return[0,0]}}
function useButler(){const h=hints();if(!h[1])return false;try{const s=RPG.st();s.day=s.day||{};s.day.h=(s.day.h||0)+1;localStorage.setItem("enLadyRPG1",JSON.stringify(s));return true}catch(e){return false}}

/* ===== 判分 ===== */
const norm=s=>String(s==null?"":s).toLowerCase().replace(/[’‘`]/g,"'").replace(/[-‐–—]/g," ").replace(/[^a-z0-9' ]/g,"").replace(/\s+/g," ").trim();
function check(q,v){if(q.type==="word_order")return norm(v)===norm(q.ans);if(q.type==="spell_full"||q.type==="letter_scramble"||q.type==="missing_letters")return norm(v)===norm(q.ans)||norm(v).replace(/ /g,"")===norm(q.ans).replace(/ /g,"");return v===q.ans}

/* ===== 音效（Web Audio 合成；被擋就安靜）===== */
let AC=null;
function ac(){if(muted())return null;try{if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;AC=new A()}if(AC.state==="suspended")AC.resume();return AC}catch(e){return null}}
const SFX={ok:[[1047,0],[1319,.08],[1568,.16]],bad:[[330,0],[262,.12]],match:[[1319,0],[1760,.07]],clear:[[784,0],[988,.1],[1175,.2],[1568,.32],[2093,.46]],chest:[[1568,0],[2093,.09],[2637,.18],[2093,.3],[3136,.4]]};
function sfx(k){const c=ac();if(!c)return;const seq=SFX[k];if(!seq)return;const t0=c.currentTime+.01;seq.forEach(([f,t])=>{try{const o=c.createOscillator(),g=c.createGain();o.type=k==="bad"?"sine":"triangle";o.frequency.value=f;
 const v=k==="bad"?.09:.12;g.gain.setValueAtTime(.0001,t0+t);g.gain.exponentialRampToValueAtTime(v,t0+t+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+t+(k==="bad"?.32:.42));o.connect(g).connect(c.destination);o.start(t0+t);o.stop(t0+t+.45)}catch(e){}})}
const muted=()=>!!ld().settings.mute;
function setMute(m){upd(d=>{d.settings.mute=!!m})}

window.SalonEngine={KEY,SKILLS,ld,sv,claim,claimed,prog,noteTotal,clearStage,setChest,states,pct,crowned,pctByAk,crownCount,getResume,saveResume,clearResume,
 record,hintUsedInc,awardAnswer,awardOnce,xpNow,wrongAdd,wrongResolve,wrongList,hints,useButler,check,norm,sfx,muted,setMute,LSOK:()=>LSOK,today};
})();

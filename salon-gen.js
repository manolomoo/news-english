/* 貴婦新聞沙龍・出題器（salon-gen.js）
   依 RW.UNITS 動態載入 weekNN-data.js（window.WEEK）與 weekNN-audio.js（Object.assign(window.UNIT_C,…)），
   新增 w7 只要改 rw.js＋放 week07-data.js／week07-audio.js，這裡不用改。
   所有題目都只用該篇課文自己的單字／句子／文法／Q&A；干擾選項才會從同一週其他資料借。
   出題結果是純 JSON（存進 ne_salon_v1.resume，可續玩）。 */
(function(){
"use strict";
const ver=()=>window.PAGEVER?"?v="+window.PAGEVER:"";
const shuf=a=>{a=a.slice();for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
const plain=s=>String(s||"").replace(/\{\d*\|([^}]+)\}/g,"$1").replace(/\s*\[\[[^\]]*\]\]/g,"").replace(/\s+/g," ").trim();
const nk=s=>String(s==null?"":s).toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim();
const hasA=k=>!!(k&&window.UNIT_C&&window.UNIT_C[k]);
function zhShort(z){z=String(z||"").trim();let s=z.replace(/（[^）]*）/g,"").replace(/\([^)]*\)/g,"").trim();if(!s)s=z;const p=s.split(/[；;]/).map(x=>x.trim()).filter(Boolean);return(p.slice(0,2).join("；")||s).replace(/[、，,]\s*$/,"")}
const words=s=>s.split(/\s+/).filter(Boolean);

/* ===== 載入（序列化：每份 data 都寫同一個 window.WEEK）===== */
const WEEKS={};let chain=Promise.resolve();
function loadJS(src){return new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=()=>res();s.onerror=()=>rej(new Error("載入失敗 "+src));document.head.appendChild(s)})}
function units(){return(window.RW&&RW.UNITS||[]).slice().sort((a,b)=>a.n-b.n)}
function loadWeek(uid){
 if(WEEKS[uid])return Promise.resolve(WEEKS[uid]);
 const U=units().find(u=>u.id===uid);if(!U)return Promise.reject(new Error("沒有這一週 "+uid));
 const p=chain.then(async()=>{
  if(WEEKS[uid])return WEEKS[uid];
  const base=String(U.file||"").replace(/\.html.*$/,"");window.UNIT_C=window.UNIT_C||{};
  const prev=window.WEEK;window.WEEK=undefined;
  try{await loadJS(base+"-data.js"+ver());const W=window.WEEK;if(!W||!Array.isArray(W.texts))throw new Error(base+"-data.js 沒有 WEEK.texts");
   try{await loadJS(base+"-audio.js"+ver())}catch(e){console.warn("[salon] 缺音檔：",base)}
   const cards=(W.groups||[]).flatMap(g=>g.cards||[]);
   WEEKS[uid]={uid,U,W,cards,pools:{},plans:{}};return WEEKS[uid]}
  finally{window.WEEK=prev}});
 chain=p.catch(()=>{});return p}
function loadAll(onEach){let p=Promise.resolve();units().forEach(U=>{p=p.then(()=>loadWeek(U.id).then(w=>{onEach&&onEach(w)}).catch(e=>console.warn("[salon] 略過 "+U.id,e.message)))});return p}

/* ===== 主題分類（沙龍邀請函）===== */
const THEMES=[
 [/nvidia|輝達|黃仁勳|jensen|\bai\b|晶片/i,"💎","AI 財經圓桌","th-ai"],
 [/coffee|咖啡/i,"☕","精品下午茶沙龍","th-tea"],
 [/spacex|starship|rocket|space|太空|星艦|火箭|telescope|望遠鏡|roman/i,"🚀","太空科技酒會","th-space"],
 [/macy|parade|遊行|thanksgiving|感恩節|vatican|耶誕|christmas/i,"🎈","名人節慶派對","th-party"],
 [/chess|西洋棋/i,"♟️","私人俱樂部對弈","th-chess"],
 [/buffett|巴菲特|invest|投資|wisdom|gdp|tariff|關稅|shopping|購物|經濟/i,"🥂","貴婦投資午餐會","th-invest"],
 [/punch|monkey|猴|pigeon|鴿/i,"🐒","療癒故事沙龍","th-heal"],
 [/aiko|emperor|princess|皇|royal/i,"👑","皇家下午茶","th-royal"],
 [/g20|summit|會晤|選舉|election|spain|西班牙|taiwan|台灣/i,"🏛️","外交名流晚宴","th-gov"],
 [/climate|氣候|garbage|patch|垃圾|jacaranda|風鈴木|brunei|汶萊/i,"🌿","綠色永續花園會","th-green"],
 [/microsoft|微軟|cyber|changi|樟宜|資料外洩|social media|社群/i,"🔐","科技名流密談","th-tech"],
 [/cancer|癌|snack|零食|gym|健身|health/i,"🌸","養生美容沙龍","th-beauty"],
 [/marathon|馬拉松|walker|bushby|步行|hagia|索菲亞|mh370|馬航|students|留學/i,"✈️","環遊世界茶會","th-travel"],
 [/subway|地鐵|liang|korea|韓國|南韓|作弊|悼念/i,"🕯️","社會議題夜談","th-night"]];
function theme(t){const s=(t.id||"")+" "+(t.title||"");for(const r of THEMES)if(r[0].test(s))return{ico:r[1],name:r[2],cls:r[3]};return{ico:"📰",name:"貴婦新聞沙龍",cls:"th-news"}}

/* ===== 課文素材池 ===== */
function zhAt(t,pi,si,n){const z=t.zh;if(Array.isArray(z)){const r=z[pi];if(Array.isArray(r))return r[si]||"";if(typeof r==="string"&&n===1)return r;return""}if(typeof z==="string"&&si===0&&pi===0)return z;return""}
function pool(wk,tid){
 if(wk.pools[tid])return wk.pools[tid];
 const W=wk.W,t=W.texts.find(x=>x.id===tid);if(!t)return null;
 const CARD={},CL={};wk.cards.forEach(c=>{CARD[c.w]=c;CL[nk(c.w)]=CL[nk(c.w)]||c;if(c.say)CL[nk(c.say)]=CL[nk(c.say)]||c});
 const V=[],seen=new Set();
 const addV=(w,zh,c,aug)=>{const k=nk(c?c.w:w);if(!w||seen.has(k))return;const z=zh||(c&&(c.zq||c.zh))||"";if(!z)return;seen.add(k);
  const say=c?(c.say||c.w):w;const word=c?c.w:w;
  V.push({k:"v:"+word,w:word,say,zh:z,zs:zhShort(z),ipa:c&&c.ipa||"",pos:c&&c.pos||"",ex:c&&c.ex||"",exzh:c&&c.exzh||"",card:!!c,aug:!!aug,
   au:hasA(say)?say:hasA(word)?word:null,exau:c&&hasA(c.ex)?c.ex:null})};
 (t.vocab||[]).forEach(v=>{if(!Array.isArray(v))v=[v];const c=CARD[v[0]]||CL[nk(v[0])];addV(v[0],v[1]?String(v[1]):"",c,false)});
 const S=[];const nS=t.paras.reduce((a,p)=>a+(Array.isArray(p)?p.length:1),0);
 t.paras.forEach((p,pi)=>{(Array.isArray(p)?p:[p]).forEach((raw,si)=>{const en=plain(raw);if(!en)return;const keys=[];raw.replace(/\{\d*\|([^}]+)\}/g,(m,k)=>{k=k.trim();if(k&&en.indexOf(k)>=0&&keys.indexOf(k)<0)keys.push(k);return m});
  S.push({k:"s:"+pi+"."+si,en,zh:String(zhAt(t,pi,si,nS)||""),keys,au:hasA(en)?en:null,n:words(en).length})})});
 /* 課文裡真的出現的本週單字卡也算本篇單字 */
 const full=" "+S.map(s=>s.en).join(" ").toLowerCase()+" ";
 wk.cards.forEach(c=>{const w=nk(c.w);if(w.length<4||seen.has(w))return;const re=new RegExp("(^|[^a-z])"+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"([^a-z]|$)");if(re.test(full))addV(c.w,"",c,true)});
 const G=[];(W.grammar||[]).filter(g=>g.t===tid).forEach(g=>(g.pts||[]).forEach(p=>{if(p&&p.en&&p.p)G.push({k:"g:"+G.length,p:p.p,z:p.z||"",en:plain(p.en),hl:(p.hl||[]).filter(h=>plain(p.en).indexOf(h)>=0),au:hasA(plain(p.en))?plain(p.en):null})}));
 const QA=t.q&&t.a?{k:"qa",q:t.q,a:t.a,au:hasA(t.q)?t.q:null,aau:hasA(t.a)?t.a:null}:null;
 const P={wk,t,uid:wk.uid,tid,V,S,G,QA,nS,paras:t.paras.length};wk.pools[tid]=P;return P}

/* 同週的干擾素材（真實資料） */
function weekZh(wk){return wk._zh||(wk._zh=wk.cards.filter(c=>c.zh).map(c=>({w:c.w,zs:zhShort(c.zq||c.zh)})))}
function weekSents(wk){if(wk._ss)return wk._ss;const a=[];wk.W.texts.forEach(t=>{const P=pool(wk,t.id);P.S.forEach(s=>a.push({tid:t.id,en:s.en,zh:s.zh,keys:s.keys}))});return wk._ss=a}
function weekHL(wk){if(wk._hl)return wk._hl;const a=[];(wk.W.grammar||[]).forEach(g=>(g.pts||[]).forEach(p=>(p.hl||[]).forEach(h=>a.push(h))));(wk.W.grammar||[]).forEach(g=>(g.pts||[]).forEach(p=>a.push("@"+p.p)));return wk._hl=a}
function pickD(ans,cands,n,sim){const out=[],seenS=new Set([nk(ans)]);const list=sim?cands.slice().sort((a,b)=>sim(a)-sim(b)):shuf(cands);for(const c of list){const k=nk(c);if(!c||seenS.has(k))continue;seenS.add(k);out.push(c);if(out.length>=n)break}return out}
function trimPhrase(h){const w=words(h);return w.length<=4?h:w.slice(0,3).join(" ")}

/* ===== 題型 ===== */
const TYPES={
 match_pairs:{n:"英中配對消除",sk:"vocab",ico:"💞"},en_to_zh:{n:"看英文選中文",sk:"vocab",ico:"🔤"},zh_to_en:{n:"看中文選英文",sk:"vocab",ico:"🀄"},
 letter_scramble:{n:"字母重新排列",sk:"spell",ico:"🔠"},missing_letters:{n:"缺少字母填空",sk:"spell",ico:"✏️"},spell_full:{n:"單字完整拼寫",sk:"spell",ico:"⌨️"},
 listen_word:{n:"聽音選單字",sk:"listen",ico:"🎧"},listen_zh:{n:"聽音選中文",sk:"listen",ico:"👂"},listen_blank:{n:"聽句子填空",sk:"listen",ico:"🎼"},
 grammar_fill:{n:"文法填空",sk:"grammar",ico:"⚗️"},word_order:{n:"打亂重組句子",sk:"sentence",ico:"🪡"},
 reading_tf:{n:"課文是非題",sk:"reading",ico:"⚖️"},reading_qa:{n:"課文細節問答",sk:"reading",ico:"❓"},text_cloze:{n:"課文關鍵字挖空",sk:"reading",ico:"🧩"},
 en_to_zh_sentence:{n:"看英文選翻譯",sk:"sentence",ico:"📜"},echo_speak:{n:"回音法跟讀",sk:"speak",ico:"🎙️"}};
const MCQ=new Set(["en_to_zh","zh_to_en","listen_word","listen_zh","listen_blank","grammar_fill","text_cloze","en_to_zh_sentence","reading_tf","reading_qa"]);
const isWord=w=>/^[a-z]+$/i.test(w);
const spellable=w=>/^[a-z][a-z' -]*[a-z]$/i.test(w)&&w.length<=22&&w.length>=3;

/* 每個題型：候選項目（決定性）＋出題 */
const CAND={
 match_pairs:P=>{const v=P.V.filter((x,i,a)=>a.findIndex(y=>y.zs===x.zs)===i);return v.length>=4?[{k:"pairs",group:v}]:[]},
 en_to_zh:P=>P.V,zh_to_en:P=>P.V,
 letter_scramble:P=>P.V.filter(v=>isWord(v.w)&&v.w.length>=4&&v.w.length<=12&&new Set(v.w.toLowerCase()).size>1),
 missing_letters:P=>P.V.filter(v=>spellable(v.w)&&v.w.replace(/[^a-z]/gi,"").length>=4),
 spell_full:P=>P.V.filter(v=>spellable(v.w)),
 listen_word:P=>P.V.filter(v=>v.au),listen_zh:P=>P.V.filter(v=>v.au),
 listen_blank:P=>P.S.filter(s=>s.au&&s.keys.length&&s.n<=40),
 grammar_fill:P=>P.G,
 word_order:P=>P.S.filter(s=>s.n>=4&&s.n<=14),
 reading_tf:P=>P.S.filter(s=>s.n>=4),
 reading_qa:P=>P.QA?[P.QA]:[],
 text_cloze:P=>P.S.filter(s=>s.keys.length),
 en_to_zh_sentence:P=>P.S.filter(s=>s.zh),
 echo_speak:P=>P.S.filter(s=>s.au&&s.n<=32)};

function base(P,type,it){return{type,sk:TYPES[type].sk,uid:P.uid,tid:P.tid,item:it.k}}
function vocD(P,v,field,n){const own=P.V.filter(x=>x!==v).map(x=>x[field]);const wk=weekZh(P.wk).filter(x=>nk(x.w)!==nk(v.w)).map(x=>field==="zs"?x.zs:x.w);
 let d=pickD(v[field],own,n);if(d.length<n)d=d.concat(pickD(v[field],wk.filter(x=>d.indexOf(x)<0),n-d.length).filter(x=>nk(x)!==nk(v[field])));return d.slice(0,n)}
function keyD(P,ans,n,ctx){ctx=nk(ctx||"");const ownK=P.S.flatMap(s=>s.keys),wkK=weekSents(P.wk).flatMap(s=>s.keys),vw=P.V.map(v=>v.w);const aw=words(ans).length;
 const sim=x=>Math.abs(words(x).length-aw)+Math.random()*0.9;const bad=x=>(ctx&&ctx.indexOf(nk(x))>=0)||nk(x)===nk(ans)||nk(ans).indexOf(nk(x))>=0||nk(x).indexOf(nk(ans))>=0;
 let d=pickD(ans,ownK.concat(vw).filter(x=>!bad(x)),n,sim);if(d.length<n)d=d.concat(pickD(ans,wkK.filter(x=>!bad(x)&&d.indexOf(x)<0),n-d.length,sim));return d.slice(0,n)}
function vInfo(v){return{w:v.w,say:v.say,zh:v.zh,ipa:v.ipa,pos:v.pos,ex:v.ex,exzh:v.exzh}}
const MK={
 match_pairs(P,it){const g=shuf(it.group).slice(0,it.group.length>=5?5:4);return Object.assign(base(P,"match_pairs",{k:"pairs:"+g.map(v=>v.w).sort().join("|")}),{
  pairs:g.map(v=>({w:v.w,zh:v.zs,au:v.au,info:vInfo(v)})),en:g.map(v=>v.w).join(" · "),zh:g.map(v=>v.zs).join("・")})},
 en_to_zh(P,v){const d=vocD(P,v,"zs",3);if(d.length<2)return null;return Object.assign(base(P,"en_to_zh",v),{prompt:v.w,sub:v.pos?v.pos.split(/[,（(\[]/)[0]:"",ipa:v.ipa,au:v.au,ans:v.zs,opts:shuf([v.zs].concat(d)),en:v.w,zh:v.zh,ex:v.ex,exzh:v.exzh,exau:v.exau,info:vInfo(v),hint:"想想課文中的用法："+(v.ex?v.ex.replace(new RegExp(v.w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"ig"),"____"):"本篇單字。")})},
 zh_to_en(P,v){const d=vocD(P,v,"w",3);if(d.length<2)return null;return Object.assign(base(P,"zh_to_en",v),{prompt:v.zs,au:null,ans:v.w,opts:shuf([v.w].concat(d)),en:v.w,zh:v.zh,ex:v.ex,exzh:v.exzh,exau:v.exau,ipa:v.ipa,fau:v.au,info:vInfo(v),hint:"開頭字母是「"+v.w[0]+"」，共 "+v.w.replace(/\s/g,"").length+" 個字母"})},
 letter_scramble(P,v){const w=v.w.toLowerCase();let tl;let g=0;do{tl=shuf(w.split(""))}while(tl.join("")===w&&g++<10);return Object.assign(base(P,"letter_scramble",v),{prompt:v.zs,ipa:v.ipa,au:v.au,ans:w,tiles:tl,en:v.w,zh:v.zh,ex:v.ex,exzh:v.exzh,info:vInfo(v),hint:"第一個字母是「"+w[0]+"」"})},
 missing_letters(P,v){const w=v.w,idx=[];for(let i=0;i<w.length;i++)if(/[a-z]/i.test(w[i])&&i>0)idx.push(i);const L=w.replace(/[^a-z]/gi,"").length;const m=L<=5?2:L<=8?3:4;
  const pick=shuf(idx).slice(0,Math.min(m,idx.length)).sort((a,b)=>a-b);if(pick.length<2)return null;const miss=pick.map(i=>w[i].toLowerCase());
  const al="abcdefghijklmnopqrstuvwxyz".split("").filter(c=>miss.indexOf(c)<0);const bank=shuf(miss.concat(shuf(al).slice(0,2)));
  return Object.assign(base(P,"missing_letters",v),{prompt:v.zs,ipa:v.ipa,au:v.au,word:w,holes:pick,bank,ans:w.toLowerCase(),en:v.w,zh:v.zh,ex:v.ex,exzh:v.exzh,info:vInfo(v),hint:"唸唸看："+(v.ipa||v.w[0]+"…")})},
 spell_full(P,v){return Object.assign(base(P,"spell_full",v),{prompt:v.zs,ipa:v.ipa,pos:v.pos,au:v.au,ans:v.w,en:v.w,zh:v.zh,ex:v.ex,exzh:v.exzh,exau:v.exau,info:vInfo(v),hint:"開頭是「"+v.w.slice(0,1)+"」，共 "+v.w.length+" 個字元"})},
 listen_word(P,v){const d=vocD(P,v,"w",3);if(d.length<2)return null;return Object.assign(base(P,"listen_word",v),{au:v.au,ans:v.w,opts:shuf([v.w].concat(d)),en:v.w,zh:v.zh,ipa:v.ipa,ex:v.ex,exzh:v.exzh,info:vInfo(v),hint:"中文意思是「"+v.zs+"」"})},
 listen_zh(P,v){const d=vocD(P,v,"zs",3);if(d.length<2)return null;return Object.assign(base(P,"listen_zh",v),{au:v.au,ans:v.zs,opts:shuf([v.zs].concat(d)),en:v.w,zh:v.zh,ipa:v.ipa,ex:v.ex,exzh:v.exzh,info:vInfo(v),hint:"開頭字母是「"+v.w[0]+"」，可以按 🐢 慢速再聽一次"})},
 listen_blank(P,s){const k=shuf(s.keys)[0];const d=keyD(P,k,3,s.en);if(d.length<2)return null;return Object.assign(base(P,"listen_blank",s),{au:s.au,text:s.en.replace(k,"＿＿＿"),ans:k,opts:shuf([k].concat(d)),en:s.en,zh:s.zh,hint:"中文：「"+(s.zh||"…")+"」"})},
 grammar_fill(P,g){const hl=g.hl.find(h=>words(h).length<=6)||g.hl[0];const all=weekHL(P.wk);
  if(hl&&Math.random()<0.7){const ans=trimPhrase(hl);const text=g.en.replace(ans,"＿＿＿");if(text!==g.en){const d=pickD(ans,all.filter(x=>x[0]!=="@").map(trimPhrase).filter(x=>nk(x)!==nk(ans)&&g.en.indexOf(x)<0),3,x=>Math.abs(words(x).length-words(ans).length)+Math.random());
   if(d.length>=2)return Object.assign(base(P,"grammar_fill",g),{mode:"fill",pat:g.p,text,ans,opts:shuf([ans].concat(d)),au:g.au,en:g.en,zh:g.z,expl:g.p+"：「"+g.z+"」",hint:"文法重點：「"+g.p+"」"})}}
  const d=pickD(g.p,all.filter(x=>x[0]==="@").map(x=>x.slice(1)).filter(x=>x!==g.p),3);if(d.length<2)return null;
  return Object.assign(base(P,"grammar_fill",g),{mode:"pick",text:g.en,hl:g.hl,ans:g.p,opts:shuf([g.p].concat(d)),au:g.au,en:g.en,zh:g.z,expl:g.z,hint:"注意畫線的部分："+(g.hl.join("／")||g.en)})},
 word_order(P,s){const t=words(s.en);let ch;let g=0;do{ch=shuf(t.map((w,i)=>({w,i})))}while(ch.map(c=>c.i).join()===t.map((w,i)=>i).join()&&g++<10);
  return Object.assign(base(P,"word_order",s),{zhP:s.zh,tokens:t,chips:ch.map(c=>c.w),ans:s.en,au:s.au,en:s.en,zh:s.zh,hint:"第一個字是「"+t[0]+"」"})},
 reading_tf(P,s){let truth=Math.random()<0.5,stmt=s.en,swap=null;
  if(!truth){const k=shuf(s.keys)[0];const d=k?keyD(P,k,1,s.en)[0]:null;if(k&&d){stmt=s.en.replace(k,d);swap=[k,d]}else truth=true}
  return Object.assign(base(P,"reading_tf",s),{stmt,ans:truth?"T":"F",opts:["T","F"],au:null,fau:s.au,en:s.en,zh:s.zh,expl:truth?"課文原句就是這樣寫的。":"課文原句是「"+swap[0]+"」，不是「"+swap[1]+"」。",hint:"回想課文："+(s.zh||"這一段在講什麼？")})},
 reading_qa(P,q){const others=P.wk.W.texts.filter(t=>t.a&&t.id!==P.tid).map(t=>t.a);const d=pickD(q.a,others,3);if(d.length<2)return null;
  return Object.assign(base(P,"reading_qa",q),{q:q.q,au:q.au,ans:q.a,opts:shuf([q.a].concat(d)),en:q.a,zh:"",fau:q.aau,hint:"答案要跟問題的關鍵字對得上：「"+q.q+"」"})},
 text_cloze(P,s){const k=shuf(s.keys)[0];const d=keyD(P,k,3,s.en);if(d.length<2)return null;return Object.assign(base(P,"text_cloze",s),{text:s.en.replace(k,"＿＿＿"),ans:k,opts:shuf([k].concat(d)),au:null,fau:s.au,en:s.en,zh:s.zh,hint:"中文：「"+(s.zh||"…")+"」"})},
 en_to_zh_sentence(P,s){const own=P.S.filter(x=>x!==s&&x.zh).map(x=>x.zh),wk=weekSents(P.wk).filter(x=>x.zh&&x.en!==s.en).map(x=>x.zh);let d=pickD(s.zh,own,3);if(d.length<3)d=d.concat(pickD(s.zh,wk.filter(x=>d.indexOf(x)<0),3-d.length));if(d.length<2)return null;
  return Object.assign(base(P,"en_to_zh_sentence",s),{text:s.en,au:s.au,ans:s.zh,opts:shuf([s.zh].concat(d)),en:s.en,zh:s.zh,hint:"抓關鍵字："+(s.keys.slice(0,2).join("、")||words(s.en).slice(0,3).join(" "))})},
 echo_speak(P,s){return Object.assign(base(P,"echo_speak",s),{au:s.au,text:s.en,en:s.en,zh:s.zh})}};

/* ===== 關卡設計 ===== */
const KINDS={
 warm:{t:"暖身詞彙",ico:"🌸",ty:["match_pairs","en_to_zh","zh_to_en","listen_zh","en_to_zh","zh_to_en"],n:6,vs:[0,.5]},
 warm2:{t:"詞彙進階",ico:"💐",ty:["zh_to_en","match_pairs","en_to_zh","listen_word","zh_to_en"],n:6,vs:[.5,1]},
 audio:{t:"聽力與拼寫",ico:"🎧",ty:["listen_word","letter_scramble","listen_zh","missing_letters","spell_full","listen_word"],n:6},
 context:{t:"語境克漏字",ico:"🧩",ty:["text_cloze","listen_blank","en_to_zh","text_cloze","missing_letters"],n:6},
 grammar:{t:"文法實驗室",ico:"⚗️",ty:["grammar_fill","text_cloze","grammar_fill","word_order"],n:5},
 lab:{t:"克漏字與文法",ico:"⚗️",ty:["text_cloze","grammar_fill","listen_blank","word_order","grammar_fill"],n:5},
 builder:{t:"句子建構",ico:"🪡",ty:["word_order","en_to_zh_sentence","listen_blank","text_cloze","word_order","reading_tf"],n:5,ss:[0,.5]},
 builder2:{t:"句子建構 II",ico:"🧵",ty:["en_to_zh_sentence","word_order","listen_blank","text_cloze"],n:5,ss:[.5,1]},
 reading:{t:"閱讀理解",ico:"📖",ty:["reading_tf","reading_qa","en_to_zh_sentence","reading_tf","text_cloze"],n:5},
 echo:{t:"回音跟讀",ico:"🎙️",ty:["echo_speak","listen_blank","echo_speak","word_order","echo_speak","en_to_zh_sentence","reading_tf"],n:5},
 deep:{t:"深度複習",ico:"💎",ty:["spell_full","zh_to_en","grammar_fill","listen_word","reading_tf","missing_letters","en_to_zh_sentence"],n:7},
 deep2:{t:"深度複習 II",ico:"💠",ty:["letter_scramble","text_cloze","listen_zh","word_order","spell_full","reading_tf"],n:6},
 f1:{t:"核心詞彙與聽力",ico:"🌸",ty:["en_to_zh","listen_word","match_pairs","zh_to_en","listen_zh","letter_scramble"],n:5},
 f2:{t:"標題句型與文法拆解",ico:"⚗️",ty:["grammar_fill","text_cloze","word_order","en_to_zh_sentence","listen_blank","spell_full"],n:5},
 boss:{t:"BOSS 終極晚宴",ico:"👑",boss:1,ty:["match_pairs","listen_word","grammar_fill","word_order","text_cloze","reading_tf","spell_full","en_to_zh_sentence","reading_qa","listen_zh","zh_to_en","listen_blank","letter_scramble"],n:8},
 mboss:{t:"Mini BOSS 綜合驗收",ico:"👑",boss:1,ty:["listen_word","grammar_fill","zh_to_en","word_order","text_cloze","spell_full","reading_tf","listen_zh","letter_scramble","en_to_zh_sentence","missing_letters"],n:6}};
function slice(a,r){if(!r)return a;const n=a.length;if(n<8)return a;const s=Math.floor(n*r[0]),e=Math.ceil(n*r[1]);return a.slice(s,e)}
function candsFor(P,kind){const K=KINDS[kind],o={};K.ty.forEach(ty=>{if(o[ty])return;let c=CAND[ty](P);
 if(K.vs&&["en_to_zh","zh_to_en","listen_word","listen_zh","letter_scramble","missing_letters","spell_full"].indexOf(ty)>=0)c=slice(c,K.vs);
 if(K.vs&&ty==="match_pairs"&&c.length){const g=slice(c[0].group,K.vs);c=g.length>=4?[{k:"pairs",group:g}]:[]}
 if(K.ss&&["word_order","en_to_zh_sentence","listen_blank","text_cloze"].indexOf(ty)>=0)c=slice(c,K.ss);
 if(c.length)o[ty]=c});return o}
function viable(P,kind){const c=candsFor(P,kind),tys=Object.keys(c);const pairs=tys.reduce((a,t)=>a+c[t].length,0);
 if(kind==="echo")return(c.echo_speak||[]).length>=2&&pairs>=3;return tys.length>=2&&pairs>=3}
function plan(uid,tid){const wk=WEEKS[uid];if(!wk)return null;if(wk.plans[tid])return wk.plans[tid];const P=pool(wk,tid);if(!P)return null;
 const size=P.nS<=2?"flash":(P.nS>=9||P.paras>=5)?"long":"medium";let seq;
 const sA=P.S.filter(s=>s.au).length;
 if(size==="flash")seq=["f1","f2","#chest","mboss"];
 else if(size==="long"){seq=["warm"];if(P.V.length>=14)seq.push("warm2");seq.push("audio","context");if(P.G.length)seq.push("grammar");seq.push("#chest","builder");if(P.S.length>=15)seq.push("builder2");seq.push("reading","#gem");if(sA>=3)seq.push("echo");seq.push("deep","boss")}
 else{seq=["warm"];if(P.V.length>=3)seq.push("audio");seq.push("lab","#chest","builder","reading");if(sA>=4)seq.push("echo");seq.push("boss")}
 seq=seq.filter(k=>k[0]==="#"||viable(P,k));
 const reg=()=>seq.filter(k=>k[0]!=="#"&&!KINDS[k].boss).length;
 const extra=["deep","deep2","context","builder"].filter(k=>seq.indexOf(k)<0&&viable(P,k));
 const minR=size==="long"?7:size==="medium"?4:2;
 while(reg()<minR&&extra.length){const k=extra.shift();const bi=seq.findIndex(x=>KINDS[x]&&KINDS[x].boss);seq.splice(bi<0?seq.length:bi,0,k)}
 if(!seq.some(k=>KINDS[k]&&KINDS[k].boss)){seq.push(size==="flash"?"mboss":"boss")}
 /* 寶箱前面一定要有一關 */
 while(seq[0]&&seq[0][0]==="#")seq.shift();
 let sn=0;const nodes=seq.map(k=>{if(k==="#chest")return{id:"chest1",type:"chest",title:"貴婦寶箱"};if(k==="#gem")return{id:"gem1",type:"hidden",title:"神秘珍寶"};
  const K=KINDS[k];if(!K.boss)sn++;return{id:k,type:K.boss?"boss":"stage",kind:k,title:K.boss?K.t:"第 "+sn+" 關・"+K.t,ico:K.ico,n:K.boss?(size==="long"?8:size==="medium"?7:6):Math.min(8,Math.max(3,K.n))}});
 const pl={ak:uid+":"+tid,uid,tid,size,theme:theme(P.t),title:P.t.title,tag:P.t.tag,nodes,stages:nodes.filter(n=>n.type==="stage"||n.type==="boss").length,counts:{v:P.V.length,s:P.S.length,g:P.G.length,qa:!!P.QA}};
 wk.plans[tid]=pl;return pl}

/* 交錯：同題型不連續；做不到時至少不三連 */
function interleave(a){a=a.slice();for(let i=1;i<a.length;i++){if(a[i].type===a[i-1].type){let j=i+1;while(j<a.length&&a[j].type===a[i-1].type)j++;if(j<a.length){const x=a.splice(j,1)[0];a.splice(i,0,x)}}}
 for(let i=2;i<a.length;i++)if(a[i].type===a[i-1].type&&a[i].type===a[i-2].type){for(let j=0;j<a.length;j++){if(a[j].type!==a[i].type&&(j===0||a[j-1].type!==a[i].type)&&(j+1>=a.length||a[j+1].type!==a[i].type)&&Math.abs(j-i)>1){const x=a[i];a[i]=a[j];a[j]=x;break}}}return a}
function genFrom(P,kind,n){const c=candsFor(P,kind),K=KINDS[kind];const order=K.boss?shuf(K.ty):K.ty.slice();const bag={};Object.keys(c).forEach(t=>bag[t]=shuf(c[t]));
 const out=[],usedPair=new Set(),usedItem={};let guard=0,i=0;
 while(out.length<n&&guard++<160){const ty=order[i++%order.length];if(!bag[ty])continue;const L1=out.length&&out[out.length-1].type,L2=out.length>1&&out[out.length-2].type;
  const others=Object.keys(bag).filter(t=>t!==L1);
  if(L1===ty&&others.length)continue;
  if(L1===ty&&L2===ty){if(out.length>=3)break;continue}
  const list=bag[ty].slice().sort((a,b)=>(usedItem[a.k]||0)-(usedItem[b.k]||0));let made=null;
  for(const it of list){const pk=ty+"|"+it.k;if(usedPair.has(pk))continue;const q=MK[ty](P,it);if(q){made=q;usedPair.add(pk);usedItem[it.k]=(usedItem[it.k]||0)+1;break}else usedPair.add(pk)}
  if(made)out.push(made);else delete bag[ty];if(!Object.keys(bag).length)break}
 return out}
function genStage(uid,tid,sid){const wk=WEEKS[uid];const pl=plan(uid,tid);const node=pl&&pl.nodes.find(x=>x.id===sid);if(!node||!node.kind)return[];const P=pool(wk,tid);
 let qs=genFrom(P,node.kind,node.n);if(qs.length<3){const more=genFrom(P,"deep",8).filter(q=>!qs.some(x=>x.type===q.type&&x.item===q.item));qs=qs.concat(more).slice(0,Math.max(3,node.n))}
 qs=interleave(qs).slice(0,8);qs.forEach((q,i)=>q.id=sid+"-"+i);return qs}

/* 錯題復仇：用原本那一篇的素材，換一種題型再考 */
const REV={v:["zh_to_en","spell_full","listen_word","en_to_zh","missing_letters","letter_scramble"],s:["word_order","text_cloze","en_to_zh_sentence","listen_blank","reading_tf"],g:["grammar_fill"],qa:["reading_qa"]};
function genRevenge(items){const out=[];items.forEach(e=>{const wk=WEEKS[e.uid];if(!wk)return;const P=pool(wk,e.textId);if(!P)return;
 let kind=e.kind,it=null;
 if(kind==="v")it=P.V.find(v=>v.k===e.ref||nk(v.w)===nk(e.word));else if(kind==="s")it=P.S.find(s=>s.k===e.ref);else if(kind==="g")it=P.G.find(g=>g.k===e.ref);else if(kind==="qa")it=P.QA;
 if(!it)return;const tys=shuf(REV[kind]||[]).sort((a,b)=>(a===e.type)-(b===e.type));
 for(const ty of tys){if(!CAND[ty](P).some(x=>x===it))continue;const q=MK[ty](P,it);if(q){q.wb=e.key;q.id="rv-"+out.length;out.push(q);break}}});
 return interleave(out)}

window.SalonGen={units,loadWeek,loadAll,weeks:()=>WEEKS,theme,pool,plan,genStage,genRevenge,TYPES,KINDS,MCQ,plain,zhShort,hasA};
})();

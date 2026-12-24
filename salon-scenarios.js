/* 貴婦新聞沙龍・貴婦專屬情境（salon-scenarios.js）
   四款情境：貴婦購物挑戰、名媛派對、行李箱整理、精品拍賣會。
   所有英文線索都來自 WEEK 真實資料（單字卡 def／ex、課文句子、t.q／t.a、文法），Andrew 音檔只用 UNIT_C 有的 key。 */
(function(){
"use strict";
const P2=window.SalonP2;if(!P2)return;
const U=P2.util;
const blankW=(text,w)=>{let t=String(text||"");const forms=[w].concat(w.split(/\s*\/\s*/));forms.forEach(f=>{f=f.trim();if(f.length<2)return;t=t.replace(new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(s|es|ed|d|ing)?","ig"),"____")});return t};
const shortDef=v=>v.def&&v.def.length<=130?blankW(v.def,v.w):"";
const meter=(v,max)=>`<span class="p2-meter"><i style="width:${Math.round(v/max*100)}%"></i></span>`;

/* ============ 6. 貴婦購物挑戰 ============ */
const ITEMS=[{e:"👜",en:"handbag",pl:"handbags",zh:"手提包",mw:"個"},{e:"🧣",en:"scarf",pl:"scarves",zh:"絲巾",mw:"條"},{e:"🧴",en:"perfume bottle",pl:"perfume bottles",zh:"香水瓶",mw:"瓶"},
 {e:"👒",en:"hat",pl:"hats",zh:"帽子",mw:"頂"},{e:"☕",en:"teacup",pl:"teacups",zh:"茶杯",mw:"個"},{e:"☂️",en:"umbrella",pl:"umbrellas",zh:"雨傘",mw:"把"},
 {e:"👛",en:"wallet",pl:"wallets",zh:"錢包",mw:"個"},{e:"🎀",en:"ribbon",pl:"ribbons",zh:"緞帶",mw:"條"},{e:"💍",en:"ring",pl:"rings",zh:"戒指",mw:"枚"}];
const COLORS=[{en:"pink",zh:"粉紅色",c:"#f4a7bf"},{en:"gold",zh:"金色",c:"#d9b25a"},{en:"white",zh:"白色",c:"#fbf8f2"},{en:"black",zh:"黑色",c:"#2b2326"},{en:"blue",zh:"藍色",c:"#7aa6d8"},{en:"red",zh:"紅色",c:"#d8435d"}];
const SIZES=[{en:"small",zh:"小號"},{en:"medium",zh:"中號"},{en:"large",zh:"大號"}];
const QW=["","one","two","three","four"],QZ=["","一","兩","三","四"];
P2.reg({id:"shop",tab:"scenario",ico:"🛍️",cls:"c-shop",name:"貴婦購物挑戰",desc:"聽懂客人的英文訂單：品項、顏色、尺寸、數量，還要印上課文單字",
 rules:["讀英文訂單、聽 Andrew 念出要印的課文單字","選品項、顏色、尺寸、數量和印字，放進購物袋後結帳","共 5 位客人；第一次就全對分數最高"],
 bestText:b=>b&&b.score!=null?b.score+" 分・全對 "+(b.perfect||0)+" 單":"",
 start(c){const{s,D,el,esc,shuf}=c;const R=5;let round=0,score=0,perfect=0;const words=shuf(D.V.filter(v=>v.w.length<=28));let wi=0;
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip" id="sR"></span><span class="p2-chip gold" id="sS">0</span>${c.ladyHTML("p2")}</div><div id="sB"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  function roundGo(){const it=ITEMS[Math.floor(Math.random()*ITEMS.length)],col=COLORS[Math.floor(Math.random()*COLORS.length)],sz=SIZES[Math.floor(Math.random()*3)],qty=1+Math.floor(Math.random()*4);
   const v=words[wi++%words.length];const audio=v.au&&c.hasA(v.au);
   const wordOpts=shuf([v].concat(c.pick(D.V,v,x=>x.w,3,x=>x.uid===v.uid,x=>x.zs===v.zs))).slice(0,4);
   const itemOpts=shuf([it].concat(shuf(ITEMS.filter(x=>x!==it)).slice(0,3)));
   const noun=qty>1?it.pl:it.en;const en=`Please bring me ${QW[qty]} ${sz.en} ${col.en} ${noun}, printed with the word "${v.w}".`;
   const zh=`請拿${QZ[qty]}${it.mw}${sz.zh}${col.zh}的${it.zh}給我，上面要印「${v.w}」（${v.zs}）這個字。`;
   const shown=audio?`Please bring me <b>${QW[qty]}</b> <b>${sz.en}</b> <b>${col.en}</b> <b>${esc(noun)}</b>, printed with the word <span class="p2-hide">🔊 ？</span>.`
    :`Please bring me <b>${QW[qty]}</b> <b>${sz.en}</b> <b>${col.en}</b> <b>${esc(noun)}</b>, printed with the English word for <b>「${esc(v.zs)}」</b>.`;
   const st={item:null,col:null,sz:null,qty:1,word:null,bag:null,tries:0,done:false};
   $("sR").textContent="第 "+(round+1)+" / "+R+" 位客人";$("sS").textContent=score;
   $("sB").innerHTML=`<div class="p2-order"><div class="p2-ot">🛎️ 訂單 #${round+1}</div><p class="p2-oen">${shown}</p>${audio?c.audioBar(v.au,"聽聽要印的字"):""}</div>
    <div class="p2-sec"><div class="p2-sl">品項 Item</div><div class="p2-items">${itemOpts.map((x,i)=>`<button type="button" class="p2-item" data-i="${i}"><span class="e" aria-hidden="true">${x.e}</span><span>${esc(x.en)}</span></button>`).join("")}</div></div>
    <div class="p2-sec"><div class="p2-sl">顏色 Color</div><div class="p2-sw">${COLORS.map((x,i)=>`<button type="button" class="p2-swb" data-i="${i}" aria-label="${x.en}"><span style="background:${x.c}"></span><small>${x.en}</small></button>`).join("")}</div></div>
    <div class="p2-sec p2-row2"><div><div class="p2-sl">尺寸 Size</div><div class="p2-pills">${SIZES.map((x,i)=>`<button type="button" class="p2-pill" data-i="${i}">${x.en}</button>`).join("")}</div></div>
     <div><div class="p2-sl">數量 Quantity</div><div class="p2-qty"><button type="button" data-q="-1" aria-label="減少">−</button><b id="sQ">1</b><button type="button" data-q="1" aria-label="增加">＋</button></div></div></div>
    <div class="p2-sec"><div class="p2-sl">印字 Print</div><div class="p2-tags">${wordOpts.map((x,i)=>`<button type="button" class="p2-tag" data-i="${i}">${esc(x.w)}</button>`).join("")}</div></div>
    <div class="p2-bag" id="sBag">👜 購物袋是空的</div><div class="p2-fb" id="sF" aria-live="polite"></div>
    <div class="p2-act"><button type="button" class="sl-btn" id="sAdd">加入購物袋 👜</button><button type="button" class="sl-btn go" id="sPay" disabled>結帳確認 ✓</button></div>`;
   /* v52：有音檔的訂單（印字藏成 🔊 ？）＝聽力線索，客人出現就自動唸；沒音檔時播了會洩漏答案，不播 */
   if(audio){const B0=$("sB").firstElementChild;c.autoSay(v.au,()=>s.alive&&!st.done&&$("sB")&&$("sB").firstElementChild===B0,200)}
   const B=$("sB");const sel=(cls,i)=>B.querySelectorAll("."+cls).forEach((x,j)=>{x.classList.toggle("on",j===i);x.setAttribute("aria-pressed",j===i)});
   const clearMarks=()=>B.querySelectorAll(".bad").forEach(x=>x.classList.remove("bad"));
   B.querySelectorAll(".p2-item").forEach(b=>b.onclick=()=>{if(st.done)return;st.item=itemOpts[+b.dataset.i];sel("p2-item",+b.dataset.i);clearMarks()});
   B.querySelectorAll(".p2-swb").forEach(b=>b.onclick=()=>{if(st.done)return;st.col=COLORS[+b.dataset.i];sel("p2-swb",+b.dataset.i);clearMarks()});
   B.querySelectorAll(".p2-pill").forEach(b=>b.onclick=()=>{if(st.done)return;st.sz=SIZES[+b.dataset.i];sel("p2-pill",+b.dataset.i);clearMarks()});
   B.querySelectorAll(".p2-qty button").forEach(b=>b.onclick=()=>{if(st.done)return;st.qty=Math.max(1,Math.min(4,st.qty+ +b.dataset.q));$("sQ").textContent=st.qty;clearMarks()});
   B.querySelectorAll(".p2-tag").forEach(b=>b.onclick=()=>{if(st.done)return;st.word=wordOpts[+b.dataset.i];sel("p2-tag",+b.dataset.i);clearMarks();if(st.word.au)c.say(st.word.au)});
   $("sAdd").onclick=()=>{if(st.done)return;const miss=[!st.item&&"品項",!st.col&&"顏色",!st.sz&&"尺寸",!st.word&&"印字"].filter(Boolean);if(miss.length){c.toast("還沒選："+miss.join("、"));return}
    st.bag={item:st.item,col:st.col,sz:st.sz,qty:st.qty,word:st.word};$("sBag").innerHTML=`👜 <b>${st.qty} × ${esc(st.sz.en)} ${esc(st.col.en)} ${esc(st.qty>1?st.item.pl:st.item.en)}</b>・印「${esc(st.word.w)}」`;
    $("sBag").classList.remove("pop");void $("sBag").offsetWidth;$("sBag").classList.add("pop");$("sPay").disabled=false;c.sfx("match")};
   $("sPay").onclick=()=>{if(st.done||!st.bag)return;const b=st.bag;const wrong=[];
    if(b.item!==it)wrong.push(["p2-items","品項：再讀一次訂單裡的名詞（"+(qty>1?"複數 ":"")+noun+"）"]);if(b.col!==col)wrong.push(["p2-sw","顏色：訂單寫的是哪個顏色字？"]);if(b.sz!==sz)wrong.push(["p2-pills","尺寸：small／medium／large 哪一個？"]);
    if(b.qty!==qty)wrong.push(["p2-qty","數量：one＝1、two＝2、three＝3、four＝4"]);if(b.word!==v)wrong.push(["p2-tags",audio?"印字：按 🔊 再聽一次，或用 🐢 慢速":"印字：中文意思是「"+v.zs+"」"]);
    st.tries++;const F=$("sF");
    if(!wrong.length){st.done=true;const pts=st.tries===1?150:st.tries===2?80:40;score+=pts;if(st.tries===1)perfect++;$("sS").textContent=score;c.sfx("clear");c.lady(st.tries===1?"big":"dance",1400);c.bub("Perfect, darling!");
     c.burst($("sPay"),16,["👜","💎","✨","🎀"]);s.award(v,st.tries===1,"vocab");if(v.au)c.say(v.au);
     F.className="p2-fb ok on";F.innerHTML=`<b>✨ 完全正確！+${pts}</b><span class="p2-en">${esc(en)}</span><small>${esc(zh)}</small><button type="button" class="sl-btn go" id="sNx">${round+1>=R?"看結算 →":"下一位客人 →"}</button>`;
     B.querySelectorAll(".p2-act button").forEach(x=>x.disabled=true);$("sNx").onclick=()=>{round++;if(round>=R)end();else{roundGo();window.scrollTo(0,0)}};return}
    c.sfx("bad");c.lady("angry",900);wrong.forEach(w=>{const x=B.querySelector("."+w[0]);if(x){x.classList.remove("bad");void x.offsetWidth;x.classList.add("bad")}});
    if(b.word!==v&&st.tries===1){c.wrongV(v,"listen_word")}if(st.tries===1)s.award(v,b.word===v,"vocab");
    if(st.tries>=3){st.done=true;F.className="p2-fb bad on";F.innerHTML=`<b>正確訂單：</b><span class="p2-en">${esc(en)}</span><small>${esc(zh)}</small><button type="button" class="sl-btn go" id="sNx">${round+1>=R?"看結算 →":"下一位客人 →"}</button>`;
     B.querySelectorAll(".p2-act button").forEach(x=>x.disabled=true);$("sNx").onclick=()=>{round++;if(round>=R)end();else{roundGo();window.scrollTo(0,0)}};return}
    F.className="p2-fb bad on";F.innerHTML=`<b>還差一點（${wrong.length} 處）</b>${wrong.map(w=>`<small>・${esc(w[1])}</small>`).join("")}<small>改好後再按「加入購物袋」→「結帳確認」</small>`;st.bag=null;$("sPay").disabled=true;$("sBag").textContent="👜 購物袋是空的"}}
  function end(){c.finish({title:"🛍️ 今日營業結束！",sub:R+" 位客人・第一次就全對 "+perfect+" 單",score,rec:{score,perfect},spec:{score:"max",perfect:"max"},kpi:[["一次全對",perfect+" / "+R]]})}
  roundGo()}});

/* ============ 7. 名媛派對 ============ */
const NPCS={curator:{e:"🎨",n:"巴黎策展人 Camille",hi:"Bonjour, ma chérie! Have you read this story?"},analyst:{e:"📈",n:"華爾街分析師 James",hi:"Good evening! I was just reading this news."},
 architect:{e:"📐",n:"東京建築師 Kenji",hi:"Konbanwa! This story caught my eye."},royal:{e:"👑",n:"皇室禮儀顧問 Lady Margaret",hi:"Good evening, my dear. Shall we discuss this story?"}};
const NPCT={"th-invest":"analyst","th-ai":"analyst","th-tech":"analyst","th-royal":"royal","th-gov":"royal","th-space":"architect","th-chess":"architect","th-night":"architect","th-travel":"architect"};
P2.reg({id:"party",tab:"scenario",ico:"🥂",cls:"c-party",name:"名媛派對",desc:"和策展人、分析師、建築師、禮儀顧問聊課文新聞，提升名媛魅力值",
 rules:["賓客會說出課文裡的真實句子、問題或單字","選出最得體的英文回應（接下一句、回答問題、說出定義或翻譯）","答對提升「名媛魅力值」，6 回合內完成社交任務"],
 bestText:b=>b&&b.score!=null?"魅力值 "+b.score+"・答對 "+(b.ok||0)+" 回":"",
 start(c){const{s,D,el,esc,shuf}=c;const N=6;
  const txs=shuf(D.T.filter(t=>t.S.length>=3));const tx=txs.find(t=>t.QA)||txs[0]||D.T[0];
  const npc=NPCS[NPCT[tx.theme.cls]||"curator"];
  /* 對話回合（全部取自這篇課文；干擾選項取自其他課文） */
  const others=D.S.filter(x=>x.tid!==tx.tid||x.uid!==tx.uid);const defs=D.V.filter(v=>shortDef(v));
  function mkTurns(){const T=[],usedS=new Set();const S=tx.S;
   const tNext=()=>{const cand=shuf(S.slice(0,-1).filter(x=>x.n>=4&&!usedS.has(x.k)&&S[x.i+1]&&S[x.i+1].n>=4));const a=cand[0];if(!a)return null;const b=S[a.i+1];usedS.add(a.k);usedS.add(b.k);
    const ds=c.pick(others.concat(S.filter(x=>x!==b&&x!==a)),b,x=>x.en,3,x=>x.uid===b.uid&&Math.abs(x.n-b.n)<8);if(ds.length<2)return null;
    return{kind:"next",it:b,wtype:"text_cloze",npc:a.en,au:a.au,ask:"🗣️ 接話：課文的下一句是？",opts:shuf([b.en].concat(ds.map(x=>x.en))),ans:b.en,en:b.en,zh:b.zh,why:(a.zh?a.zh+" → ":"")+(b.zh||"")}};
   const tQA=()=>{if(!tx.QA)return null;const q=tx.QA;const ds=c.pick(D.QA,q,x=>x.a,3);if(ds.length<2)return null;
    return{kind:"qa",it:q,wtype:"reading_qa",npc:q.q,au:q.au,ask:"❓ 回答賓客的問題",opts:shuf([q.a].concat(ds.map(x=>x.a))),ans:q.a,en:q.a,zh:"",why:"課文問答的標準答案。",aau:q.aau}};
   const tDef=()=>{const vs=shuf(tx.V.filter(v=>shortDef(v)&&!usedS.has(v.k)));const v=vs[0];if(!v||defs.length<4)return null;usedS.add(v.k);const ds=c.pick(defs,v,x=>shortDef(x),3,x=>x.uid===v.uid,x=>x.zs===v.zs);if(ds.length<3)return null;
    const line=v.ex?`"${v.ex}" — darling, what does "${v.w}" mean here?`:`Darling, what does "${v.w}" mean?`;
    return{kind:"def",it:v,iv:1,wtype:"en_to_zh",npc:line,au:v.exau||v.au,ask:"📖 選出正確的英文解釋",opts:shuf([shortDef(v)].concat(ds.map(x=>shortDef(x)))),ans:shortDef(v),en:v.w,zh:v.zh,why:v.w+"＝"+v.zh}};
   const tMean=()=>{const vs=shuf(tx.V.filter(v=>!usedS.has(v.k)));const v=vs[0];if(!v)return null;usedS.add(v.k);const ds=c.pick(D.V,v,x=>x.zs,3,x=>x.uid===v.uid,x=>c.nk(x.w)===c.nk(v.w));if(ds.length<3)return null;
    return{kind:"mean",it:v,iv:1,wtype:"listen_zh",npc:v.ex?`"${v.ex}" — do you know the word "${v.w}"?`:`Do you know the word "${v.w}"?`,au:v.exau||v.au,ask:"💬 「"+v.w+"」是什麼意思？",opts:shuf([v.zs].concat(ds.map(x=>x.zs))),ans:v.zs,en:v.w,zh:v.zh,why:v.w+"＝"+v.zh}};
   const tTrans=()=>{const cand=shuf(S.filter(x=>x.zh&&x.n>=5&&!usedS.has(x.k)));const a=cand[0];if(!a)return null;usedS.add(a.k);const ds=c.pick(D.S.filter(x=>x.zh),a,x=>x.zh,3,x=>x.tid===a.tid);if(ds.length<3)return null;
    return{kind:"trans",it:a,wtype:"en_to_zh_sentence",npc:a.en,au:a.au,ask:"🌐 她的意思是？選出正確翻譯",opts:shuf([a.zh].concat(ds.map(x=>x.zh))),ans:a.zh,en:a.en,zh:a.zh,why:a.zh}};
   const tSay=()=>{const cand=shuf(S.filter(x=>x.zh&&x.n>=5&&x.n<=30&&!usedS.has(x.k)));const a=cand[0];if(!a)return null;usedS.add(a.k);const ds=c.pick(others,a,x=>x.en,3,x=>Math.abs(x.n-a.n)<8);if(ds.length<3)return null;
    return{kind:"say",it:a,wtype:"en_to_zh_sentence",npc:"I'd love to hear your take on it. What did the article say?",zhq:a.zh,au:null,ask:"🗨️ 用英文說出：「"+a.zh+"」",opts:shuf([a.en].concat(ds.map(x=>x.en))),ans:a.en,en:a.en,zh:a.zh,why:a.zh,aau:a.au}};
   const plan=shuf([tNext,tNext,tQA,tDef,tMean,tTrans,tSay,tTrans]);for(const f of plan){if(T.length>=N)break;const t=f();if(t)T.push(t)}
   let g=0;while(T.length<N&&g++<12){const f=[tMean,tTrans,tSay,tNext][g%4];const t=f();if(t)T.push(t)}return T}
  const turns=mkTurns();let ti=0,charm=20,ok=0;
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip">${npc.e} ${esc(npc.n.split(" ")[0])}</span><span class="p2-chip p2-charm">💖 魅力 <b id="pM">20</b>${meter(20,100).replace("<span","<span id=\"pMb\"")}</span>${c.ladyHTML("p2")}</div>
   <div class="p2-chat" id="pC"><div class="p2-sys">🥂 ${esc(npc.n)}｜話題：${esc(tx.title)}</div></div><div id="pO"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  function line(who,html,au){const d=document.createElement("div");d.className="p2-line "+who;d.innerHTML=`<span class="p2-av" aria-hidden="true">${who==="npc"?npc.e:"💃"}</span><div class="p2-bb">${html}${au&&c.hasA(au)?`<span class="p2-baud"><button type="button" data-say="${esc(au)}" aria-label="播放">🔊</button><button type="button" data-say="${esc(au)}" data-r="0.75" aria-label="慢速">🐢</button></span>`:""}</div>`;$("pC").appendChild(d);P2.bindSay(d);d.scrollIntoView&&d.scrollIntoView({block:"nearest",behavior:c.RM()?"auto":"smooth"});return d}
  function setCharm(){$("pM").textContent=charm;const b=el.querySelector(".p2-charm .p2-meter i");if(b)b.style.width=Math.min(100,charm)+"%"}
  function turn(){if(ti>=turns.length)return end();const t=turns[ti];const t0=Date.now();
   line("npc",(ti===0?`<small>${esc(npc.hi)}</small><br>`:"")+(t.zhq?`<span>${esc(t.npc)}</span>`:`<span class="p2-q2">${esc(t.npc)}</span>`),t.au);if(t.au&&c.hasA(t.au))c.say(t.au);
   $("pO").innerHTML=`<div class="p2-ask">${esc(t.ask)}<small>第 ${ti+1} / ${turns.length} 回合</small></div><div class="p2-reps">${t.opts.map((o,i)=>`<button type="button" class="sl-opt p2-rep" data-i="${i}">${esc(o)}</button>`).join("")}</div>`;
   let done=false;$("pO").querySelectorAll(".p2-rep").forEach(b=>b.onclick=()=>{if(done)return;done=true;const v=t.opts[+b.dataset.i];const good=v===t.ans;
    $("pO").querySelectorAll(".p2-rep").forEach(x=>{x.disabled=true;if(t.opts[+x.dataset.i]===t.ans)x.classList.add("right")});if(!good)b.classList.add("wrong");
    line("me",esc(v));
    if(good){ok++;charm=Math.min(100,charm+(Date.now()-t0<8000?16:13));c.sfx("ok");c.lady("dance",1200);s.award(t.it,true,t.iv?"vocab":"reading",Date.now()-t0)}
    else{c.sfx("bad");c.lady("angry",900);c.wrongQ(t);s.award(t.it,false,t.iv?"vocab":"reading",Date.now()-t0)}
    setCharm();const R2=good?["Exactly! You're delightful. 😍","Brilliant answer, darling!","Oh, how elegant! ✨","You really know the news! 🥂"]:["Hmm… not quite, darling.","Oh? Let me put it another way…"];
    s.after(450,()=>{line("npc",`<span>${esc(R2[Math.floor(Math.random()*R2.length)])}</span>${good?"":`<br><b>${esc(t.ans)}</b>`}<small class="p2-why">${esc(t.why||"")}</small>`,good?null:(t.aau||null));
     $("pO").innerHTML=`<div class="p2-act"><button type="button" class="sl-btn go" id="pNx">${ti+1>=turns.length?"結束派對 →":"繼續聊 →"}</button></div>`;$("pNx").onclick=()=>{ti++;turn()}})})}
  function end(){const win=charm>=60;c.finish({title:win?"🥂 社交任務完成！":"🥂 派對散場",sub:win?npc.n+" 想和妳交換名片 💌":"魅力值達到 60 就能完成社交任務，再試一次！",score:charm,scoreLabel:"名媛魅力值",scoreText:charm+" / 100",rec:{score:charm,ok},spec:{score:"max",ok:"max"},kpi:[["答對回合",ok+" / "+turns.length],["話題",tx.title.length>14?tx.title.slice(0,14)+"…":tx.title]]})}
  if(!turns.length){el.innerHTML='<div class="sl-load">這篇課文素材不足，換個週次試試。</div>';return}turn()}});

/* ============ 8. 行李箱整理 ============ */
const ESS=[{e:"🛂",w:"passport",zh:"護照",d:"an official document that you need to travel to another country"},{e:"🕶️",w:"sunglasses",zh:"太陽眼鏡",d:"dark glasses that protect your eyes from bright sunlight"},
 {e:"🔌",w:"charger",zh:"充電器",d:"a device that puts electricity into a phone battery"},{e:"📷",w:"camera",zh:"相機",d:"a device for taking photographs"},{e:"🧣",w:"scarf",zh:"圍巾",d:"a piece of cloth that you wear around your neck"},
 {e:"💄",w:"lipstick",zh:"口紅",d:"color that women put on their lips"},{e:"🪥",w:"toothbrush",zh:"牙刷",d:"a small brush for cleaning your teeth"},{e:"☂️",w:"umbrella",zh:"雨傘",d:"something you hold over your head to stay dry in the rain"},
 {e:"👗",w:"evening dress",zh:"晚禮服",d:"a long, elegant dress worn to formal parties at night"},{e:"🧴",w:"sunscreen",zh:"防曬乳",d:"a cream that protects your skin from the sun"}];
const TAGI=["🏷️","🎁","📜","💌"];
P2.reg({id:"suitcase",tab:"scenario",ico:"🧳",cls:"c-suit",name:"行李箱整理",desc:"私人飛機要起飛了！看英文提示，把對的東西放進行李箱",
 rules:["讀英文打包清單：每一條是一個英文解釋或中文提示","點一下物品就放進／拿出行李箱（電腦、平板也可以拖曳）","放好三樣後按「檢查行李」；共 4 趟旅程"],
 bestText:b=>b&&b.score!=null?b.score+" 分・完美打包 "+(b.perfect||0)+" 趟":"",
 start(c){const{s,D,el,esc,shuf}=c;const R=4;let round=0,score=0,perfect=0;const pool=shuf(D.V.filter(v=>v.w.length<=22));let vi=0;
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip" id="kR"></span><span class="p2-chip gold" id="kS">0</span>${c.ladyHTML("p2")}</div><div id="kB"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  function clueOf(x){return x.ess?x.d:(shortDef(x.v)||"the English word for 「"+x.v.zs+"」")}
  function roundGo(){const lv=[];while(lv.length<4&&vi<pool.length*2){const v=pool[vi++%pool.length];if(!lv.some(x=>x.zs===v.zs||x.w===v.w))lv.push(v)}
   const es=shuf(ESS).slice(0,3);
   const targets=[{v:lv[0]},{v:lv[1]},{ess:1,...es[0]}];const distract=[{v:lv[2]},{v:lv[3]},{ess:1,...es[1]},{ess:1,...es[2]}].filter(x=>x.v||x.ess);
   const all=shuf(targets.concat(distract)).map((x,i)=>Object.assign(x,{id:i,label:x.ess?x.w:x.v.w,ico:x.ess?x.e:TAGI[i%TAGI.length]}));
   const packed=new Set();let tries=0,done=false;
   $("kR").textContent="第 "+(round+1)+" / "+R+" 趟旅程";$("kS").textContent=score;
   $("kB").innerHTML=`<div class="p2-order"><div class="p2-ot">✈️ Packing list #${round+1}</div><p class="p2-oen">Pack three items:</p><ol class="p2-clues">${targets.map(x=>`<li>${esc(clueOf(x))}</li>`).join("")}</ol></div>
    <div class="p2-case" id="kCase" aria-label="行李箱"><div class="p2-lid" aria-hidden="true"></div><div class="p2-in" id="kIn"><span class="p2-ph">把物品放進來 🧳</span></div></div>
    <div class="p2-shelf" id="kShelf">${all.map(x=>`<button type="button" class="p2-thing" data-id="${x.id}"><span class="e" aria-hidden="true">${x.ico}</span><span class="p2w">${esc(x.label)}</span></button>`).join("")}</div>
    <div class="p2-fb" id="kF" aria-live="polite"></div><div class="p2-act"><button type="button" class="sl-btn go" id="kChk" disabled>檢查行李 ✓</button></div>`;
   const byId=id=>all.find(x=>x.id===id);
   function draw(){const inn=$("kIn");inn.innerHTML=packed.size?[...packed].map(id=>{const x=byId(id);return`<button type="button" class="p2-thing in" data-id="${id}"><span class="e" aria-hidden="true">${x.ico}</span><span class="p2w">${esc(x.label)}</span></button>`}).join(""):'<span class="p2-ph">把物品放進來 🧳</span>';
    $("kShelf").querySelectorAll(".p2-thing").forEach(b=>{const p=packed.has(+b.dataset.id);b.classList.toggle("gone",p);b.setAttribute("aria-pressed",p)});$("kChk").disabled=done||packed.size!==3;
    inn.querySelectorAll(".p2-thing").forEach(bindThing)}
   function toggle(id,force){if(done)return;const x=byId(id);if(force===true||(!packed.has(id)&&force!==false)){if(packed.size>=3){c.toast("行李箱只放得下三樣，先拿出一樣");return}packed.add(id);c.sfx("match");
     const cs=$("kCase");cs.classList.remove("bounce");void cs.offsetWidth;cs.classList.add("bounce");if(!x.ess&&x.v.au)c.say(x.v.au)}else packed.delete(id);$("kF").className="p2-fb";draw()}
   /* 點一下＝放入／拿出；拖曳（pointer events）＝拖進行李箱或拖回架上 */
   function bindThing(b){let sx=0,sy=0,drag=null,pid=null;
    b.onpointerdown=e=>{if(done||e.button>0)return;sx=e.clientX;sy=e.clientY;pid=e.pointerId;drag=null;try{b.setPointerCapture(pid)}catch(x){}};
    b.onpointermove=e=>{if(pid!==e.pointerId)return;const dx=e.clientX-sx,dy=e.clientY-sy;if(!drag&&Math.hypot(dx,dy)>8){drag=b.cloneNode(true);drag.className="p2-thing p2-ghost";document.body.appendChild(drag);b.classList.add("dragging")}
     if(drag){drag.style.left=e.clientX+"px";drag.style.top=e.clientY+"px";const r=$("kCase").getBoundingClientRect();$("kCase").classList.toggle("hot",e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)}};
    const up=e=>{if(pid!==e.pointerId)return;pid=null;const id=+b.dataset.id;const inCase=b.classList.contains("in");$("kCase").classList.remove("hot");
     if(drag){drag.remove();b.classList.remove("dragging");const r=$("kCase").getBoundingClientRect();const over=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;drag=null;b._skip=true;
      if(e.type==="pointercancel")return;if(over&&!inCase)toggle(id,true);else if(!over&&inCase)toggle(id,false);return}};
    b.onpointerup=up;b.onpointercancel=up;
    b.onclick=()=>{if(b._skip){b._skip=false;return}toggle(+b.dataset.id,b.classList.contains("in")?false:undefined)}}
   $("kShelf").querySelectorAll(".p2-thing").forEach(bindThing);
   $("kChk").onclick=()=>{if(done||packed.size!==3)return;tries++;const tgt=new Set(targets.map(x=>x.id));const wrongIn=[...packed].filter(id=>!tgt.has(id));const F=$("kF");
    if(!wrongIn.length){done=true;const pts=tries===1?150:tries===2?80:40;score+=pts;if(tries===1)perfect++;$("kS").textContent=score;c.sfx("clear");c.lady(tries===1?"big":"dance",1400);c.bub("Bon voyage!");
     c.burst($("kCase"),16,["🧳","✈️","💎","✨"]);targets.forEach(x=>{if(!x.ess)s.award(x.v,tries===1,"vocab")});
     F.className="p2-fb ok on";F.innerHTML=`<b>✨ 行李完美！+${pts}</b>${targets.map((x,i)=>`<small>${i+1}. <b>${esc(x.label)}</b>＝${esc(x.ess?x.zh:x.v.zs)}${!x.ess&&x.v.au&&c.hasA(x.v.au)?` <button type="button" class="p2-say" data-say="${esc(x.v.au)}" aria-label="播放">🔊</button>`:""}</small>`).join("")}<button type="button" class="sl-btn go" id="kNx">${round+1>=R?"看結算 →":"下一趟旅程 →"}</button>`;
     P2.bindSay(F);$("kChk").disabled=true;$("kNx").onclick=()=>{round++;if(round>=R)end();else{roundGo();window.scrollTo(0,0)}};return}
    c.sfx("bad");c.lady("angry",900);wrongIn.forEach(id=>{const b=$("kIn").querySelector(`[data-id="${id}"]`);if(b){b.classList.add("shake","bad")}});
    if(tries===1){targets.forEach(x=>{if(!x.ess&&!packed.has(x.id)){c.wrongV(x.v,"zh_to_en");s.award(x.v,false,"vocab")}})}
    if(tries>=2){done=true;F.className="p2-fb bad on";F.innerHTML=`<b>正確的三樣：</b>${targets.map((x,i)=>`<small>${i+1}. ${esc(clueOf(x))} → <b>${esc(x.label)}</b>（${esc(x.ess?x.zh:x.v.zs)}）</small>`).join("")}<button type="button" class="sl-btn go" id="kNx">${round+1>=R?"看結算 →":"下一趟旅程 →"}</button>`;
     $("kChk").disabled=true;$("kNx").onclick=()=>{round++;if(round>=R)end();else{roundGo();window.scrollTo(0,0)}};return}
    F.className="p2-fb bad on";F.innerHTML=`<b>有 ${wrongIn.length} 樣不在清單上</b><small>搖晃的物品拿出來，再對照英文提示換一樣。</small>`}
   draw()}
  function end(){c.finish({title:"🧳 旅程打包完成！",sub:R+" 趟旅程・完美打包 "+perfect+" 趟",score,rec:{score,perfect},spec:{score:"max",perfect:"max"},kpi:[["完美打包",perfect+" / "+R]]})}
  roundGo()}});

/* ============ 9. 精品拍賣會 ============ */
const LOTS=[["💎","The Champagne Diamond"],["👑","The Duchess Tiara"],["⌚","The Golden Hour Watch"],["🏺","The Ming Porcelain Vase"],["🖼️","The Riviera Oil Painting"],["💍","The Pearl Moon Ring"],["👜","The Vintage Kelly Bag"],["🎻","The Royal Violin"]];
P2.reg({id:"auction",tab:"scenario",ico:"🔨",cls:"c-auct",name:"精品拍賣會",desc:"拍賣官用英文介紹拍品，15 秒內舉牌選出正確單字",
 rules:["每件拍品有一段英文描述（解釋、挖空例句或發音）","15 秒內舉起正確的號碼牌；越快出價，落槌獎金越高","超時或舉錯牌，拍品就被別人買走（單字進錯題本）"],
 bestText:b=>b&&b.score!=null?b.score+" 分・得標 "+(b.won||0)+" 件":"",
 start(c){const{s,D,el,esc,shuf}=c;const N=6,TL=15000;let li=0,score=0,won=0,hidAt=0,cur=null;const pool=shuf(D.V.filter(v=>v.w.length<=26));const lots=shuf(LOTS).slice(0,N);
  el.innerHTML=`<div class="p2-hud"><span class="p2-chip" id="aR"></span><span class="p2-chip gold" id="aS">0</span>${c.ladyHTML("p2")}</div>
   <div class="p2-stagea"><div class="p2-auct" aria-hidden="true">🎩<span class="p2-gavel" id="aG">🔨</span></div><div class="p2-lot" id="aL"></div></div>
   <div class="p2-tbar" id="aBar"><i id="aFill"></i><span id="aTx">15</span></div><div class="p2-paddles" id="aP"></div><div class="p2-fb" id="aF" aria-live="polite"></div>`;c.initLady();
  const $=id=>el.querySelector("#"+id);
  function mkClue(v){const opts=[];const d=shortDef(v);if(d)opts.push({t:"def",html:`<span class="p2-lk">Description</span>“${esc(d)}”`});
   if(v.ex&&blankW(v.ex,v.w)!==v.ex)opts.push({t:"ex",html:`<span class="p2-lk">Provenance note</span>“${esc(blankW(v.ex,v.w))}”`});
   if(v.au&&c.hasA(v.au))opts.push({t:"au",html:`<span class="p2-lk">Listen to the auctioneer</span><span class="p2-lau"><button type="button" class="p2-bigsay" data-say="${esc(v.au)}" aria-label="再聽一次">🔊</button><button type="button" class="p2-slow" data-say="${esc(v.au)}" data-r="0.75" aria-label="慢速">🐢</button></span>`});
   if(!opts.length)opts.push({t:"zh",html:`<span class="p2-lk">Catalogue (中文目錄)</span>「${esc(v.zs)}」`});return opts[Math.floor(Math.random()*opts.length)]}
  function lot(){if(li>=N)return end();const v=pool[li%pool.length];const L=lots[li];const clue=mkClue(v);let open=true;let t0=performance.now();cur={shift(ms){t0+=ms}};
   const ds=c.pick(D.V,v,x=>x.w,3,x=>x.uid===v.uid,x=>x.zs===v.zs);const opts=shuf([v].concat(ds));
   $("aR").textContent="拍品 "+(li+1)+" / "+N;$("aS").textContent=score;$("aF").className="p2-fb";$("aF").innerHTML="";$("aG").classList.remove("hit");
   $("aL").innerHTML=`<div class="p2-lt"><span class="e" aria-hidden="true">${L[0]}</span><span><small>Lot ${li+1}</small><b>${esc(L[1])}</b></span></div><div class="p2-lc">${clue.html}</div><div class="p2-lq">Which word is this lot?</div>`;
   P2.bindSay($("aL"));if(clue.t==="au")s.after(200,()=>c.say(v.au));
   $("aP").innerHTML=opts.map((o,i)=>`<button type="button" class="p2-paddle" data-i="${i}"><span class="n">${i+1}</span><span class="p2w">${esc(o.w)}</span></button>`).join("");
   const fill=$("aFill"),tx=$("aTx"),bar=$("aBar");
   const tick=()=>{if(!open)return;const left=Math.max(0,TL-(performance.now()-t0));fill.style.width=left/TL*100+"%";tx.textContent=Math.ceil(left/1000);bar.classList.toggle("urgent",left<=5000);if(left<=0)settle(null);else s.raf(tick)};
   function settle(pick){if(!open)return;open=false;s.noraf();const left=Math.max(0,TL-(performance.now()-t0));const good=pick===v;
    $("aP").querySelectorAll(".p2-paddle").forEach(b=>{b.disabled=true;const o=opts[+b.dataset.i];if(o===v)b.classList.add("right");else if(o===pick)b.classList.add("wrong")});
    const G2=$("aG");G2.classList.remove("hit");void G2.offsetWidth;G2.classList.add("hit");const F=$("aF");
    if(good){const bonus=50+Math.round(left/1000)*10;score+=100+bonus;won++;$("aS").textContent=score;c.sfx("chest");c.lady(left>9000?"big":"dance",1400);c.bub("SOLD! 💎");c.burst($("aL"),16,["💎","✨","🔨","👑"]);s.award(v,true,"vocab",TL-left);
     F.className="p2-fb ok on";F.innerHTML=`<b>🔨 SOLD to you! +${100+bonus}</b><small>落槌獎金 ${bonus}（剩 ${Math.ceil(left/1000)} 秒）</small>`}
    else{c.sfx("bad");c.lady("angry",900);c.bub(pick?"被別人標走了…":"時間到！",true);c.wrongV(v,"zh_to_en");s.award(v,false,"vocab",TL-left);
     F.className="p2-fb bad on";F.innerHTML=`<b>${pick?"😢 Sold to another bidder":"⏰ Time's up — sold to another bidder"}</b>`}
    F.innerHTML+=`<span class="p2-en">${esc(v.w)}${v.au&&c.hasA(v.au)?` <button type="button" class="p2-say" data-say="${esc(v.au)}" aria-label="播放">🔊</button>`:""}</span><small>${esc(v.zh)}</small>${v.ex?`<small class="p2-ex">${esc(v.ex)}${v.exzh?"｜"+esc(v.exzh):""}</small>`:""}<button type="button" class="sl-btn go" id="aNx">${li+1>=N?"看結算 →":"下一件拍品 →"}</button>`;
    P2.bindSay(F);if(v.au)s.after(350,()=>c.say(v.au));$("aNx").onclick=()=>{li++;lot()}}
   $("aP").querySelectorAll(".p2-paddle").forEach(b=>b.onclick=()=>{if(!open)return;b.classList.add("raise");settle(opts[+b.dataset.i])});
   s.raf(tick)}
  /* 切到背景時凍結倒數：回來後把離開的時間補回去 */
  s.onHide=()=>{hidAt=performance.now()};s.on(document,"visibilitychange",()=>{if(!document.hidden&&hidAt){if(cur)cur.shift(performance.now()-hidAt);hidAt=0}});
  function end(){c.finish({title:won>=4?"🔨 拍賣會大豐收！":"🔨 拍賣會落幕",sub:"6 件拍品・得標 "+won+" 件",score,rec:{score,won},spec:{score:"max",won:"max"},kpi:[["得標",won+" / "+N]]})}
  lot()}});
})();

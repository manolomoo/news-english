/* 記憶法（💡 可收合）：每個字只放一招，資料在 dict/memory-hooks.json（{word:{type,lines,src}}）。
   src 只做查證紀錄，絕不顯示。沒有記憶法的字完全不顯示按鈕；JSON 讀不到＝當作沒有。
   用法：
     MemHook.slot(w,say,loose) → 回傳 <div class="mh" data-…> 字串，放進 HTML 後呼叫 MemHook.fill(根元素)
     MemHook.mount(容器,w,say,loose)  直接掛到容器（會先清空，所以換卡自動回到收合）
     MemHook.get(w,say,loose) → {type,lines}|null
   loose＝true 時（課文彈窗）：字面可能是變化形，會做簡單詞形還原並比對本週單字卡的 w／say。
   新增 week06 只要在 JSON 加新字，不用改程式。 */
(function(){
"use strict";
var VER=String(window.PAGEVER||"50"),H=null,P=null;
var LABEL={root:"字根拆解",story:"字源故事",confuse:"易混字",usage:"用法對比"};
function nk(s){return String(s==null?"":s).toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim()}
function load(){if(!P)P=fetch("dict/memory-hooks.json?v="+VER).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(d){
  H={};if(d&&typeof d==="object")Object.keys(d).forEach(function(k){var e=d[k];if(!e||!Array.isArray(e.lines)||!e.lines.length)return;
   var v={type:e.type,lines:e.lines.map(String)};H[nk(k)]=v;
   if(k.indexOf(" / ")>0)k.split(" / ").forEach(function(p){p=nk(p);if(p&&!H[p])H[p]=v})})}).catch(function(){H={}});return P}
function cands(w){w=nk(w);var o=[w],b=w.replace(/'s$/,""),p=function(x){if(x&&x.length>2&&o.indexOf(x)<0)o.push(x)};
 p(b);
 if(/ies$/.test(b))p(b.slice(0,-3)+"y");if(/ied$/.test(b))p(b.slice(0,-3)+"y");
 if(/es$/.test(b))p(b.slice(0,-2));if(/s$/.test(b))p(b.slice(0,-1));
 if(/ed$/.test(b)){p(b.slice(0,-2));p(b.slice(0,-1));if(/(.)\1ed$/.test(b))p(b.slice(0,-3))}
 if(/ing$/.test(b)){p(b.slice(0,-3));p(b.slice(0,-3)+"e");if(/(.)\1ing$/.test(b))p(b.slice(0,-4))}
 if(/ier$/.test(b)){p(b.slice(0,-3)+"y");p(b.slice(0,-3)+"ey")}
 if(/er$/.test(b)){p(b.slice(0,-2));p(b.slice(0,-1));if(/(.)\1er$/.test(b))p(b.slice(0,-3))}
 if(/iest$/.test(b)){p(b.slice(0,-4)+"y");p(b.slice(0,-4)+"ey")}
 if(/est$/.test(b)){p(b.slice(0,-3));p(b.slice(0,-2));if(/(.)\1est$/.test(b))p(b.slice(0,-4))}
 if(/ily$/.test(b))p(b.slice(0,-3)+"y");
 if(/ly$/.test(b))p(b.slice(0,-2));
 return o}
function cardsOf(){var W=window.WEEK,a=[];if(W&&Array.isArray(W.groups))W.groups.forEach(function(g){if(g&&Array.isArray(g.cards))a=a.concat(g.cards)});return a}
function get(w,say,loose){if(!H)return null;var k=nk(w);if(H[k])return H[k];
 if(say&&H[nk(say)])return H[nk(say)];
 if(!loose)return null;
 var cs=/\s/.test(k)?[k]:cands(k),CL=cardsOf();
 for(var i=0;i<cs.length;i++){var c=cs[i];if(H[c])return H[c];
  for(var j=0;j<CL.length;j++){var d=CL[j];if(nk(d.w)===c||(d.say&&nk(d.say)===c)){if(H[nk(d.w)])return H[nk(d.w)];if(d.say&&H[nk(d.say)])return H[nk(d.say)]}}}
 return null}
function attr(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;")}
function slot(w,say,loose){return '<div class="mh" data-mw="'+attr(w)+'" data-ms="'+attr(say||"")+'"'+(loose?' data-ml="1"':"")+'></div>'}
function stop(e){e.stopPropagation()}
function build(e){var wrap=document.createElement("div"),btn=document.createElement("button"),body=document.createElement("div");
 btn.type="button";btn.className="mh-b";btn.textContent="💡 記憶法 ▾";btn.setAttribute("aria-expanded","false");
 body.className="mh-t";body.hidden=true;
 if(LABEL[e.type]){var t=document.createElement("span");t.className="mh-k";t.textContent=LABEL[e.type];body.appendChild(t)}
 e.lines.forEach(function(s){var d=document.createElement("div");d.textContent=s;body.appendChild(d)});
 /* 翻卡背面是固定高度：展開後撐高，收合還原 */
 function grow(open){var f=wrap.closest&&wrap.closest(".gm-flip");if(!f)return;if(!open){f.style.height="";return}
  var face=wrap.closest(".gm-face");if(face&&face.scrollHeight>f.clientHeight)f.style.height=face.scrollHeight+4+"px"}
 /* 所有互動都不外漏：不翻卡、不換卡、不關彈窗、不加入單字、不觸發音檔 */
 ["click","pointerdown","pointerup","mousedown","touchstart","dblclick"].forEach(function(n){wrap.addEventListener(n,stop,n==="touchstart"||n==="pointerdown"?{passive:true}:false)});
 btn.addEventListener("click",function(ev){ev.preventDefault();var o=body.hidden;body.hidden=!o;btn.setAttribute("aria-expanded",o?"true":"false");btn.textContent="💡 記憶法 "+(o?"▴":"▾");grow(o);
  var pop=wrap.closest&&wrap.closest(".mw-pop");if(pop&&o){try{pop.scrollTop=0}catch(x){}}});
 wrap.appendChild(btn);wrap.appendChild(body);wrap.className="mh-w";return wrap}
function mount(c,w,say,loose){if(!c)return;c.textContent="";var tag=nk(w)+"|"+(loose?1:0);c.setAttribute("data-mk",tag);
 function go(){if(!c.isConnected||c.getAttribute("data-mk")!==tag)return;var e=get(w,say,loose);c.textContent="";if(e)c.appendChild(build(e))}
 if(H)go();else load().then(go)}
function fill(root){(root||document).querySelectorAll(".mh[data-mw]").forEach(function(c){mount(c,c.getAttribute("data-mw"),c.getAttribute("data-ms"),c.hasAttribute("data-ml"))})}
load();
window.MemHook={get:get,slot:slot,mount:mount,fill:fill,ready:load,cands:cands};
})();

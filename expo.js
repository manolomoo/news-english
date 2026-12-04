/* 單字曝光計數（總複習選字用）。專用鍵 neExpo1：{ "w1|key": {play,view,ok,bad,weak} }，鍵 = uid|(say||w)。計數不封頂。
   只讀寫 neExpo1；play 尚未記錄時用 enNewsRW1 的 RW.pget(uid|cards|key)（0–4）當種子，不改 enNewsRW1。
   私密瀏覽存不了就退回記憶體。
   Expo.inc(uid,key,field,n) / Expo.get(uid,key) / Expo.snapshot(weeks) / Expo.pick(weeks,map,opts)（純函式，node 可測） */
(function(root){
const LS="neExpo1",F=["play","view","ok","bad","weak"];
let MEM=null;
function ld(){try{const d=JSON.parse(localStorage.getItem(LS));if(d&&typeof d==="object")return d}catch(e){}return MEM||{}}
function sv(d){MEM=d;try{localStorage.setItem(LS,JSON.stringify(d))}catch(e){}}
const id=(uid,k)=>uid+"|"+k;
const seed=(uid,k)=>{try{return (root.RW&&RW.pget&&RW.pget(uid+"|cards|"+k))||0}catch(e){return 0}};
const num=v=>typeof v==="number"&&isFinite(v)&&v>0?v:0;
function norm(e,uid,k){e=e||{};return{play:e.play==null?seed(uid,k):num(e.play),view:num(e.view),ok:num(e.ok),bad:num(e.bad),weak:num(e.weak)}}
function get(uid,k){return norm(ld()[id(uid,k)],uid,k)}
function inc(uid,k,f,n){if(!uid||!k||F.indexOf(f)<0)return;n=n==null?1:n;
 const d=ld(),i=id(uid,k),e=d[i]=d[i]||{};
 if(f==="play"&&e.play==null)e.play=seed(uid,k);
 e[f]=Math.max(0,(num(e[f]))+n);sv(d)}
/* 給 pick 用的 map（含種子）；weeks=[{uid,cards}] */
function snapshot(weeks){const d=ld(),m={};weeks.forEach(w=>w.cards.forEach(c=>{const k=c.say||c.w;m[id(w.uid,k)]=norm(d[id(w.uid,k)],w.uid,k)}));return m}

/* ===== 選字（純函式）=====
   exposure=play+view+ok；need=bad+weak；priority=need*2-exposure（愈大愈該出）。
   每課依 priority 取前 per（預設 3）張（不足 per 就全收）；再把該課 bad+weak>0 還沒入選者依 priority 補進，每課最多 cap（預設 5）。
   合併後洗牌（只換順序）；超過 total 時只丟補入的低 priority 字。
   opts.filter(c) 可過濾（例如要有音檔）。回傳 [{uid,c,key,pri,exposure,need,why}] */
function priority(s){const exposure=s.play+s.view+s.ok,need=s.bad+s.weak;return{exposure,need,pri:need*2-exposure}}
function pick(weeks,map,opts){opts=opts||{};const per=opts.per||3,cap=opts.cap||5,rnd=opts.rnd||Math.random,flt=opts.filter||(()=>true);
 const out=[];
 weeks.forEach(w=>{
  const rows=w.cards.filter(flt).map((c,idx)=>{const k=c.say||c.w,s=map[id(w.uid,k)]||{play:0,view:0,ok:0,bad:0,weak:0},p=priority(s);return{uid:w.uid,c,key:k,idx,pri:p.pri,exposure:p.exposure,need:p.need,why:""}});
  /* 同分用 rnd 打散，避免新課全 0 時永遠挑同幾個 */
  rows.forEach(r=>r.tb=rnd());
  rows.sort((a,b)=>b.pri-a.pri||a.exposure-b.exposure||a.tb-b.tb);
  const chosen=rows.slice(0,Math.min(per,rows.length));chosen.forEach(r=>r.why=r.need>0?"最優先（曾答錯／不熟）":"曝光最少");
  for(const r of rows){if(chosen.length>=cap)break;if(chosen.indexOf(r)<0&&r.need>0){r.why="補入：曾答錯／不熟";r.extra=1;chosen.push(r)}}
  chosen.forEach(r=>{delete r.tb;out.push(r)})});
 /* 張數上限 total（預設 max(12, 課數×per)+3）：超過時先丟「補入」的、priority 最低者；每課前 per 張一定保留 */
 const total=opts.total||Math.max(12,weeks.length*per)+3;
 while(out.length>total){let wi=-1;out.forEach((r,i)=>{if(r.extra&&(wi<0||r.pri<out[wi].pri))wi=i});if(wi<0)break;out.splice(wi,1)}
 /* 洗牌（Fisher–Yates）：沒有截斷弱字，只換順序 */
 for(let i=out.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));const t=out[i];out[i]=out[j];out[j]=t}
 return out}
/* 單元頁載入時先把該週每張卡的 play 種子寫下來（之後 rw.js 的 pinc 會先加 enNewsRW1，若等到第一次播放才讀種子會多算 1） */
function seedAll(uid,keys){const d=ld();let ch=false;keys.forEach(k=>{const i=id(uid,k),e=d[i]=d[i]||{};if(e.play==null){e.play=seed(uid,k);ch=true}});if(ch)sv(d)}
const api={get,inc,seedAll,snapshot,pick,priority,_key:LS};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.Expo=api;
})(typeof window!=="undefined"?window:globalThis);

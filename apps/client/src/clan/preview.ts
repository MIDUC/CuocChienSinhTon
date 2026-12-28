import {ART_GRADES,PATHS,ARTS} from "../../../server/src/clan/catalog.js";
import {spiritIcon,loadSpirit} from "./spirit.js";
import {originals,additions,paint,duration,impact} from "./spellPaint.js";
import {backdrop,loadScenes,warrior} from "./motion.js";

const get=(s:string)=>document.getElementById(s)!;
const stage=get("stage") as HTMLCanvasElement,c=stage.getContext("2d")!;
const slider=get("time") as HTMLInputElement;
const filter=get("path") as HTMLSelectElement;
const list=get("list");
let current=0,elapsed=0,last=0,running=true,speed=1,keys:number[]=[];
const art=(k:number)=>k>=201?ARTS.get(k):undefined;
const nameOf=(k:number)=>art(k)?.name??originals[k]!;
const marked=get("marked") as HTMLInputElement;
const memo=get("memo") as HTMLTextAreaElement;
const only=get("only") as HTMLInputElement;
const all=[...originals.map((_,i)=>i),...additions.map(a=>a.id)];
const reviews=new Map<number,{checked:boolean;note:string}>();
const storageKey=(k:number)=>"dien-vo.review.v1."+k;
for(const k of all){
  try{
    const data=JSON.parse(localStorage.getItem(storageKey(k))??"null");
    if(typeof data?.checked==="boolean"&&typeof data?.note==="string")reviews.set(k,data);
  }catch{get("saved").textContent="Không đọc được ghi chú trên máy.";}
}
function updateCount(){
  get("count").textContent=String(all.filter(k=>reviews.get(k)?.checked).length);
  (get("export") as HTMLButtonElement).disabled=!all.some(k=>{
    const r=reviews.get(k);return r?.checked||r?.note.trim();
  });
}
function decorate(b:HTMLButtonElement){
  const k=Number(b.value),r=reviews.get(k);
  const badge=r?.checked?"✓":r?.note.trim()?"✎":"";
  b.dataset.badge=badge;
  b.title=r?.note||nameOf(k);
  b.setAttribute("aria-label",nameOf(k)+(r?.checked?", cần vẽ lại":badge?", có ghi chú":""));
}
function save(){
  const data={checked:marked.checked,note:memo.value};
  reviews.set(current,data);
  try{
    localStorage.setItem(storageKey(current),JSON.stringify(data));
    get("saved").textContent="Đã lưu trên trình duyệt này";
  }catch{get("saved").textContent="Chỉ lưu tạm. Hãy tải ghi chú trước khi đóng.";}
  updateCount();
  const active=list.querySelector<HTMLButtonElement>('[aria-pressed=true]');
  if(active)decorate(active);
  if(only.checked&&keys.includes(current)!==data.checked)select();
}
function download(){
  const lines=all.flatMap(k=>{
    const r=reviews.get(k);
    if(!r?.checked&&!r?.note.trim())return [];
    return [(r.checked?"[✓] ":"[ ] ")+nameOf(k)+" (#"+k+")",r.note.trim(),""];
  });
  const url=URL.createObjectURL(new Blob(["\uFEFF",lines.join("\n")],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");link.href=url;link.download="ghi-chu-dien-vo.txt";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function play(on:boolean){
  running=on;get("play").textContent=on?"Tạm dừng":"Phát tiếp";
}
function choose(k:number){
  marked.checked=reviews.get(k)?.checked??false;memo.value=reviews.get(k)?.note??"";
  current=k;elapsed=0;play(true);
  const a=art(k);
  get("title").textContent=nameOf(k);
  get("type").textContent=a?PATHS[a.path]+" · "+ART_GRADES[a.grade]+" · Hồi "+a.cd+" giây":"Diễn võ · Hiệu ứng cơ bản";
  get("note").textContent=a?a.note+(a.pct?" · "+a.pct+"% công":""):"";
  list.querySelectorAll<HTMLButtonElement>("button").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.value)===k)));
}
function select(){
  const p=Number(filter.value);
  keys=[...(p===-1?originals.map((_,i)=>i):[]),...additions.filter(a=>p===-1||a.path===p).map(a=>a.id)];
  if(only.checked)keys=keys.filter(k=>reviews.get(k)?.checked);
  (get("next") as HTMLButtonElement).disabled=!keys.length;
  if(!keys.length){list.innerHTML="<p>Không có chiêu phù hợp. Bỏ lọc để xem tất cả.</p>";return;}
  list.innerHTML=keys.map(k=>`<button value="${k}">${spiritIcon(k)}<span>${nameOf(k)}</span></button>`).join("");
  list.querySelectorAll("button").forEach(b=>{decorate(b);b.onclick=()=>{
    choose(Number(b.value));
    if(matchMedia("(max-width:860px)").matches)get("title").scrollIntoView({block:"start"});
  };});
  list.scrollTop=0;choose(keys.includes(current)?current:keys[0]!);
  const selected=list.querySelector<HTMLButtonElement>('[aria-pressed=true]');
  if(selected)list.scrollTop=Math.max(0,selected.offsetTop-list.offsetTop-8);
}
function frame(now:number){
  const ms=duration(current),period=ms+440;
  if(running)elapsed=(elapsed+Math.min(75,now-last)*speed)%period;
  last=now;
  slider.value=String(Math.round(elapsed/period*1000));
  c.setTransform(3,0,0,3,0,0);
  c.fillStyle="#e7e7d8";c.fillRect(0,0,400,225);backdrop(c,400,225);
  const a=art(current),support=a?.type==="buff"||a?.type==="heal"||current===1||current===5;
  const sinceHit=elapsed-ms*impact(current);
  for(const side of [0,1]){
    c.save();c.translate(side?304:71,186);c.scale(side?-1.22:1.32,1.32);
    warrior(c,side*2,elapsed,false,2000,side?2000:elapsed,side&&!support&&sinceHit>=0?sinceHit:2000,side?"#b26139":"#188481");
    c.restore();
  }
  paint(c,current,elapsed/ms,[78,144],[support?71:304,146],1.54,1,40);
  requestAnimationFrame(frame);
}
async function start(){
  await Promise.all([loadSpirit(),loadScenes()]);
  filter.innerHTML='<option value="-1">Tất cả · '+(originals.length+additions.length)+'</option>'+PATHS.map((p,i)=>'<option value="'+i+'">Hệ '+p+'</option>').join("");
  marked.onchange=save;memo.oninput=save;only.onchange=select;
  get("export").onclick=download;updateCount();filter.onchange=select;select();
  get("play").onclick=()=>play(!running);
  get("again").onclick=()=>choose(current);
  get("speed").onchange=e=>{speed=Number((e.target as HTMLSelectElement).value);};
  slider.oninput=()=>{play(false);elapsed=Number(slider.value)*(duration(current)+440)/1000;};
  get("next").onclick=()=>{
    choose(keys[(keys.indexOf(current)+1)%keys.length]!);
    list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:"nearest"});
  };
  requestAnimationFrame(frame);
}
void start();

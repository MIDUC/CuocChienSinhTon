import {backdrop,warrior} from "./motion.js";
import type { BattleEvent, Unit } from "../../../server/src/clan/battle.js";
import { beast } from "./illustrations.js";

import {extra,spiritIcon} from "./spirit.js";
import {ARTS,PATHS} from "../../../server/src/clan/catalog.js";
import {paint,duration,originals,additions} from "./spellPaint.js";
type Point=[number,number];
type Paint=CanvasRenderingContext2D;
// Dùng chung chuyển động cho các sách cũ có cùng cách ra đòn.
const legacy=new Map<number,number>([
  [5,4],[10,221],[12,4],[13,220],[19,222],[25,213],[30,221],[33,1],
  [46,206],[50,225],[52,205],[60,206],[72,4],[73,220],[80,221],
  [85,211],[92,4],[105,211],[109,211],[110,218],[112,238],
  [125,220],[127,213],[129,213],[130,213],[134,213],[135,213],
  [139,214],[140,213],[145,216],[152,236],[172,237],[192,4],
]);
export class BattleFX {
  private active:{kind:number;from:Unit;to:Unit;start:number}[]=[];
  add(e:BattleEvent,clock:number){
    if(this.active.length>=14)return;
    const a=e.art;
    let kind:number;
    if(a&&extra(a.id)&&(e.kind==="art"||e.kind==="heal"))kind=a.id;
    else if(a && e.kind==="art" && legacy.has(a.id))kind=legacy.get(a.id)!;
    else if(e.kind==="heal")kind=1;
    else if(e.kind==="art" && a) {
      if(a.type==="heal")return;
      kind=a.type==="buff"?5:a.type==="summon" || a.path===8?3:a.path===3?2:a.path===1?1:a.path===9||a.type==="control"?4:0;
    }else if(e.kind==="hit" && !a && (e.by.kind==="pet" || /Hổ|hổ|Báo/.test(e.by.f.name)))kind=3;
    else return;
    this.active.push({kind,from:e.by,to:kind===3 && e.to===e.by ? e.by.target??e.by : e.to,start:clock});
  }
  draw(c:Paint,spot:(u:Unit)=>Point,s:number,clock:number){
    for(let i=this.active.length-1;i>=0;i--){
      const f=this.active[i]!,t=(clock-f.start)/duration(f.kind);
      if(t>=1){this.active.splice(i,1);continue;}
      const a=spot(f.from),b=spot(f.to);a[1]-=25*s;b[1]-=24*s;
      paint(c,f.kind,t,a,b,Math.max(.72,s),Math.max(.45,1-this.active.length*.055),24*s);
    }
  }
}

export function rehearsal(d:HTMLDialogElement){
  const canvas=d.querySelector("canvas")!,ctx=canvas.getContext("2d")!;
  let kind=0,start=performance.now();
  const filter=d.querySelector("select")!,list=d.querySelector<HTMLElement>(".moves")!;
  filter.innerHTML='<option value="-1">6 chiêu cơ bản</option>'+PATHS.map((path,i)=>`<option value="${i}">Hệ ${path}</option>`).join("");
  function refresh(){
    const p=Number(filter.value);
    const keys=p<0?originals.map((_,k)=>k):additions.filter(a=>a.path===p).map(a=>a.id);
    list.innerHTML=keys.map(k=>`<button data-effect="${k}">${spiritIcon(k)}${extra(k)?ARTS.get(k)!.name:originals[k]}</button>`).join("");
    const buttons=list.querySelectorAll<HTMLButtonElement>("button");
    buttons.forEach((b,i)=>b.onclick=()=>{
      kind=keys[i]!;start=performance.now();
      buttons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
      d.querySelector(".effect-note")!.textContent=extra(kind)?ARTS.get(kind)!.note:"";
    });
    buttons[0]?.click();
  }
  filter.onchange=refresh;refresh();
  const draw=(now:number)=>{
    if(!canvas.isConnected || !d.open)return;
    ctx.setTransform(2,0,0,2,0,0);
    const sky=ctx.createLinearGradient(0,0,0,180);
    sky.addColorStop(0,"#12213c");sky.addColorStop(1,"#38736e");
    ctx.fillStyle=sky;ctx.fillRect(0,0,320,180);
    backdrop(ctx,320,180);
    ctx.save();ctx.translate(44,151);ctx.scale(1.2,1.2);
    warrior(ctx,0,now,false,1000,(now-start)%1900,1000,"#428991");ctx.restore();
    const target=beast("Gấu đen");
    ctx.fillStyle="#122c3a88";ctx.beginPath();ctx.ellipse(222,150,43,7,0,0,Math.PI*2);ctx.fill();
    if(target){ctx.save();ctx.translate(265,70);ctx.scale(-1,1);ctx.drawImage(target,0,0,86,86);ctx.restore();}
    const t=((now-start)%1900)/duration(kind);
    const a=extra(kind)?ARTS.get(kind):undefined;
    const self=kind===5||kind===1||a?.type==="heal"||a?.type==="buff";
    paint(ctx,kind,t,[45,114],self?[53,111]:[220,117],1.15,1,self?40:33);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

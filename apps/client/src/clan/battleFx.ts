import {backdrop,warrior} from "./motion.js";
import type { BattleEvent, Unit } from "../../../server/src/clan/battle.js";
import { beast } from "./illustrations.js";

export const MOVES=["Phi kiếm","Liên hoa","Huyết liêm","Mãnh hổ vồ","Thiên lôi","Hộ pháp"];
type Point=[number,number];
type Paint=CanvasRenderingContext2D;
const tau=Math.PI*2;

const smooth=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t);};
const duration=(kind:number)=>kind===1?1340:kind===0?1060:880;

// Các đường viền cố định chỉ dựng một lần, kể cả khi nhiều người cùng xuất chiêu.
const steel=new Path2D("M-17 -4 Q-4 -4 33 -2.6 L50 0 L33 2.6 Q-4 4 -17 4 Z");
const edge=new Path2D("M-16 0 L45 0 L28 2 L-16 3 Z");
const guard=new Path2D("M-18 -3 Q-22 -8 -11 -12 Q-15 -7 -9 -4 L-14 0 -9 4 Q-15 7 -11 12 Q-22 8 -18 3 Z");
const petal=new Path2D("M0 0 C-12 -6 -15 -22 -5 -35 Q-1 -40 0 -46 Q1 -40 5 -35 C15 -22 12 -6 0 0 Z");
const vein=new Path2D("M0 -3 Q-5 -20 0 -40 M1 -8 Q6 -17 6 -25");
function sword(c:Paint,t:number){
  // Dải lụa, chuôi quấn chỉ, chắn tay hình mây và sống kiếm sáng.
  c.beginPath();c.moveTo(-31,0);c.bezierCurveTo(-39,14,-45,9*Math.sin(t*12),-56,7);
  c.strokeStyle="#bb3b32";c.lineWidth=2.4;c.stroke();
  c.strokeStyle="#183447";c.lineWidth=6;c.beginPath();c.moveTo(-33,0);c.lineTo(-16,0);c.stroke();
  c.fillStyle="#ffce6a";for(let k=-33;k<-17;k+=5)c.fillRect(k,-2.6,2,5.2);
  c.fillStyle="#faffff";c.fill(steel);c.strokeStyle="#17455e";c.lineWidth=1.25;c.stroke(steel);
  c.fillStyle="#49bfcb";c.fill(edge);
  c.fillStyle="#fbc55a";c.fill(guard);c.strokeStyle="#774220";c.lineWidth=1.25;c.stroke(guard);
  c.beginPath();c.arc(-15,0,3.1,0,tau);c.fillStyle="#087789";c.fill();c.strokeStyle="#fff7b2";c.stroke();
}
function swords(c:Paint,t:number,x:number,y:number,u:number,v:number,s:number){
  const dir=u<x?-1:1;
  for(const j of [-1,1,0]){
    const q=smooth((t-.16-(j+1)*.055)/.57), arc=(j*27-20)*s;
    const origin=x+dir*12*s, end=u-dir*6*s;
    const point=(p:number):Point=>[origin+(end-origin)*p,y+(v-y)*p+arc*Math.sin(Math.PI*p)-25*s*(1-p)];
    const [a,b]=point(q);
    c.save();c.globalAlpha*=smooth(t/.17)*(1-smooth((q-.88)/.12));
    const [tailX,tailY]=point(Math.max(0,q-.576));
    const mist=c.createLinearGradient(tailX-dir*32*s,tailY,a,b);
    mist.addColorStop(0,"#56dbe400");mist.addColorStop(.65,"#40cedfc4");mist.addColorStop(1,"#ffffff");
    c.beginPath();
    for(let k=0;k<=16;k++){
      const p=Math.max(0,q-(16-k)*.036);
      const [h,l]=point(p);c.lineTo(h-dir*(16-k)*2*s,l);
    }
    for(const [width,color] of [[10,"#2acfd829"],[4,mist],[1,"#eeffffb8"]] as const){
      c.lineWidth=width*s;c.strokeStyle=color;c.stroke();
    }
    c.translate(a,b);c.scale(dir,1);
    const angle=Math.atan2(v-y+25*s+Math.PI*arc*Math.cos(q*Math.PI),Math.max(65,Math.abs(end-origin)));
    c.rotate(angle*smooth(q*4)+j*.28*(1-q));
    const z=s*(j ? .68 : 1);c.scale(z,z);sword(c,t);c.restore();
  }
}
function lotus(c:Paint,t:number){
  // Từng tầng hé từ nụ rồi giữ dáng nở trước khi tan thành cánh rời.
  c.translate(0,20-7*smooth(t/.6));
  const size=.12+.88*smooth(t/.38);c.scale(size,size);
  const glow=c.createRadialGradient(0,-18,2,0,-18,57);
  glow.addColorStop(0,"#fff5bc");glow.addColorStop(1,"#ffa2bc00");
  c.fillStyle=glow;c.fillRect(-60,-78,120,120);
  c.strokeStyle="#ffd986";c.lineWidth=1.6;
  for(const r of [42,52]){
    c.beginPath();c.ellipse(0,0,r,8,0,0,tau);c.stroke();
  }
  for(let row=0;row<3;row++){
    const bloom=smooth((t-.09*row)/.53);
    const tint=c.createLinearGradient(0,0,0,-46);
    tint.addColorStop(0,row===2?"#ffd68d":"#ae285d");tint.addColorStop(.48,row===2?"#fff3d8":"#ff96b6");tint.addColorStop(.85,"#fff7ed");tint.addColorStop(1,"#ff719f");
    const n=3-row;
    for(let i=-n;i<=n;i++){
      c.save();c.translate(i*2*bloom,row*2);
      c.rotate(i/n*(.16+bloom*(1.45-row*.25)));
      c.scale(.45+.5*bloom,(1.12-row*.32)*(1-.13*Math.abs(i/n)));
      c.fillStyle=tint;c.fill(petal);c.strokeStyle="#af365b";c.lineWidth=1.25;c.stroke(petal);
      c.strokeStyle="#fff9e4cf";c.lineWidth=1;c.stroke(vein);c.restore();
    }
  }
  for(let i=0;i<9;i++){
    const f=smooth((t-.34-.04*i)/.53);
    if(!f)continue;
    c.save();c.translate((i%2?1:-1)*(18+34*f+6*Math.sin(i+7*f)),-f*(33+i*5));
    c.rotate(i+f*4);c.scale(.24*f,.21*f);c.fillStyle="#ffacc5";c.fill(petal);
    c.strokeStyle="#cc4974";c.lineWidth=2;c.stroke(petal);c.restore();
  }
}

// Các hiệu ứng đi theo vị trí người ra chiêu và mục tiêu trên màn hình.
function paint(c:Paint,kind:number,t:number,[x,y]:Point,[u,v]:Point,s:number) {
  const d=u<x?-1:1, wave=Math.sin(Math.PI*t), hit=Math.min(1,t/.72);
  c.save(); c.globalAlpha=Math.min(1,t*10,(1-t)*5);
  c.lineJoin="round";c.lineCap="round";
  // Pháp trận xoay dưới chân, các tia linh khí tỏa ra khi chiêu chạm đích.
  const ink=["#66ecff","#ff99cd","#ff5765","#ffba5b","#ad98ff","#ffdc76"][kind]!;
  c.save();c.translate(x,y+26*s);c.scale(s,s*.38);c.rotate(t*2);
  c.strokeStyle=ink;c.lineWidth=2;
  for(const radius of [23,30]){
    c.beginPath();c.arc(0,0,radius*wave,0,tau);c.stroke();
  }
  c.strokeStyle="#fff9cc";c.lineWidth=1.3;
  for(let i=0;i<8;i++){
    c.rotate(tau/8);c.beginPath();c.moveTo(18*wave,0);c.lineTo(27*wave,-4);c.lineTo(35*wave,0);c.lineTo(27*wave,4);c.closePath();c.stroke();
  }
  c.restore();
  if(kind!==1 && t>.64){
    const f=(t-.64)/.36;
    c.save();c.translate(u,v);c.scale(s,s);c.globalAlpha*=1-f;
    const halo=c.createRadialGradient(0,0,0,0,0,42);
    halo.addColorStop(0,"#fffdec");halo.addColorStop(.36,ink+"ab");halo.addColorStop(1,ink+"00");
    c.fillStyle=halo;c.fillRect(-42,-42,84,84);
    for(let i=0;i<13;i++){
      c.rotate(tau/13);c.fillStyle=i%2?ink:"#fffce6";
      const r=(32+i%4*9)*Math.sqrt(f);
      c.beginPath();c.moveTo(r*.56,0);c.lineTo(r,-1.7);c.lineTo(r+9,0);c.lineTo(r,1.7);c.fill();
    }
    c.restore();
  }
  if(kind===0){
    swords(c,t,x,y,u,v,s);
  }else if(kind===3){
    const img=beast("Hổ vằn"),h=55*Math.sin(Math.PI*hit)*s;
    c.save();c.translate(x+(u-x)*hit,y+(v-y)*hit-h);c.scale(s*d,s);c.rotate(-.35*Math.cos(Math.PI*hit));
    c.strokeStyle="#ffce51";c.lineWidth=2;
    for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(-24,i*8);c.quadraticCurveTo(-48,i*13+18,-72*wave,i*10+6);c.stroke();}
    if(img)c.drawImage(img,-43,-40,86,80);c.restore();
  }else{
    c.save();c.translate(u,v);c.scale(s*d,s);
    if(kind===1){
      lotus(c,t);
    }else if(kind===2){
      c.rotate(-2.7+5.2*smooth(hit));
      for(let j=3;j>=0;j--){
        c.rotate(.14);c.fillStyle=j?"#e6275155":"#a2153c";c.strokeStyle=j?"#fb477030":"#ffe2ae";c.lineWidth=1.6;
        c.beginPath();c.moveTo(-32,-20);c.quadraticCurveTo(12,-62,42,8);c.quadraticCurveTo(10,-24,-30,-7);c.closePath();c.fill();c.stroke();
      }
      c.fillStyle="#ffcc99";c.beginPath();c.moveTo(-30,-7);c.quadraticCurveTo(10,-24,42,8);c.quadraticCurveTo(10,-29,-30,-7);c.fill();
      c.strokeStyle="#41182b";c.lineWidth=4;c.beginPath();c.moveTo(-28,-19);c.lineTo(3,39);c.stroke();
      c.strokeStyle="#efb054";c.lineWidth=1.6;
      for(const t of [.1,.16,.22,.7,.76,.82,.97]){
        const x=-28+31*t,y=-19+58*t;
        c.beginPath();c.moveTo(x-2,y+1);c.lineTo(x+2,y-1);c.stroke();
      }
      c.beginPath();c.arc(-28,-19,4,0,tau);c.fillStyle="#cf1742";c.fill();c.stroke();
    }else if(kind===4){
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=9;i++)c.quadraticCurveTo(5*Math.sin(i+t*17),-i*13+7,18*Math.sin(i*5+t*24),-i*13);
      c.strokeStyle="#8157ffa8";c.lineWidth=8;c.stroke();c.strokeStyle="#fffaff";c.lineWidth=2;c.stroke();
    }else{
      c.rotate(t*2);c.fillStyle="#ffd65d42";c.strokeStyle="#ffdd74";c.lineWidth=2;
      for(const r of [29,35]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke();c.fill();}
      for(let j=0;j<8;j++){
        c.rotate(tau/8);c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(-14,-19,-6,-32,0,-38);
        c.bezierCurveTo(6,-32,14,-19,0,-9);c.stroke();c.fill();
      }
    }
    c.restore();
  }
  if(t>.66 && kind!==1){
    c.fillStyle="#fff6b3";
    for(let i=0;i<10;i++){const a=i*tau/10+t,r=(t-.66)*112*s;c.beginPath();c.arc(u+r*Math.cos(a),v+r*Math.sin(a),2*s,0,tau);c.fill();}
  }
  c.restore();
}

export class BattleFX {
  private active:{kind:number;from:Unit;to:Unit;start:number}[]=[];
  add(e:BattleEvent,clock:number){
    if(this.active.length>=14)return;
    const a=e.art;
    let kind:number;
    if(e.kind==="heal")kind=1;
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
      paint(c,f.kind,t,a,b,Math.max(.84,s));
    }
  }
}

export function rehearsal(d:HTMLDialogElement){
  const canvas=d.querySelector("canvas")!,ctx=canvas.getContext("2d")!;
  let kind=0,start=performance.now();
  const buttons=d.querySelectorAll<HTMLButtonElement>("[data-effect]");
  buttons.forEach((b,i)=>b.onclick=()=>{
    kind=i;start=performance.now();buttons.forEach((x,j)=>x.setAttribute("aria-pressed",String(i===j)));
  });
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
    ctx.fillStyle="#122c3a88";ctx.beginPath();ctx.ellipse(222,150,43,7,0,0,tau);ctx.fill();
    if(target){ctx.save();ctx.translate(265,70);ctx.scale(-1,1);ctx.drawImage(target,0,0,86,86);ctx.restore();}
    const t=((now-start)%1900)/duration(kind);
    if(t>=0 && t<1)paint(ctx,kind,t,[45,114],[210,117],1.15);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

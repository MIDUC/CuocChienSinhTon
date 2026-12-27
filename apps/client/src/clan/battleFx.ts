import {backdrop,warrior} from "./motion.js";
import type { BattleEvent, Unit } from "../../../server/src/clan/battle.js";
import { beast } from "./illustrations.js";

export const MOVES=["Phi kiếm","Liên hoa","Huyết liêm","Mãnh hổ vồ","Thiên lôi","Hộ pháp"];
type Point=[number,number];
type Paint=CanvasRenderingContext2D;
const tau=Math.PI*2;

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
  if(t>.53){
    const f=(t-.53)/.47;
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
    for(let j=-1;j<=1;j++){
      const a=Math.min(1,Math.max(0,(t-.07*(j+1))/.65)), arc=(j*30-18)*s;
      const blade=(q:number):Point=>[x+(u-x)*q,y+(v-y)*q+arc*Math.sin(Math.PI*q)];
      c.beginPath();
      for(let k=0;k<=8;k++)c.lineTo(...blade(Math.max(0,a-(8-k)*.035)));
      c.strokeStyle="#37ddff8a";c.lineWidth=5*s;c.stroke();
      c.save();c.translate(...blade(a));c.rotate(Math.atan2(v-y+Math.PI*arc*Math.cos(a*Math.PI),u-x));c.scale(s,s);
      c.fillStyle="#efffff";c.strokeStyle="#1585a8";c.lineWidth=1;c.beginPath();c.moveTo(17,0);c.lineTo(-6,-3);c.lineTo(-6,3);c.closePath();c.fill();c.stroke();
      c.fillStyle="#d49630";c.fillRect(-8,-6,3,12);c.fillRect(-15,-1,7,2);c.restore();
    }
  }else if(kind===3){
    const img=beast("Hổ vằn"),h=55*Math.sin(Math.PI*hit)*s;
    c.save();c.translate(x+(u-x)*hit,y+(v-y)*hit-h);c.scale(s*d,s);c.rotate(-.35*Math.cos(Math.PI*hit));
    c.strokeStyle="#ffce51";c.lineWidth=2;
    for(let i=-1;i<=1;i++){c.beginPath();c.moveTo(-24,i*8);c.lineTo(-70*wave,i*10);c.stroke();}
    if(img)c.drawImage(img,-43,-40,86,80);c.restore();
  }else{
    c.save();c.translate(u,v);c.scale(s*d,s);
    if(kind===1){
      c.translate(0,15); c.scale(wave**.5,wave**.5);
      for(let row=0;row<2;row++)for(let i=-3;i<=3;i++){
        c.save();c.rotate(i*(.16+t*.38));const height=row?26:43;
        c.fillStyle=row?"#fff0e0ee":"#f771a8ce";c.strokeStyle="#fff9b2";c.lineWidth=1;
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-15,-17,0,-height);c.quadraticCurveTo(15,-17,0,0);c.fill();c.stroke();c.restore();
      }
      c.fillStyle="#fff7a8";c.beginPath();c.ellipse(0,0,13,5,0,0,tau);c.fill();
    }else if(kind===2){
      c.rotate(-2.7+5.2*hit);
      for(let j=3;j>=0;j--){
        c.rotate(.14);c.fillStyle=j?"#e6275155":"#a2153c";c.strokeStyle=j?"#fb477030":"#ffe2ae";c.lineWidth=1.6;
        c.beginPath();c.moveTo(-32,-20);c.quadraticCurveTo(12,-62,42,8);c.quadraticCurveTo(10,-24,-30,-7);c.closePath();c.fill();c.stroke();
      }
      c.strokeStyle="#41182b";c.lineWidth=4;c.beginPath();c.moveTo(-28,-19);c.lineTo(3,39);c.stroke();
    }else if(kind===4){
      c.beginPath();c.moveTo(0,0);
      for(let i=1;i<=9;i++)c.lineTo(18*Math.sin(i*5+Math.floor(t*9)), -i*13);
      c.strokeStyle="#8157ffa8";c.lineWidth=8;c.stroke();c.strokeStyle="#fffaff";c.lineWidth=2;c.stroke();
    }else{
      c.rotate(t*2);c.fillStyle="#ffd65d42";c.strokeStyle="#ffdd74";c.lineWidth=2;
      for(const r of [29,35]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke();c.fill();}
      c.beginPath();for(let i=0;i<=6;i++)c.lineTo(29*Math.cos(i*tau/6),29*Math.sin(i*tau/6));c.stroke();
    }
    c.restore();
  }
  if(t>.56 || kind===1){
    c.fillStyle=kind===1?"#ffb6d9":"#fff6b3";
    for(let i=0;i<10;i++){const a=i*tau/10+t,r=(kind===1?t*40:(t-.56)*94)*s;c.beginPath();c.arc(u+r*Math.cos(a),v+r*Math.sin(a),2*s,0,tau);c.fill();}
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
      const f=this.active[i]!,t=(clock-f.start)/700;
      if(t>=1){this.active.splice(i,1);continue;}
      const a=spot(f.from),b=spot(f.to);a[1]-=25*s;b[1]-=24*s;
      paint(c,f.kind,t,a,b,s);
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
    warrior(ctx,0,now,false,1000,(now-start)%1500,1000,"#428991");ctx.restore();
    const target=beast("Gấu đen");
    ctx.fillStyle="#122c3a88";ctx.beginPath();ctx.ellipse(222,150,43,7,0,0,tau);ctx.fill();
    if(target){ctx.save();ctx.translate(265,70);ctx.scale(-1,1);ctx.drawImage(target,0,0,86,86);ctx.restore();}
    const t=((now-start)%1500)/1100;
    if(t>=0 && t<1)paint(ctx,kind,t,[45,114],[210,117],1.15);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

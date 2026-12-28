import {ARTS} from "../../../server/src/clan/catalog.js";
import {extra,stamp} from "./spirit.js";
type Point=[number,number];
type Paint=CanvasRenderingContext2D;
const tau=Math.PI*2;

const smooth=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t);};
export const duration=(kind:number)=>kind===1||kind===5?1410:kind===3?930:1170;
export const originals=["Phi kiếm","Liên hoa","Huyết liêm","Mãnh hổ vồ","Thiên lôi","Hộ pháp"];
export const additions=[...ARTS.values()].filter(a=>extra(a.id));
const rotate=new Set([2,202,204,226,238,240]);
const dash=new Set([0,3,205,206,207,213,216,217,218,225,227,228,233,237,239]);
const fall=new Set([4,201,203,214,222,223,230,231]);
const colors=["#1ab5bb","#ed779f","#cc2f47","#ed8d26","#894fce","#eab743"];
const paths=["#249996","#e79a30","#428ddb","#ae3056","#d49948","#48796b","#ec6921","#a071d4","#518e8a","#6d46cc"];
const artFor=(key:number)=>extra(key)?ARTS.get(key):undefined;
const colorOf=(key:number)=>colors[key]??paths[artFor(key)?.path??0]!;

function mist(c:Paint,x:number,y:number,t:number,s:number,color:string){
  const radius=(24+30*t)*s;
  const glow=c.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,"#fffce993");glow.addColorStop(.4,color+"60");glow.addColorStop(1,color+"00");
  c.fillStyle=glow;c.fillRect(x-radius,y-radius,2*radius,2*radius);
  stamp(c,7,x,y-16*t*s,radius*2.4,radius*1.8,t*1.4,.54);
  stamp(c,7,x,y-23*t*s,-radius*2,radius*1.7,-t,.40);
}

// Kiếm khí lướt theo đường cong. Khói tách khỏi mũi kiếm khi chạm đích.
export function paint(c:Paint,key:number,t:number,[x,y]:Point,[u,v]:Point,s:number,opacity=1){
  if(t<0||t>=1)return;
  const dir=u<x?-1:1, tone=colorOf(key);
  const q=smooth((t-.09)/.59),pulse=Math.sin(t*Math.PI);
  const fly=dash.has(key),drop=fall.has(key);
  const reach=fly?Math.hypot(u-x,v-y):0;
  const height=(key===3?56:Math.min(40,reach*.2+16))*s;
  const cx=fly?x+(u-x)*q:u;
  const cy=fly?y+(v-y)*q-height*Math.sin(q*Math.PI):drop?v-(1-q)*70*s:v;
  c.save();c.globalAlpha*=opacity*smooth(t/.14)*smooth((1-t)/.29);
  const angle=fly?Math.atan2(v-y-height*Math.PI*Math.cos(q*Math.PI),Math.max(95,Math.abs(u-x)))*dir:0;
  if(fly){
    for(let i=1;i<=3;i++){
      const k=Math.max(0,q-.085*i);
      stamp(c,key===0?6:7,x+(u-x)*k-dir*i*7*s,y+(v-y)*k-height*Math.sin(k*Math.PI),
        dir*(61+i*10)*s,(43+i*6)*s,angle,.42-i*.065);
    }
  }
  if(!fly&&!drop){
    stamp(c,5,u,v+24*s,96*s,30*s,0,.56*pulse);
  }
  mist(c,cx,cy,t,s,tone);
  const grow=smooth(t/.52);
  let w=fly?87:95,h=fly?87:95;
  let spin=angle;
  if(key===0){
    // Hai kiếm hộ tống tách dần rồi thu về hai bên chính kiếm.
    for(const j of [-1,1]){
      const a=angle*.42+j*dir*(.42-q*.88);
      stamp(c,0,cx-15*s*dir,cy+j*24*s*pulse,65*dir*s,65*s,a,.78*pulse);
    }
    w=h=101;
  }else if(key===1||key===232){
    // Nụ vươn trước, cánh xòe sau rồi tan dần thành sương.
    w=16+86*grow;h=40+55*smooth(t/.31);
    stamp(c,key,cx,cy+8*s,dir*w*s*.78,h*s*.84,-.13,.53);
  }else if(rotate.has(key)){
    spin=dir*(key===2?-1.56+3.1*q:t*2.6);
    if(key===2)stamp(c,8,cx,cy,dir*112*s,112*s,spin-.35,.85);
  }else if(key===4||key===222){
    w=68+8*Math.sin(t*49);h=122;
  }else if(!fly&&!drop){
    spin=key===5?t*1.35:.12*Math.sin(t*6);
    w=h=52+44*grow;
  }
  const flash=key===4||key===222 ? .84+.16*Math.sin(68*t):1;
  const z=s*(.68+.32*smooth(t/.22))*(1+.10*smooth((t-.65)/.35));
  stamp(c,key,cx,cy-(key===4||key===222?37*s:0),dir*w*z,h*z,spin,flash*.96);
  if(t>.51){
    const burst=(t-.51)/.49;
    mist(c,u,v,burst,s,tone);
    c.fillStyle=tone;
    for(let i=0;i<13;i++){
      const a=i*tau/13+burst*.6, r=(20+i%4*10)*s*Math.sqrt(burst);
      const px=u+Math.cos(a)*r,py=v+Math.sin(a)*r*.7-burst*17*s;
      c.beginPath();c.ellipse(px,py,(key===1?4:2)*s,s,a,0,tau);c.fill();
      c.fillStyle=i%2?"#fff8d6":tone;
    }
  }
  c.restore();
}

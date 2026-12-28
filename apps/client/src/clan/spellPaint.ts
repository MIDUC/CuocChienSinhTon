import {glow,lightning,fire,ink,bird,waves,frost,dragon} from "./flow.js";
import {ARTS} from "../../../server/src/clan/catalog.js";
import {extra,stamp} from "./spirit.js";
type Point=[number,number];
type Paint=CanvasRenderingContext2D;
const tau=Math.PI*2;

const smooth=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t);};
export const duration=(kind:number)=>kind===218||kind===237?1660:kind===208||kind===221?1460:kind===1||kind===5?1410:kind===3?930:1170;
// Mốc biểu diễn trúng đòn cho sân tập, không thay đổi thời gian giao chiến.
export function impact(key:number){
  if(key===218||key===237)return .76;
  if(key===208||key===221)return .26;
  if(key===211||key===4||key===222||key===201||key===220||key===240)return .36;
  return .65;
}
export const originals=["Phi kiếm","Liên hoa","Huyết liêm","Mãnh hổ vồ","Thiên lôi","Hộ pháp"];
export const additions=[...ARTS.values()].filter(a=>extra(a.id));
const rotate=new Set([2,202,204,226]);
const dash=new Set([0,3,205,206,213,217,225,227,228,233,238,239]);
const fall=new Set([203,214,223,230,231]);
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
export function paint(c:Paint,key:number,t:number,[x,y]:Point,[u,v]:Point,s:number,opacity=1,foot=25*s){
  if(t<0||t>=1)return;
  const dir=u<x?-1:1, tone=colorOf(key);
  const q=smooth((t-.09)/.59),pulse=Math.sin(t*Math.PI);
  const fly=dash.has(key),drop=fall.has(key);
  const reach=fly?Math.hypot(u-x,v-y):0;
  const height=(key===3?56:Math.min(40,reach*.2+16))*s;
  const cx=fly?x+(u-x)*q:u;
  const cy=fly?y+(v-y)*q-height*Math.sin(q*Math.PI):drop?v-(1-q)*70*s:v;
  c.save();c.globalAlpha*=opacity*smooth(t/.14)*smooth((1-t)/.29);
  // Tọa độ tại đích, trục dọc giữ hướng từ trời xuống đất ở cả hai phe.
  const ground=v+foot;
  if(key===4||key===222||key===201){
    if(key===201) stamp(c,201,u,v-37*s,49*s,49*s,-.25,1-smooth(t/.3));
    c.translate(u,ground);c.scale(s,s);
    lightning(c,t,-ground/s,key===201);
    c.restore();return;
  }
  if(key===208||key===221){
    if(key===221)stamp(c,221,x,y-15*s,dir*55*s,55*s,dir*t*1.7,1-smooth(t/.55));
    c.translate(u,ground);c.scale(s,s);fire(c,t,key===221);
    c.restore();return;
  }
  if(key===211){
    c.translate(u,v);c.scale(s*dir,s);ink(c,t);c.restore();return;
  }
  if(key===218||key===237){
    const f=Math.min(1,Math.max(0,(t-.035)/.79)),progress=f*(.65+.35*f);
    const cx=x+(u-x)*progress,cy=y+(v-y)*progress-s*(14+Math.sin(Math.PI*f)*26);
    stamp(c,7,cx-dir*41*s,cy+6*s,-dir*90*s,41*s,-dir*.16,.47);
    c.save();c.globalAlpha*=1-smooth((t-.76)/.17);
    c.translate(cx,cy);c.scale(dir*s*.91,s*.91);c.rotate(-.26*Math.cos(f*Math.PI));
    bird(c,t,key===237);c.restore();
    if(t>.73){
      const hit=(t-.73)/.27;
      mist(c,u,v,hit,s,key===218?"#ff541e":"#55b7cd");
      stamp(c,8,u,v,dir*s*(45+70*hit),s*(45+70*hit),dir*hit,1-hit);
    }
    c.restore();return;
  }
  if(key===210||key===215||key===216||key===224||key===235||key===236){
    const radial=key===215||key===224||key===235||key===236;
    c.translate(x,y);c.rotate(radial?0:Math.atan2(v-y,u-x));c.scale(s,s);
    waves(c,t,reach/s||Math.hypot(u-x,v-y)/s,tone,radial);
    if(key!==216)stamp(c,key,0,-20,63,63,key===224 ? .22*Math.sin(21*t):-.15,1);
    c.restore();return;
  }
  if(key===220||key===240){
    c.translate(u,ground);c.scale(s,s);
    if(key===240)stamp(c,key,0,-40,88,88,t*2.5,1-smooth(t/.65));
    frost(c,t);c.restore();return;
  }
  if(key===239){
    // Đàn bướm tách khỏi tay, đổi nhịp cánh và tụ quanh đối thủ.
    for(let i=0;i<14;i++){
      const f=smooth((t-.013*i)/.64),spread=Math.sin(f*2.3);
      c.save();
      c.translate(x+(u-x)*f+Math.cos(i*4+8*t)*spread*s*22,
        y+(v-y)*f+spread*s*(Math.sin(6*t+i*9)*31-17));
      c.scale(dir*s,s);c.rotate(Math.sin(i+6*t)*.68);
      glow(c,0,0,11,"#ca7cfd8c");
      const wing=1+Math.abs(Math.cos(t*36+i))*6;
      for(const side of [-1,1]){
        c.beginPath();c.ellipse(wing*.59*side,-2,wing*.68,5,side*.55,0,tau);
        c.ellipse(wing*.45*side,3,wing*.51,3,0,0,tau);
        c.fillStyle=i%2?"#924dcf":"#482668";c.fill();
        c.strokeStyle="#eca1ff";c.lineWidth=.7;c.stroke();
      }
      c.restore();
    }
    c.restore();return;
  }
  if(key===238){
    c.translate(cx,cy);c.scale(s*dir,s);dragon(c,t);c.restore();return;
  }
  if(key===207||key===227){
    if(key===227){
      c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));c.scale(s,s);
      const length=reach*q/s;
      for(let j=0;j<length;j+=6){
        c.beginPath();c.ellipse(j,0,4,j%12?1.5:3,0,0,tau);
        c.strokeStyle="#912326";c.lineWidth=1.6;c.stroke();
      }
      stamp(c,227,length-10,0,53,53,0,1);
    }else{
      c.translate(u,v);c.scale(dir*s,s);
      const reveal=smooth((t-.13)/.32);
      c.save();c.beginPath();c.rect(-52,-52,104*reveal,104);c.clip();
      stamp(c,207,0,0,100,100,0,1);c.restore();
    }
    c.restore();return;
  }
  if(key===1||key===232||key===212){
    c.translate(u,v+16*s);c.scale(dir*s,s);
    const open=smooth(t/.56),leaves=key===212;
    stamp(c,5,0,7,96*open,21*open,0,.7);
    stamp(c,key,0,-23*open,15+85*open,95*smooth(t/.41),0,1);
    for(let i=0;i<19;i++){
      const f=(t-.32-i%5*.057)/.65;
      if(f<0||f>1)continue;
      c.beginPath();
      c.ellipse(Math.cos(i*4)*f*59+Math.sin(i+t*12)*7,-19-39*Math.sin(f*2.6)+16*Math.sin(i*5)*f,4,1.75,i+f*5,0,tau);
      c.fillStyle=leaves?"#d64021":i%2?"#e95488":"#ffbdba";c.fill();
    }
    c.restore();return;
  }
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
  if(key===206){
    for(let j=-1;j<=1;j++){
      const k=smooth((t-.08-(j+1)*.07)/.53),z=Math.sin(k*Math.PI);
      const px=x+(u-x)*k,py=y+(v-y)*k+z*(j*24-22)*s;
      const a=dir*Math.atan2(v-y+Math.cos(k*Math.PI)*Math.PI*(j*24-22)*s,Math.max(90,reach));
      stamp(c,6,px-dir*23*s,py,dir*70*s,34*s,a,.52);
      stamp(c,205,px,py,dir*68*s,68*s,a,1-smooth((k-.94)/.06));
    }
    if(t>.55)stamp(c,8,u,v,dir*86*s,76*s,dir*(t-.65)*3,pulse);
    c.restore();return;
  }
  if(key===0){
    // Hai kiếm hộ tống tách dần rồi thu về hai bên chính kiếm.
    for(const j of [-1,1]){
      const a=angle*.42+j*dir*(.42-q*.88);
      stamp(c,0,cx-15*s*dir,cy+j*24*s*pulse,65*dir*s,65*s,a,.78*pulse);
    }
    w=h=101;
  }else if(key===3||key===217){
    // Thu mình lấy đà, duỗi chân giữa cú vồ và hạ thấp vai khi tiếp đất.
    const land=Math.exp(-(((t-.71)*13)**2)), leap=Math.sin(q*Math.PI);
    w=80+leap*13+land*7;h=78+leap*5-land*16;
    stamp(c,7,x,y+19*s,73*s,30*s,0,.6*pulse);
    if(t>.62)stamp(c,7,u,ground,115*s,32*s,0,pulse);
  }else if(rotate.has(key)){
    spin=dir*(key===2?-1.56+3.1*q:t*2.6);
    if(key===2)stamp(c,8,cx,cy,dir*112*s,112*s,spin-.35,.85);
  }else if(!fly&&!drop){
    spin=key===5?t*1.35:.12*Math.sin(t*6);
    w=h=52+44*grow;
  }

  if(drop&&t>.57){
    const f=smooth((t-.57)/.43);
    stamp(c,7,u,ground,s*(40+110*f),s*(18+16*f),0,1-f);
    c.save();c.translate(u,ground);c.scale(s,s);c.globalAlpha*=1-f;
    c.beginPath();c.ellipse(0,0,52*f,12*f,0,0,tau);c.strokeStyle="#ffdc8b";c.lineWidth=2;c.stroke();
    c.restore();
  }
  const z=s*(.68+.32*smooth(t/.22))*(1+.10*smooth((t-.65)/.35));
  stamp(c,key,cx,cy,dir*w*z,h*z,spin,.96);
  if(t>.51){
    const burst=(t-.51)/.49;
    mist(c,u,v,burst,s,tone);
    c.fillStyle=tone;
    for(let i=0;i<13;i++){
      const a=i*tau/13+burst*.6, r=(20+i%4*10)*s*Math.sqrt(burst);
      const px=u+Math.cos(a)*r,py=v+Math.sin(a)*r*.7-burst*17*s;
      c.beginPath();c.ellipse(px,py,2*s,s,a,0,tau);c.fill();
      c.fillStyle=i%2?"#fff8d6":tone;
    }
  }
  c.restore();
}

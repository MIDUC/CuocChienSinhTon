import {fan,moon,specter,inkHit} from "./spellFlight.js";
import {charge,aftermath} from "./spellQi.js";
import {glow,lightning,fire,ink,bird,waves,frost,dragon} from "./flow.js";
import {ARTS} from "../../../server/src/clan/catalog.js";
import {extra,stamp} from "./spirit.js";
type Point=[number,number];
type Paint=CanvasRenderingContext2D;
const tau=Math.PI*2;

const smooth=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t);};
export const duration=(kind:number)=>kind===218||kind===237?1660:kind===208||kind===221?1460:kind===1||kind===5?1410:kind===3?1510:1170;
// Mốc biểu diễn trúng đòn cho sân tập, không thay đổi thời gian giao chiến.
export function impact(key:number){
  if(key===218||key===237)return .76;
  if(key===208||key===221)return .26;
  if(key===211||key===4||key===222||key===201||key===220||key===240)return .36;
  return .65;
}
export const originals=["Phi kiếm","Liên hoa","Huyết liêm","Mãnh hổ vồ","Thiên lôi","Hộ pháp"];
export const additions=[...ARTS.values()].filter(a=>extra(a.id));
const rotate=new Set([2,202,204]);
const dash=new Set([3,205,206,217,227,233,238,239]);
const fall=new Set([214,223,230,231]);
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

// Sân tập và trận thật dùng chung nhịp tụ khí, thi triển và dư âm.
const accents=new Map<number,string>([
  [226,"#a1b6dc"],[228,"#612a53"],[4,"#70baff"],[201,"#ffc552"],[222,"#af8eff"],[208,"#a95bfa"],[218,"#ff7526"],
  [220,"#73c8ff"],[221,"#ff731e"],[225,"#ff5520"],[238,"#0fbbb1"],[240,"#72ceff"],
  [211,"#302535"],[213,"#6e99ff"],[207,"#bc324b"],[212,"#ed733e"],[232,"#fe829f"],
]);
export function paint(c:Paint,key:number,t:number,from:Point,to:Point,s:number,opacity=1,foot=25*s){
  if(t<0||t>=1)return;
  const dir=to[0]<from[0]?-1:1,tone=accents.get(key)??colorOf(key);
  const brush=key===3||key===210||key===226||key===228;
  const hit=impact(key),windup=Math.min(.27,hit*.74);
  if(t<windup&&key!==211){
    c.save();c.translate(from[0]+dir*s*14,from[1]);c.scale(dir*s,s);
    c.globalAlpha*=opacity*smooth(t/.06)*smooth((windup-t)/.11);
    if(brush)stamp(c,326,0,0,47,47,8*t,.42);
    else charge(c,t/windup,tone);
    c.restore();
  }
  release(c,key,t,from,to,s,opacity,foot);
  if(t>=hit&&key!==211){
    const type=artFor(key)?.type;
    const support=key===1||key===5||type==="buff"||type==="heal";
    c.save();c.translate(...to);c.scale(dir*s,s);
    c.globalAlpha*=opacity*smooth((1-t)/.17);
    if(brush)inkHit(c,key,(t-hit)/(1-hit));
    else aftermath(c,key,(t-hit)/(1-hit),tone,support,foot/s);
    c.restore();
  }
}

function release(c:Paint,key:number,t:number,[x,y]:Point,[u,v]:Point,s:number,opacity=1,foot=25*s){
  if(t<0||t>=1)return;
  const dir=u<x?-1:1, tone=colorOf(key);
  const q=smooth((t-.09)/.59),pulse=Math.sin(t*Math.PI);
  const fly=dash.has(key),drop=fall.has(key);
  const reach=fly?Math.hypot(u-x,v-y):0;
  const height=(key===3?56:Math.min(40,reach*.2+16))*s;
  const cx=fly?x+(u-x)*q:u;
  const cy=fly?y+(v-y)*q-height*Math.sin(q*Math.PI):drop?v-(1-q)*70*s:v;
  c.save();c.globalAlpha*=opacity*smooth(t/.14)*smooth((1-t)/.29);
  if(key===210||key===226||key===228){
    c.translate(x,y);c.scale(dir*s,s);
    c.rotate(Math.atan2(v-y,Math.abs(u-x)));
    const draw=key===210?fan:key===226?moon:specter;
    draw(c,t,Math.hypot(u-x,v-y)/s);
    c.restore();return;
  }
  // Xoay cả hệ trục theo đường nối hai người, kể cả khi bắn chéo hoặc từ phải qua trái.
  if(key===0||key===203||key===213||key===225){
    c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));c.scale(s,s);
    const len=Math.hypot(u-x,v-y)/s;
    // Đầu vũ khí đến đích đúng nhịp, kể cả ở cự ly gần.
    const size=Math.min(96,len*1.6),head=(len-size*.39)*smooth((t-.09)/.56);
    const hit=smooth((t-.65)/.31),tail=Math.min(head,105)*(1-hit);
    const color=key===203?"#ffbd35":key===213?"#629dff":key===225?"#ff4a14":"#5beace";
    const trail=c.createLinearGradient(head-tail-1,0,head,0);
    trail.addColorStop(0,color+"00");trail.addColorStop(.7,color+"85");trail.addColorStop(1,"#fffede");
    c.fillStyle=trail;
    c.beginPath();c.moveTo(head-tail,0);c.lineTo(head,-8);c.lineTo(head,8);c.fill();
    for(let i=0;i<3;i++){
      const f=(i/3+t*2)%1;
      stamp(c,key===213?317:7,head-tail*f,0,tail,24+14*f,0,.6*(1-f));
    }
    glow(c,head,0,37,color+"ba");
    if(key===0)for(const side of [-1,1])stamp(c,0,head-size*.18,side*size*.16,size*.65,size*.65,0,.83*(1-hit));
    stamp(c,key,head,0,size,size,key===203?Math.PI/2:0,1-hit);
    if(key===213){
      // Hồ quang bám quanh nắm đấm và giật ngược theo luồng khí.
      c.save();c.translate(head,0);c.scale(size/96,size/96);c.globalAlpha*=1-hit;
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(39,0);
        for(let j=1;j<=18;j++){
          const d=j/18,arc=Math.sin(d*Math.PI)**.45;
          const phase=Math.floor(t*32)*5+side;
          const jitter=4*Math.cos(j*j*1.3+phase)+2*Math.sin(5*j+phase);
          const px=39-5*j,py=side*arc*(14+4*Math.cos(13*d)+jitter);
          if(j===7||j===14)c.moveTo(px,py);else c.lineTo(px,py);
          if(j%6===3){c.lineTo(px-4,py+side*4);c.lineTo(px-11,py+side*5+jitter);c.moveTo(px,py);}
        }
        c.strokeStyle="#4765f879";c.lineWidth=2.4;c.stroke();
        c.strokeStyle="#efffff";c.lineWidth=.65;c.stroke();
      }
      c.restore();
    }
    if(t>.65){
      stamp(c,8,len,0,50+75*hit,55+55*hit,hit,.9*(1-hit));
      mist(c,len,0,hit,1,color);
    }
    c.restore();return;
  }
  const ground=v+foot;
  if(key===4||key===222||key===201){
    if(key===201) stamp(c,201,u,v-37*s,49*s,49*s,-.25,1-smooth(t/.3));
    c.translate(u,ground);c.scale(s,s);
    lightning(c,t,-ground/s,key);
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
  if(key===215||key===216||key===224||key===235||key===236){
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
    c.translate(cx-dir*q*Math.min(34*s,reach*.3),cy);c.scale(s*dir,s);dragon(c,t);
    if(t>.62)mist(c,u,v,(t-.62)/.38,s,"#32bfbb");c.restore();return;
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
      stamp(c,key===3?324:7,x+(u-x)*k-dir*i*7*s,y+(v-y)*k-height*Math.sin(k*Math.PI),
        dir*(61+i*10)*s,(43+i*6)*s,angle,.42-i*.065);
    }
  }
  if(!fly&&!drop){
    stamp(c,5,u,v+24*s,96*s,30*s,0,.56*pulse);
  }
  if(key!==3)mist(c,cx,cy,t,s,tone);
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
  if(key===3||key===217){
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
  stamp(c,key===3?320:key,cx,cy,dir*w*z,h*z,spin,key===3?.96*(1-smooth((t-.63)/.2)):.96);
  c.restore();
}

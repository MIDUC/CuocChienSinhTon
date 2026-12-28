import {glow} from "./flow.js";
import {spirit,stamp} from "./spirit.js";

type C=CanvasRenderingContext2D;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const p=clamp(x);return p*p*(3-2*p);};
let smoke:HTMLCanvasElement|undefined;

// Nhuộm khói một lần, giữ các sợi mảnh và độ trong của hình gốc.
function shadow(c:C,x:number,y:number,width:number,height:number,a:number,opacity:number){
  if(!smoke){
    const src=spirit(7);if(!src)return;
    smoke=document.createElement("canvas");smoke.width=smoke.height=192;
    const ctx=smoke.getContext("2d")!;
    ctx.drawImage(src,0,0,192,192);ctx.globalCompositeOperation="source-in";
    ctx.fillStyle="#100f1e";ctx.fillRect(0,0,192,192);
  }
  c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=opacity;
  c.drawImage(smoke,-width/2,-height/2,width,height);c.restore();
}

// Tọa độ trong hệ trục hướng từ tay người niệm chiêu tới đích.
export function fan(c:C,t:number,len:number){
  const p=clamp((t-.08)/.57),fade=ease((t-.65)/.28);
  const x=len*p*(.76+.24*p),a=t*23;
  c.globalAlpha*=1-fade;
  for(let i=0;i<4;i++){
    const f=(i*.25+t*2)%1;
    stamp(c,7,x*(1-.55*f),Math.sin(a-i)*6,78,30,.18*Math.cos(a+i),.54*(1-f));
  }
  c.translate(x,0);
  for(let j=0;j<3;j++){
    const start=a+2.094*j,r=30+4*Math.sin(13*t+j);
    c.beginPath();c.arc(0,0,r,start,start+1.38);
    c.strokeStyle="#bc771256";c.lineWidth=3;c.stroke();
    c.strokeStyle="#fff7c8";c.lineWidth=1;c.stroke();
  }
  stamp(c,210,0,0,71,71,a-.65,.99);
}

// Kiếm quét một lần tại tay. Chỉ phần kiếm khí tách ra và bay tiếp.
export function moon(c:C,t:number,len:number){
  const cut=ease((t-.05)/.21),p=clamp((t-.2)/.45),fade=ease((t-.65)/.26);
  if(t<.39){
    c.save();c.translate(12,0);c.rotate(-1.32+cut*2.32);
    stamp(c,0,24,0,78,78,0,1-ease((t-.23)/.16));c.restore();
  }
  const start=Math.min(32,len*.38);
  const x=start+(len-start)*p+fade*16;
  const size=ease((t-.13)/.15);
  if(!size)return;
  c.globalAlpha*=size*(1-fade);
  for(let i=0;i<7;i++){
    const f=i/7,dx=Math.min(82,x)*f;
    shadow(c,x-14-dx,9*Math.sin(14*t+i),62+30*f,78-46*f,.22*Math.sin(i+9*t),.46*(1-f));
  }
  c.translate(x,0);c.rotate(-.29);c.scale(size*.91,size*.91);
  glow(c,-8,0,43,"#b0d5ff76");
  const moonlight=c.createLinearGradient(0,-44,0,44);
  moonlight.addColorStop(0,"#f6faff30");moonlight.addColorStop(.49,"#effbffe6");moonlight.addColorStop(1,"#a7cbff4d");
  c.beginPath();c.moveTo(-33,-44);c.bezierCurveTo(11,-29,11,30,-33,44);
  c.bezierCurveTo(-4,20,-5,-20,-33,-44);
  c.fillStyle=moonlight;c.fill();
  c.beginPath();c.moveTo(-33,-44);c.bezierCurveTo(11,-29,11,30,-33,44);
  c.lineWidth=4;c.strokeStyle="#b4dbff65";c.stroke();
  c.lineWidth=1.2;c.strokeStyle="#ffffff";c.stroke();
}

// Các đường viền cố định được dùng lại giữa các khung hình.
const contours=new Map<string,Path2D>();
function shape(c:C,path:string,fill:string){
  let outline=contours.get(path);
  if(!outline){outline=new Path2D(path);contours.set(path,outline);}
  c.fillStyle=fill;c.fill(outline);
}

// Hai nửa mặt nạ hiện trong khói, hàm mở dần khi lao đến mục tiêu.
export function specter(c:C,t:number,len:number){
  const p=clamp((t-.075)/.575),fade=ease((t-.65)/.27);
  c.translate(len*p,0);c.globalAlpha*=1-fade;
  for(let i=0;i<8;i++){
    const f=i/8;
    shadow(c,-f*Math.min(88,len*p),Math.sin(16*t+i)*7,91,92-54*f,Math.sin(i+6*t),.52*(1-f));
  }
  const k=.72+.32*p+.26*fade;
  c.scale(k,k);c.globalAlpha*=.59;
  const shade=c.createRadialGradient(0,1,3,0,1,34);
  shade.addColorStop(0,"#130d1f");shade.addColorStop(.65,"#302136");shade.addColorStop(1,"#25172c00");
  c.fillStyle=shade;c.fillRect(-34,-34,68,68);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,"M5 -17 Q23 -21 24 -37 Q28 -13 13 -8 Z","#1d1126");
    shape(c,"M9 -16 Q21 -21 24 -31 Q21 -17 9 -14 Z","#976986");
    shape(c,"M0 -23 Q13 -24 20 -11 L17 -1 L24 -7 Q20 10 11 12 L8 7 L0 5Z","#362038");
    shape(c,"M0 -19 L3 -13 L0 -7Z","#a46272");
    shape(c,"M0 -15 L6 -20 Q21 -16 15 -10 L4 -5Z","#65445c");
    shape(c,"M1 0 L5 -6 L18 -10 L12 1 L5 3Z","#0c0813");
    glow(c,9,-3,11,"#ff2635cf");
    shape(c,"M3 -2 Q10 -2 15 -7 Q12 1 3 -2Z","#ffb99c");
    shape(c,"M6 5 L16 1 L12 9 L9 6Z","#906375");
    shape(c,"M5 8 L11 8 L8 17Z","#c7af9f");
    c.translate(0,p*5);
    shape(c,"M0 24 L10 20 L14 10 L12 23 L0 30Z","#694359");
    shape(c,"M3 23 L6 17 L7 22Z","#c7af9f");
    c.restore();
  }
  shadow(c,0,15,64,50,t*3,.48);
  shadow(c,-10,2,86,60,-t*4,.32);
}

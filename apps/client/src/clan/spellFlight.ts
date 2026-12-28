import {stamp} from "./spirit.js";

type C=CanvasRenderingContext2D;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const p=clamp(x);return p*p*(3-2*p);};

// Từng vệt mực kéo dài, nhạt dần và tách sợi phía sau vật bay.
function trail(c:C,t:number,length:number,depth:number){
  for(let i=0;i<3;i++){
    const f=(t*2+i/3)%1,w=Math.min(length,95)*(1+f*.38);
    stamp(c,324,-w*.47,5*Math.sin(t*12+i*3),w,depth*(1-f*.45),
      Math.sin(f*6+i)*.14,.62*Math.sin(f*Math.PI));
  }
}

export function fan(c:C,t:number,len:number){
  const p=clamp((t-.08)/.57),fade=ease((t-.65)/.28);
  const x=len*p*(.76+.24*p),a=t*23;
  c.globalAlpha*=1-fade;
  c.translate(x,0);
  trail(c,t,x,36);
  stamp(c,326,0,0,78,78,a*.73,.38);
  stamp(c,321,0,0,62,62,a-.65,1);
}

// Kiếm dừng ở tay, lưỡi trăng tách khỏi đường quét theo hướng mũi kiếm.
export function moon(c:C,t:number,len:number){
  const cut=ease((t-.05)/.21),p=clamp((t-.2)/.45),fade=ease((t-.65)/.26);
  if(t<.39){
    c.save();c.translate(12,0);c.rotate(-1.32+cut*2.32);
    stamp(c,325,24,1,67,67,0,1-ease((t-.23)/.16));c.restore();
  }
  const start=Math.min(32,len*.38);
  const x=start+(len-start)*p+fade*16;
  const size=ease((t-.13)/.15);
  if(!size)return;
  c.globalAlpha*=size*(1-fade);
  c.translate(x,0);c.rotate(-.21);c.scale(size,size);
  trail(c,t,x,78);
  stamp(c,323,-20,0,76,80,0,.89);
}

export function specter(c:C,t:number,len:number){
  const p=clamp((t-.075)/.575),fade=ease((t-.65)/.27);
  c.translate((len-Math.min(len*.3,21))*p,0);
  c.globalAlpha*=1-fade;
  const k=.72+.32*p+.26*fade;
  c.scale(k,k);
  trail(c,t,len*p,75);
  stamp(c,328,0,0,80,74,t*.8,.24);
  stamp(c,322,0,0,86,86,0,.76);
}

// Mực thấm từ điểm chạm. Các giọt nhỏ văng xa hơn mảng màu chính.
export function inkHit(c:C,key:number,t:number){
  const spread=Math.sqrt(t),r=25+60*spread;
  c.globalAlpha*=1-t;
  stamp(c,328,0,0,r,r*.84,.17*key,key===228?.82:.43);
  if(key===3)stamp(c,327,0,0,58+20*t,62+20*t,0,.95);
  if(key===210)stamp(c,326,0,0,r*1.35,r*1.35,t*3,.48);
  for(let i=0;i<15;i++){
    const a=i*2.4+key,d=spread*(20+i%5*11);
    c.beginPath();c.ellipse(Math.cos(a)*d,Math.sin(a)*d*.68+t*t*17,
      (1-t)*(1+i%3),.55+i%2*.39,a,0,Math.PI*2);
    c.fillStyle=i%5===0?"#982f1e":"#28201ded";c.fill();
  }
}

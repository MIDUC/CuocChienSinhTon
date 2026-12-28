import {glow} from "./flow.js";
import {stamp} from "./spirit.js";

type C=CanvasRenderingContext2D;
const tau=2*Math.PI;
const dust=Array.from({length:32},(_,i)=>{
  const n=(j:number)=>Math.abs(Math.sin((i+1)*27.4+j*7.9)*739.71)%1;
  return {a:n(1)*tau,r:n(2),delay:n(3),speed:n(4)};
});

// Các hạt đi từ ngoài vào lòng bàn tay, để lại một vệt mảnh cong theo chiều xoáy.
export function charge(c:C,t:number,color:string){
  const alpha=c.globalAlpha;
  glow(c,0,0,12+21*Math.sin(t*Math.PI),color+"ac");
  stamp(c,7,0,0,70-36*t,43-24*t,t*3,.49);
  for(let i=0;i<16;i++){
    const d=dust[i]!,p=(t-.27*d.delay)*1.38;
    if(p<0||p>=1)continue;
    const r=18+d.r*36;
    c.globalAlpha=alpha*Math.sin(p*Math.PI);
    c.beginPath();
    for(let j=0;j<=5;j++){
      const f=p*(.73+j*.054),a=d.a+f*(1+d.speed*1.5);
      c.lineTo(Math.cos(a)*r*(1-f),Math.sin(a)*r*(1-f)*.76);
    }
    c.strokeStyle=color+"96";c.lineWidth=1.75;c.stroke();
    c.strokeStyle="#fffbe6";c.lineWidth=.6;c.stroke();
  }
  c.globalAlpha=alpha;glow(c,0,0,11*t,"#fffde7");
}

const blades=new Set([0,2,205,206,225,226,233]);
const beasts=new Set([3,207,217]);
const embers=new Set([208,218,221]);
const cold=new Set([220,240]);
const heavy=new Set([203,213,214,223,230,231,236]);
const thunder=new Set([4,201,222]);
const dark=new Set([211,219,227,228]);

// Gốc nằm tại điểm trúng đòn. Vệt chém, đá văng, tàn lửa và khí trị liệu có quán tính riêng.
export function aftermath(c:C,key:number,t:number,color:string,heal:boolean,foot:number){
  const alpha=c.globalAlpha;
  const electric=thunder.has(key),stone=heavy.has(key),slash=blades.has(key)||beasts.has(key);
  const fire=embers.has(key),ice=cold.has(key),ink=dark.has(key);
  if(electric||stone||fire||ice)c.translate(0,foot);
  if(!electric){
    const flash=Math.exp(-t*9);
    glow(c,0,0,35+20*flash,color+"79");
    glow(c,0,0,33*flash,ink?"#211729df":"#ffffeee9");
    if(!heal&&!fire&&!ice){
      for(const j of [-1,1]){
        stamp(c,7,28*j*t,-t*17,j*(29+64*t),19+43*t,j*t*.5,.68*(1-t));
      }
    }
  }
  if(slash){
    const count=beasts.has(key)?3:1;
    c.save();c.rotate(key===226?-.24:beasts.has(key)?.81:-.74);
    c.globalAlpha*=Math.exp(-t*5);
    for(let j=0;j<count;j++){
      const y=(j-(count-1)/2)*8,r=29+45*Math.sqrt(t);
      c.beginPath();c.moveTo(-r,y+4);c.quadraticCurveTo(0,y-7,r,y-3);
      c.quadraticCurveTo(0,y+2,-r,y+4);
      c.fillStyle=color;c.fill();c.strokeStyle="#fff9d3";c.lineWidth=.8;c.stroke();
    }
    c.restore();
  }
  if(heal){
    c.save();c.globalAlpha*=1-t;
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let k=0;k<=22;k++){
        const a=(j/3+t+k/52)*tau;
        c.lineTo(Math.cos(a)*(23+13*t),foot-52*t-k*.68+Math.sin(a)*8);
      }
      c.strokeStyle=color+"83";c.lineWidth=3;c.stroke();
      c.strokeStyle="#ffffdc";c.lineWidth=.76;c.stroke();
    }
    c.restore();
  }
  for(let i=0;i<(electric||fire||stone?24:16);i++){
    const d=dust[i]!,p=(t-.16*d.delay)*(1.04+d.speed*.61);
    if(p<=0||p>=1)continue;
    const u=1-(1-p)**3;
    let x=Math.cos(d.a)*(19+47*d.r)*u,y=Math.sin(d.a)*(10+38*d.speed)*u;
    if(heal||fire){
      x=(d.r-.5)*60+Math.sin(p*7+d.a)*6;y=(heal?foot:0)-p*(40+54*d.speed);
    }else if(stone||electric||ice){
      y=-4*p*(1-p)*(10+46*d.speed);
    }else y+=p*p*14;
    c.globalAlpha=alpha*(1-p);
    const hue=ink?"#171731":stone&&i%3===0?"#614735":i%3?color:"#fffad8";
    c.beginPath();
    if(ice||ink||stone){
      const r=(1+d.r*2.6)*(1-p),a=d.a+p*6;
      c.moveTo(x+r*Math.cos(a),y+r*Math.sin(a));
      c.lineTo(x-r*Math.sin(a),y+r*Math.cos(a));
      c.lineTo(x-r*1.7*Math.cos(a),y-r*1.7*Math.sin(a));
      c.fillStyle=hue;c.fill();
    }else{
      c.moveTo(x,y);
      c.lineTo(x-(heal||fire?0:Math.cos(d.a)*7*(1-p)),y+(heal||fire?6:electric?5-10*p:-Math.sin(d.a)*6));
      c.strokeStyle=hue;c.lineWidth=1.6-p;c.stroke();
    }
  }
}

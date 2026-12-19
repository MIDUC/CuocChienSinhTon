import type { Shape } from "@gameque/shared";
import { type P } from "./rig.js";
import { bodyContour } from "./anatomy.js";
import type { SvgOptions } from "./svg.js";

export const f = (n:number) => Math.round(n*10)/10;
export const pt = ([x,y]:P) => f(x)+" "+f(y);
export const path = (d:string,fill:string,stroke?:string,w?:number) =>
  `<path fill="${fill}"${stroke?` stroke="${stroke}"`:""}${w?` stroke-width="${w}"`:""} d="${d}"/>`;
export const tint = (d:string,color:string) => path(d,color,"none");
export const line = (d:string,color:string,w=1) => path(d,"none",color,w);
export const oval = (x:number,y:number,a:number,b=a) =>
  `M${f(x-a)} ${f(y)}a${f(a)} ${f(b)} 0 1 0 ${f(2*a)} 0a${f(a)} ${f(b)} 0 1 0 ${f(-2*a)} 0Z`;
export const group = (at:P,k:number,body:string,turn=0) =>
  `<g transform="translate(${pt(at)})${turn?` rotate(${f(turn)})`:""} scale(${Math.round(k*100)/100})">${body}</g>`;

// Một đường bao liền qua các khớp. Làm tròn tọa độ ở bước xuất để giảm kích thước SVG.
export function contour(points:P[],widths:number[]){
  return bodyContour(points,widths).replace(/-?\d+\.\d+/g,n=>String(f(Number(n)))).replaceAll(" Q","Q");
}

export function shape(s:Shape){
  if("p" in s){
    const d=s.p.join(" ");
    return s.t==="curve" ? "M"+s.p.slice(0,2).join(" ")+"Q"+s.p.slice(2).join(" ") : "M"+d+(s.t==="poly"&&s.closed?"Z":"");
  }
  if(s.t==="arc"){
    const at=(a:number)=>pt([s.c[0]+s.r*Math.cos(a*Math.PI/180),s.c[1]+s.r*Math.sin(a*Math.PI/180)]);
    return `M${at(s.a0)}A${s.r} ${s.r} 0 ${Math.abs(s.a1-s.a0)>180?1:0} 1 ${at(s.a1)}`;
  }
  return s.t==="circle"?oval(...s.c,s.r):oval(...s.c,s.rx,s.ry);
}

export function frameSvg(opt:SvgOptions,points:P[],k:number,ink:string,thick:number,defs:string,
    layers:string[],extras:{at:number;art:string;priority:number}[],illustrated=false){
  const size=opt.size??200,low=opt.detail==="low",high=!opt.detail||opt.detail==="high";
  const xs=points.map(q=>q[0]),ys=points.map(q=>q[1]);
  const left=Math.min(...xs)-5,right=Math.max(...xs)+5,top=Math.min(...ys)-6,end=Math.max(...ys)+5;
  const height=opt.portrait?Math.max(end-top,(right-left)/.86):Math.max(138,138/k,-top+10,Math.max(-left,right)/.43);
  const box=[opt.portrait?(left+right)/2-height*.43:-height*.43,opt.portrait?(top+end-height)/2:10-height,height*.86,height].map(f).join(" ");
  const start=`<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="${box}" width="${f(size*.86)}" height="${size}" stroke="${ink}" stroke-width="${thick}" stroke-linejoin="round" stroke-linecap="round">${defs}`;
  // Đặt chỗ trước cho hình chính và trang bị. Mỗi cụm chi tiết được giữ nguyên vẹn.
  const core=start+layers.join("")+"</svg>";
  const budget=illustrated?(low?7000:high?32000:14000):(low?6000:high?30000:12000);
  let bytes=budget-core.length;
  let slots=low?(illustrated?50:40)-(core.match(/<[a-z]/g)?.length??0):Infinity;
  for(const e of extras.sort((a,b)=>b.priority-a.priority)){
    const count=e.art.match(/<[a-z]/g)?.length??0;
    if(bytes<e.art.length||slots<count)continue;
    layers[e.at]=e.art;bytes-=e.art.length;slots-=count;
  }
  return start+layers.join("")+"</svg>";
}

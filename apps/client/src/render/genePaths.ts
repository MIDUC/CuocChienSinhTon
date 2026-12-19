import type { ComposedVisual, Joint, Shape } from "@gameque/shared";
import { rot, shadeHex, type Rig, type P } from "./rig.js";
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

function shape(s:Shape){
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

/** Dùng chung cách gắn trang bị, nét gene và lớp xa cho hai kiểu hình. */
export function geneLayers(v:ComposedVisual,r:Rig,rad:number,base:string,ink:string,thick:number,low:boolean,points:P[],layers:string[]){
  const {j,colors:c}=r;
  const add=(s:string)=>layers.push(s);
  // Tính độ trượt của vũ khí chống đất từ tất cả các mảnh, kể cả mũi giáo.
  const weapon=(p:ComposedVisual["parts"][number])=>p.gene===r.weapon.code&&p.follow;
  const angle=(p:ComposedVisual["parts"][number])=>(p.follow?r.jointRot[p.anchor]??0:0)+(weapon(p)?r.weapon.turn:0);
  const partSize=(anchor:Joint)=>anchor==="head"||anchor==="eye"||anchor==="mouth"?rad/10:1;
  let bottom=-Infinity;
  const parts=v.parts.filter(p=>!["HT057","HT058","HT059","HT060","CB016"].includes(p.gene)&&!(p.anchor==="wingBase"&&v.wingKind&&p.gene!=="GL034"));
  for(const p of parts){
    const [x,y]=j[p.anchor],s=partSize(p.anchor);
    for(const sh of p.shapes){
      const xy="p" in sh?sh.p:[sh.c[0],sh.c[1]];
      for(let i=0;i<xy.length;i+=2){
        const q=rot([x+xy[i]!*s,y+xy[i+1]!*s],[x,y],angle(p));
        const pad="r" in sh?sh.r*s:"ry" in sh?Math.max(sh.rx,sh.ry)*s:0;
        points.push([q[0]-pad,q[1]-pad],[q[0]+pad,q[1]+pad]);
        if(weapon(p))bottom=Math.max(bottom,q[1]+pad);
      }
    }
  }
  const slide=r.weapon.plant&&Number.isFinite(bottom)?-bottom:0;
  const extras:{at:number;art:string;priority:number}[]=[];
  function layer(name:string){
    for(const p of parts){
      const far=p.pair&&name==="farLimb"&&p.layer!=="fx"&&name!==p.layer;
      if(!far&&p.layer!==name)continue;
      const twin=far&&p.anchor.endsWith("L")?p.anchor.slice(0,-1)+"R":p.anchor;
      const [x,y]=j[twin as Joint],s=partSize(p.anchor);
      const at:P=[x-(far?4:0),y+(weapon(p)?slide:0)-(far?2:0)];
      const color=(ref:typeof p.fill,def:string)=>{
        const h=r.color(ref,def);
        return h==="none"?h:shadeHex(h,far?-18:18);
      };
      const fill=p.fill==="fill"&&c.fill==="none"?base:color(p.fill,"none");
      let solid="",open="";
      for(const sh of p.shapes){
        if(sh.t==="ellipse"||sh.t==="circle"||(sh.t==="poly"&&sh.closed))solid+=shape(sh);
        else open+=shape(sh);
      }
      const w=f(Math.max(.7,1.75*(p.width??100)/100));
      let art=solid?path(solid,fill,ink,f(thick/s)):"";
      if(!low&&solid&&fill!=="none"&&!far){
        // Tô một mặt tối theo cạnh của mỗi mảng giáp, tai hoặc sừng.
        for(const sh of p.shapes){
          if(sh.t==="poly"&&sh.closed&&sh.p.length>=6){
            const a=sh.p;
            const x=(a[0]!+a[2]!+a[4]!)/3,y=(a[1]!+a[3]!+a[5]!)/3;
            art+=tint("M"+a.slice(0,4).join(" ")+"L"+pt([x,y])+"Z",shadeHex(fill,-18));
          }
        }
      }
      if(open){
        if(!low&&w>1)art+=line(open,ink,w+1);
        art+=line(open,color(p.stroke,ink),w);
      }
      if(!art)continue;
      extras.push({at:layers.length,art:group(at,s,art,angle(p)),priority:p.gene.startsWith("TB")?3:far?0:1});
      add("");
    }
  }
  return {layer,extras};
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

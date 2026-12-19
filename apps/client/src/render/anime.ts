import type { ComposedVisual, Joint, Shape } from "@gameque/shared";
import { buildRig, rot, shadeHex, type P } from "./rig.js";
import { bodyContour } from "./anatomy.js";
import { coversFor } from "./cover.js";
import type { SvgOptions } from "./svg.js";

export type Detail = "low" | "mid" | "high";
export type Mood = "happy" | "fight" | "sad" | "sleep";

const f = (n:number) => Math.round(n*10)/10;
const pt = ([x,y]:P) => f(x)+" "+f(y);
const path = (d:string,fill:string,stroke?:string,w?:number) =>
  `<path fill="${fill}"${stroke?` stroke="${stroke}"`:""}${w?` stroke-width="${w}"`:""} d="${d}"/>`;
const tint = (d:string,color:string) => path(d,color,"none");
const line = (d:string,color:string,w=1) => path(d,"none",color,w);
const oval = (x:number,y:number,a:number,b=a) =>
  `M${f(x-a)} ${f(y)}a${f(a)} ${f(b)} 0 1 0 ${f(2*a)} 0a${f(a)} ${f(b)} 0 1 0 ${f(-2*a)} 0Z`;
const group = (at:P,k:number,body:string,turn=0) =>
  `<g transform="translate(${pt(at)})${turn?` rotate(${f(turn)})`:""} scale(${Math.round(k*100)/100})">${body}</g>`;

// Một đường bao liền qua các khớp. Làm tròn tọa độ ở bước xuất để giảm kích thước SVG.
function contour(points:P[],widths:number[]){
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

// Mỗi loại cánh có đường bao riêng, gốc nằm ở khớp vai do rig xác định.
function wing(kind:NonNullable<ComposedVisual["wingKind"]>,base:string,ink:string,low:boolean,far:boolean){
  const feather=kind==="feather"||kind==="fallen",bug=kind==="insect";
  const color=({feather:"#fff6db",fallen:"#8978ab",bat:"#aa8cbe",dragon:base,insect:"#9ce3e0"})[kind];
  const fill=far?shadeHex(color,-24):color;
  const d=feather?"M1 4Q-8 -20 -24 -23Q-40 -27 -54 -44Q-55 -30 -42 -21Q-48 -23 -54 -29Q-52 -16 -38 -12L-49 -15Q-43 -4 -31 -4L-40 -4Q-29 6 -20 4Q-9 12 1 4Z"
    :bug?"M0 0C-62 -4 -63 -47 -39 -35Q-19 -28 0 0C-46 -34 -55 19 -19 8Z"
    :kind==="bat"?"M0 2Q-20 -16 -16 -42Q-44 -27 -53 4Q-35 -9 -31 6Q-21 -4 -16 8Q-8 1 0 6Z"
    :"M1 3Q-15 -13 -21 -36L-19 -48L-27 -39Q-48 -32 -57 -9Q-41 -18 -37 -4Q-22 -13 -20 5Q-12 0 1 6Z";
  let art=path(d,fill);
  if(!low&&!far){
    const shadow=shadeHex(color,-18);
    if(feather){
      art+=tint("M0 4Q-18 6 -34 -16L-25 -13Q-37 -21 -38 -27Q-20 -25 -11 -15Z",shadow)
        +line("M-4 1Q-24 -6 -42 -21M-13 2Q-29 -4 -38 -12M-19 4L-31 -4",shadow)
        +line("M-5 -6Q-16 -21 -27 -21L-22 -17Q-35 -20 -42 -29","#fff",1.6);
    }else if(bug)art+=line("M0 0L-39 -28L-26 -12M-15 -4L-30 3M-22 -16L-25 -25","#fff",1.2);
    else{
      const tip=kind==="bat"?"-17 -40":"-26 -37";
      art+=tint(kind==="bat"?"M0 3Q-17 -19 -17 -40L-16 7Q-6 1 0 3":"M0 3L-26 -37L-20 4Q-11 -2 0 3",shadow)
        +line(kind==="bat"?"M-31 5Q-30 -18 -17 -40L-16 7":"M-37 -5Q-39 -23 -26 -37L-20 4",ink,1.2)
        +line("M-2 2Q-18 -19 "+tip,shadeHex(color,46),2.2);
    }
  }
  return art;
}

// Mắt, má và miệng trong hệ tọa độ đầu chuẩn bán kính 16.
function face(mood:Mood,low:boolean,ink:string,iris:string,bug:boolean,bird:boolean,beast:boolean,dragon:boolean){
  const sad=mood==="sad",fight=mood==="fight",sleep=mood==="sleep";
  let out="";
  for(const [x,k] of [[-3.8,1],[8.4,.83]] as const){
    if(sleep){out+=line(`M${x-3} 1q3 3 6 0`,ink,1.6);continue;}
    if(low){out+=tint(oval(x,1,2.2,3.1),ink)+tint(oval(x-.55,0,.85),"#fff");continue;}
    const lashes=sad?"M-4 -2Q0 -2 3 -4":fight?"M-4 -4L3 -1":"M-4.3 -1Q-3 -5 1 -4Q3 -4 3.8 -1";
    const eye=path(oval(0,0,4,5),bug?iris:"#fffefa",ink,.75)
      +tint(oval(.55,.15,3.15,4.55),iris)
      +tint("M-2.5 1Q0 3 3.6 1Q2.5 6 .3 4.6Q-2 4.5 -2.5 1",iris.startsWith("url")?"#a0dced":shadeHex(iris,53))
      +tint(oval(.6,-.7,2,3.2),ink)
      +tint(oval(-.65,-2.1,1.32)+oval(1.8,1.7,.66),"#fff")
      +line(lashes,ink,1.45);
    out+=group([x,.45],k*(bug?1.23:1),eye);
  }
  if(fight||sad)out+=line(fight?"M-8 -7L-.5 -4M5 -4L12 -7":"M-8 -5Q-4 -5 -2 -8M6 -8L11 -5",ink,1.65);
  if(!low&&mood==="happy")out+=tint(oval(-9,5.5,3,1.4)+oval(11.6,5,2.2,1.2),"#ff9c9c");
  if(sad&&!low)out+=path("M-13 -7Q-19 0 -14 1Q-9 1 -13 -7","#84e1ff","#43769f",.65)+tint(oval(-14,-1,.65),"white");
  if(bird)return out+path("M0 6Q3 2 7 5L11 8L4 10Z","#ffbc43")+line("M2 7L9 8",ink,.8);
  if(beast||dragon){
    out+=tint(oval(3.5,8,7,4.8),"#fff3d9");
    out+=dragon?tint(oval(2,6,.72)+oval(6,6,.72),ink):tint("M1 5Q4 4 6 5Q4 10 1 5",ink);
  }
  return out+line(fight?"M1 9L6 9":sad?"M.5 10Q3 7 6 10":beast?"M-1 8Q1 11 3.5 8Q5 11 8 8":"M.4 8Q3 12 6 8",ink,1.15);
}

export function animeSvg(v:ComposedVisual,opt:SvgOptions){
  const low=opt.detail==="low",high=!opt.detail||opt.detail==="high";
  const mood=opt.action==="fight"?"fight":opt.mood??"happy";
  const r=buildRig(v,opt.palette.line,opt.action);
  const {j,colors:c,scale:k}=r, plan=v.bodyPlan, bug=!!r.legs.length;
  const torso=!!r.upper||plan.stance==="upright"||plan.stance==="centaur";
  const head=v.headKind, beast=head==="beast",dragon=head==="dragon"||head==="reptile",bird=head==="bird";
  const ink=shadeHex(c.line,-63),base=shadeHex(c.fill==="none"?c.line:c.fill,32);
  const dark=shadeHex(base,-18),light=shadeHex(base,58),cream="#fff2d4";
  const iris=c.eye==="#1b1b1b"?shadeHex(c.line,6):c.eye;
  const size=opt.size??200;
  // Tách tỉ lệ toàn thân khỏi hệ tọa độ để các bộ phận vẫn bám đúng khi đổi cỡ.
  const fit=([x,y]:P):P=>[x/k,y/k*(torso?.72:bug?1:.86)];
  for(const name of Object.keys(j) as Joint[])j[name]=fit(j[name]);
  const [hx,hy]=j.head;
  if(torso)j.head=[hx,hy-6];
  if(r.weapon.plant){
    j.handL[0]=Math.max(j.handL[0],j.head[0]+r.headR/k*2.25);
    j.elbowL[0]=(j.shoulderL[0]+j.handL[0])*.5;
  }
  if(torso){
    // Tách hai chân và hai bàn tay khi thu ngắn thân.
    j.hipL[0]+=3;j.hipR[0]-=3;
    j.footL[0]+=2;j.footR[0]-=2;
    j.handR[0]-=r.weapon.code?0:4;
    j.handL[0]+=r.weapon.code?0:3;
  }
  const rad=r.headR/k*1.6;
  j.mouth=[j.head[0]+rad*.26,j.head[1]+rad*.5];
  j.eye=[j.head[0]-rad*.24,j.head[1]];
  const points:P[]=[j.chest,j.pelvis,j.tailBase,[0,3]];
  const layers:string[]=[];
  const add=(s:string)=>layers.push(s);
  const thick=low?1.8:1.15;
  const covers=coversFor(v.covers,"body");
  const back=covers.at(-1)?.kind;
  const mane=v.covers.some(c=>c.kind==="mane");
  const fur=mane||back==="shaggy"||back==="fur";
  const id=(opt.id??"a").replace(/[^a-zA-Z0-9_-]/g,"");
  const defs=high?`<defs><linearGradient id="${id}-iris" x2="0" y2="1"><stop stop-color="${shadeHex(iris,-28)}"/><stop offset="1" stop-color="${shadeHex(iris,37)}"/></linearGradient></defs>`:"";
  add(tint(oval(0,2,plan.noLegs||bug?23:16,2.7),"#48396326"));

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
  layer("shadow");
  layer("back");
  if(v.parts.some(p=>p.gene==="CB016")){
    const [x,y]=j.tailBase;
    points.push([x-34,y-17]);
    add(group([x,y],1,path("M3 -5C-22 -3 -21 -5 -34 -17Q-32 6 2 5Z",base)
      +(low?"":tint("M1 0Q-20 4 -30 -10Q-21 5 2 4Z",dark))));
  }
  if(v.wingKind){
    const [x,y]=j.wingBase;
    points.push([x-59,y-63]);
    if(!low)add(group([x+2,y-2],.95,wing(v.wingKind,base,ink,low,true),24));
    add(group([x,y],1,wing(v.wingKind,base,ink,low,false)));
  }
  function limbs(far:boolean){
    const side=far?"R":"L";
    let d="",shine="";
    const limb=(pts:P[],width:number)=>{
      width=Math.min(16,width);
      if(bug&&!torso)width*=.92;
      points.push(...pts);
      const tip=pts.at(-1)!;
      const end:P=[tip[0]+width*.1,tip[1]+width*.34];
      d+=contour([...pts.slice(0,-1),end],pts.map((_,i)=>i===0?width:width*.86));
      if(!far&&high&&!bug){
        const [x,y]=pts[0]!, [a,b]=pts[1]!;
        shine+="M"+pt([x*.72+a*.28-1,y*.72+b*.28])+"L"+pt([a-1,b]);
      }
    };
    if(bug){
      for(const leg of r.legs)limb(leg.map(q=>{const [x,y]=fit(q);return [x+(far?-4:0),y+(far?-2:0)];}),4.5);
    }else if(!plan.noLegs){
      limb([j[`hip${side}`],j[`knee${side}`],j[`foot${side}`]],10*r.thick.legs);
      for(const hip of r.extraLegHips){
        const [x,y]=fit(hip),dx=far?-5:4;
        limb([[x,y],[x+dx,y/2],[x+dx,0]],9);
      }
    }
    if(!plan.noArms&&(!bug||r.upper)&&(!plan.noLegs||torso||!!r.weapon.code)){
      for(let n=0;n<=r.extraArms;n++){
        const joints:P[]=[j[`shoulder${side}`],j[`elbow${side}`],j[`hand${side}`]];
        limb(joints.map(([x,y])=>[x+n*6,y+n*5]),9*r.thick.arms);
      }
    }
    if(d)add(path(d,far?dark:base));
    if(!low&&d&&!far&&!bug){
      const paws:P[]=[];
      if(!plan.noLegs)paws.push(j.footL);
      if(plan.armsAreLegs)paws.push(j.handL);
      if(paws.length)add(tint(paws.map(([x,y])=>oval(x+.5,y-.7,2.65,1.45)).join(""),light));
    }
    if(shine)add(line(shine,light,1.4));
  }
  limbs(true);
  layer("farLimb");
  if(plan.form==="octopus"){
    let tentacles="";
    for(let i=0;i<8;i++){
      const x=(i-3.5)*9;
      tentacles+=`M0 -19Q${f(x*.65)} 9 ${x} ${-2-i%3*4}q4 -6 6 0Q${x} 12 0 -10Z`;
    }
    add(path(tentacles,dark));
    points.push([-37,3],[39,3]);
  }
  if(!plan.form||r.upper){
    const spine=r.spine?.map(fit)??[j.pelvis,j.chest];
    const w=20*Math.min(1.65,r.thick.body);
    if(bug){
      add(path(oval(...j.pelvis,14,11)+oval(...spine.at(-1)!,10,8),base));
      add(tint(oval(j.pelvis[0]-3,j.pelvis[1]-4,6,2.3),light));
    }else if(plan.stance==="slither"){
      add(path(contour(spine,[2,8,15,18,15]),base));
      if(!low)add(line("M-29 -2Q-2 4 9 -24",light,3));
    }else if(plan.armsAreLegs||plan.stance==="centaur"){
      const [x,y]=j.pelvis;
      add(group([x,y],1,path("M-8 0Q-9 -12 5 -11L26 -12C46 -15 40 14 21 10L4 9Q-6 10 -8 0Z",base)
        +(low?"":tint("M-6 3Q7 9 35 2Q31 12 19 9L4 8Q-3 8 -6 3",dark))));
    }
    if(torso){
      const anchor=r.upper?fit(r.upper):plan.stance==="centaur"?spine[1]!:j.pelvis;
      const mid:P=[(anchor[0]+j.chest[0])/2,(anchor[1]+j.chest[1])/2];
      add(path(contour([[anchor[0],anchor[1]+5],mid,[j.chest[0],j.chest[1]-6]],[w,w*.94,w*1.2]),base));
      if(!low)add(group(mid,1,tint(oval(1,2,6.2,9),light)+line("M-6 -9Q0 -5 7 -9",dark,2)));
    }
    if(!bug||torso)add(path(contour([j.chest,j.neck,j.head],[14,13,12]),base));
    const [x,y]=j.pelvis;
    const at:P=torso?j.chest:[x+3,y];
    // Giáp theo lớp phủ cuối cùng cùng vị trí. Dáng bốn chân mang giáp dọc lưng.
    const guard=torso ? [j.chest[0],j.chest[1]+10] as P : [x+7,y] as P;
    const armor={metal:"#99b1c8",rock:"#a79992",hide:"#c99064",leaves:"#8cc584",plates:dark,scales:base};
    if(back && back in armor && covers.at(-1)?.where==="body"){
      const color=armor[back as keyof typeof armor];
      const shield=path("M-10 -7L-6 -10L0 -7L6 -10L10 -7L8 7L0 11L-8 7Z",color);
      const trim=tint("M0 -6L9 -6L7 6L0 10Z",shadeHex(color,-18))
        +line("M-8 -5L0 -2L8 -5M-7 2L0 5L7 2",shadeHex(color,60),1.3)
        +path("M-3 -1L0 -4L3 -1L0 3Z",cream,ink,.65);
      add(group(guard,torso?1:.82,shield+(low?"":trim),torso?0:-90));
    }
    if(!low){
      if(back==="bark")add(group(guard,1,line("M-4 -6L-2 -1L-4 5M3 -5L1 1L3 6",dark,1.4)));
      if(back==="fur"||back==="shaggy"||back==="feathers")
        add(group(guard,1,path("M-8 -6L-10 -1L-7 -2L-8 3L-4 1L0 6L3 1L7 3L6 -3L9 -2L7 -7Q0 -2 -8 -6",light,ink,.7)));
      if(back==="wisps"||back==="flame")add(group(j.back,1,path("M2 4Q-14 11 -16 -5L-12 -2Q-17 -10 -11 -17Q-11 -7 -5 -9Q-5 -2 2 4",c.accent)));
      if(back==="leaves"&&covers.at(-1)?.where!=="body")add(group(j.back,1,path("M-2 0Q-14 -4 -9 -16Q2 -10 -2 0Z","#83bd72")));
      if(v.style.pattern==="stripes")add(group(at,1,tint("M-5 -7L-3 3L-1 -7M1 -7L4 2L6 -7",dark)));
      if(v.style.pattern==="spots")add(group(at,1,tint(oval(-2,-5,2)+oval(5,1,2.3)+oval(11,-4,1.6)+oval(19,0,2.4),ink)));
      if(back==="scales"||v.style.pattern==="scales")add(group(at,1,line("M-6 -4q3 6 6 0q3 6 6 0q3 6 6 0M-3 1q3 6 6 0q3 6 6 0",dark,1.45)));
      if(back==="plates"||back==="spikes"||back==="quills")add(group(at,1,path("M-10 -6L-8 -16L-2 -10L2 -17L6 -10L13 -14L11 -4Q1 -8 -10 -6Z",dark)));
      if(v.materialKind)add(group(j.chest,1,path("M-10 -4L-6 -11L6 -9L11 1L5 9L-6 7Z",dark)+tint("M-8 -3L-4 -9L5 -8L0 0Z",light)));
    }
  }
  layer("body");
  limbs(false);
  layer("nearLimb");

  function drawHead(at:P,R:number,form?:string,showFace=true){
    const [x,y]=at;
    points.push([x-R*(mane?1.85:1.45),y-R*(dragon||beast||bird||head==="insect"?1.85:1.3)],[x+R*1.35,y+R]);
    const skin=beast||dragon||form||head==="insect"?base:shadeHex(base,37);
    let art="";
    if(fur)art+=group([0,0],mane?1.28:1,path("M-9 -13L-18 -13L-16 -6L-22 -2L-17 3L-21 11L-12 10L-9 18L-3 14L4 19L10 12L16 13L14 3Z",mane?"#cf763e":dark));
    if(dragon){
      art+=path("M-11 -7Q-22 -14 -19 -25Q-12 -15 -4 -16L3 -24L6 -12L14 -20L12 -6Z",cream)
        +path("M-10 -6L-23 -10L-18 0L-23 4Q-16 10 -10 7Z",dark);
    }else if(beast&&!v.parts.some(p=>p.gene==="CB032")){
      art+=path("M-15 -2Q-20 -16 -15 -24Q-6 -22 -1 -11L5 -13Q11 -24 15 -23Q20 -16 14 -3Z",base)
        +tint("M-14 -8L-14 -19L-6 -12M8 -12L14 -19L14 -7","#ffb4ad");
    }else if(bird)art+=path("M-11 -8Q-14 -16 -22 -18Q-13 -21 -4 -15L-11 -25Q1 -21 6 -11Z",base);
    else if(head==="insect")art+=line("M-5 -9Q-9 -24 -17 -23M6 -10Q6 -24 13 -25",ink,1.8)+tint(oval(-17,-23,2.4)+oval(13,-25,2.4),ink);
    else if(v.materialKind==="crystal")art+=path("M-14 -6L-17 -18L-9 -14L-5 -25L2 -15L8 -21L10 -10Z",base);
    else if(v.materialKind==="wood")art+=path("M0 -12Q-13 -12 -12 -23Q0 -24 0 -12Q0 -23 13 -23Q11 -11 0 -12Z","#89c88a");
    const outline=form==="blob"?"M-18 8Q-20 3 -11 -8Q-4 -14 -4 -20Q10 -17 16 0Q24 15 4 15H-5Q-17 15 -18 8Z"
      :form==="octopus"?"M-14 6C-29 -25 15 -29 16 -6Q19 17 0 15Q-13 15 -14 6Z"
      :v.face.headShape==="triangle"?"M-17 8L-3 -18Q0 -22 3 -18L17 8Q20 16 10 16H-10Q-20 16 -17 8Z"
      :v.face.headShape==="star"?"M0 -20L7 -11L20 -8L14 4L15 17L0 14L-15 17L-14 4L-20 -8L-7 -11Z"
      :v.materialKind==="rock"||v.face.headShape==="square"?"M-16 -6L-9 -16H9L16 -8V8L9 15H-9L-16 8Z"
      :beast?"M-16 -1Q-15 -16 0 -16Q15 -16 16 -1L18 5L15 5L17 9Q2 21 -16 10L-14 7L-19 6Z"
      :dragon?"M-16 -1Q-17 -16 0 -16Q14 -16 15 -2Q24 4 16 10Q8 17 -4 15Q-17 13 -16 -1Z"
      :"M-16 0C-16 -22 16 -22 16 0Q17 15 1 15Q-16 15 -16 0Z";
    art+=path(outline,skin,ink,f(thick*16/R));
    if(!low){
      art+=tint("M-14 3Q-9 13 4 12Q12 12 15 6Q12 15 0 14.5Q-13 14 -14 3",shadeHex(skin,-18));
      if(high)art+=line("M-13 -5Q-10 -12 -3 -13","white",1.45)+tint(oval(.4,-13,.9),"white");
      if(dragon||beast)art+=tint("M-6 -14L-3 -10L-2 -14L1 -9L4 -14Z",dark);
      if(v.materialKind==="rock"||v.materialKind==="crystal")art+=tint("M-14 -5L-9 -13L1 -15L-4 -8ZM2 -14L10 -10L6 -7Z",dark);
    }
    if(!low&&showFace&&v.materialKind==="metal"){
      art+=path("M-15 -4L-10 -12L0 -17L10 -12L15 -4L4 -7L0 -5L-4 -7Z","#a2bdcf",ink,.85);
    }
    if(!low&&showFace&&head==="insect"){
      art+=tint(oval(-3,-9,1.4)+oval(1,-11,1.7)+oval(5,-9,1.4),light);
    }
    if(!low&&showFace&&(!v.face.headShape||v.face.headShape==="round")){
      if(!head&&!form&&!v.materialKind){
        art+=path("M-14 -7Q-16 -15 -9 -16L-11 -20Q-5 -19 -3 -16Q1 -20 7 -18L4 -15L10 -12Q7 -8 1 -8L3 -12Q-5 -7 -9 -8L-8 -11Z",base,ink,.9);
        art+=line("M-9 -14L-6 -15M-4 -14L-2 -15",light,1.4);
      }
      if(dragon)art+=path("M-13 0L-9 3L-12 4L-8 6L-12 7M14 1L18 4L14 5",dark,ink,.7);
    }
    if(showFace)art+=face(mood,low,ink,high?`url(#${id}-iris)`:iris,head==="insect",bird,beast,dragon);
    if(showFace&&dragon&&!low)art+=path("M1 9L2 12L3 9M5 9L6 12L7 9",cream,ink,.5);
    add(group(at,R/16,art));
  }
  if(plan.form){
    const blob=plan.form==="blob";
    drawHead(plan.formAt?fit(plan.formAt):blob?[0,-17]:[0,-29],blob?19:21,plan.form,!r.upper);
  }
  if(!plan.form||r.upper)drawHead(j.head,rad);
  layer("head");layer("front");layer("fx");
  const xs=points.map(q=>q[0]),ys=points.map(q=>q[1]);
  const left=Math.min(...xs)-5,right=Math.max(...xs)+5,top=Math.min(...ys)-6,end=Math.max(...ys)+5;
  const height=opt.portrait?Math.max(end-top,(right-left)/.86):Math.max(138,138/k,-top+10,Math.max(-left,right)/.43);
  const box=[opt.portrait?(left+right)/2-height*.43:-height*.43,opt.portrait?(top+end-height)/2:10-height,height*.86,height].map(f).join(" ");
  const start=`<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="${box}" width="${f(size*.86)}" height="${size}" stroke="${ink}" stroke-width="${thick}" stroke-linejoin="round" stroke-linecap="round">${defs}`;
  // Đặt chỗ trước cho hình chính và trang bị. Mỗi cụm chi tiết được giữ nguyên vẹn.
  const core=start+layers.join("")+"</svg>";
  let bytes=(low?6000:high?30000:12000)-core.length;
  let slots=low?40-(core.match(/<[a-z]/g)?.length??0):Infinity;
  for(const e of extras.sort((a,b)=>b.priority-a.priority)){
    const count=e.art.match(/<[a-z]/g)?.length??0;
    if(bytes<e.art.length||slots<count)continue;
    layers[e.at]=e.art;bytes-=e.art.length;slots-=count;
  }
  return start+layers.join("")+"</svg>";
}


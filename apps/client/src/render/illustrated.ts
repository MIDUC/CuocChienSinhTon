import type { ComposedVisual, Joint } from "@gameque/shared";
import { buildRig, rot, shadeHex, type P } from "./rig.js";
import { f, group, line, oval, path, tint, pt, contour, frameSvg, geneLayers } from "./genePaths.js";
import { faceGroup, portraitFace } from "./illustratedFace.js";
import { coat, jelly, mantle, type Dye, type Shell } from "./illustratedCoat.js";
import type { SvgOptions } from "./svg.js";

// Màu giấy kem pha vào sắc gene, giữ tương phản khi thu nhỏ.
function dye(hex:string):Dye{
  const n=parseInt(hex.slice(1),16);
  const channels=[n>>16,(n>>8)&255,n&255];
  const gray=channels.reduce((s,c)=>s+c,0)/3;
  const mix=(weights:number[],amount:number,fade:number)=>"#"+channels.map((c,i)=>
    Math.round((c*(1-fade)+gray*fade)*(1-amount)+weights[i]!*amount).toString(16).padStart(2,"0")).join("");
  const base=mix([248,222,176],.19,.25);
  return {base,shadow:shadeHex(base,-21),deep:shadeHex(base,-39),light:shadeHex(base,44),ink:mix([49,36,32],.91,.3)};
}

function plumage(kind:NonNullable<ComposedVisual["wingKind"]>,d:Dye,low:boolean,far:boolean,shell:Shell){
  const feather=kind==="feather"||kind==="fallen";
  const color=kind==="feather"?"#efdbb3":kind==="fallen"?"#635369":kind==="bat"?"#805955":d.base;
  const base=far?shadeHex(color,-21):color;
  const dark=shadeHex(base,-25),light=shadeHex(base,43);
  if(feather){
    const feathers="M1 1Q-3 -18 -24 -23C-38 -25 -53 -47 -55 -38Q-57 -31 -44 -22C-56 -28 -59 -22 -48 -16Q-60 -15 -42 -8Q-51 -3 -33 -2Q-39 5 -23 4Q-28 10 -13 8Q-4 10 1 1Z";
    let s=shell(feathers,base);
    if(!low&&!far){
      for(let i=0;i<7;i++){
        const x=-49+i*4,y=-35+i*5;
        s+=path("M-6 -3Q"+x+" "+(y+12)+" "+x+" "+y+"Q"+(x+2)+" "+(y-3)+" -12 -11",i%2?base:light,dark,.52)
          +line("M-9 -8Q"+(x+14)+" "+(y+12)+" "+(x+2)+" "+(y+3),dark,.42);
      }
      s+=path("M0 3Q-3 -21 -34 -26Q-39 -21 -24 -16Q-33 -13 -17 -9Q-21 -4 -11 -3Q-10 5 0 3",base,dark,.68)
        +line("M-31 -24Q-12 -19 -6 -9",light,1.3);
    }
    return s;
  }
  if(kind==="insect")return shell("M0 0C-58 -3 -48 -50 -25 -26Q-13 -16 0 0C-38 -24 -56 18 -21 8Z",base+"9c")
    +(low?"":line("M-1 -1L-33 -24L-21 -10M-3 1L-32 1L-22 4",light,.72));
  return shell("M0 4Q-18 -15 -18 -38Q-43 -31 -54 -4Q-40 -12 -34 4Q-24 -8 -17 8Q-8 0 0 5Z",base)
    +tint("M-18 -36Q-32 -21 -33 2Q-22 -10 -17 6Z",dark)
    +(low?"":line("M-52 -6Q-41 -22 -18 -37Q-29 -24 -34 3M-18 -36L-17 6",d.ink,.72)+line("M-16 -32Q-14 -13 -3 0",light,1.5));
}

export function illustratedSvg(v:ComposedVisual,opt:SvgOptions){
  const low=opt.detail==="low",high=!opt.detail||opt.detail==="high";
  const mood=opt.action==="fight"?"fight":opt.mood??"happy",attack=mood==="fight";
  const seed=opt.seed??0, species=opt.speciesId??0,variant=faceGroup(seed);
  const rig=buildRig(v,opt.palette.line,attack?"fight":"rest");
  const {j,scale:k}=rig,plan=v.bodyPlan;
  const standing=!!rig.upper||plan.stance==="upright"||plan.stance==="centaur";
  const insect=rig.legs.length>0;
  const slime=plan.form==="blob"||v.slippery;
  const cover=v.covers.find(c=>c.color?.startsWith("#"));
  const d=dye(cover?.color??(rig.colors.fill==="none"?rig.colors.line:rig.colors.fill));
  const {base,ink,shadow,deep,light}=d;
  const thick=low?1.42:.83;
  const aura=low?undefined:v.highestRarity==="Huyền thoại"?"#efbb58":v.highestRarity==="Sử thi"?"#c3a0e8":undefined;
  const shell:Shell=(shape,color,width=thick)=>(aura?line(shape,aura,width+1.6):"")+path(shape,color,ink,width);
  // Độ rung nhỏ, cố định theo nhóm mặt để mọi cá thể chung khóa có cùng texture.
  const jitter=(i:number)=>Math.sin(variant*7+species*3+i*2.6)*.26;
  const fit=([x,y]:P):P=>[x/k,y/k];
  for(const [i,key] of (Object.keys(j) as Joint[]).entries()){
    const [x,y]=fit(j[key]);
    j[key]=[x+jitter(i),y+jitter(i+1)];
  }
  if(standing){
    const pivot=j.chest;
    for(const key of ["head","neck","chest","wingBase","shoulderL","elbowL","handL","shoulderR","elbowR","handR"] as const){
      const [x,y]=rot(j[key],pivot,attack?16:mood==="sad"?9:-4);
      j[key]=[x+(attack?7:0),y+(attack?4:mood==="sad"?3:0)];
    }
    j.shoulderL[0]-=4;j.shoulderR[0]+=4;
    if(!rig.weapon.code){
      const [x,y]=j.chest;
      j.elbowL=[x-9,y+13];j.handL=attack?[x+6,y+10]:[x-4,y+26];
      j.elbowR=[x+11,y+12];j.handR=attack?[x+24,y-2]:[x+10,y+25];
    }
  }else if(attack)j.head=[j.head[0]+5,j.head[1]+3];
  if(!plan.noLegs&&!insect){
    j.kneeL[0]+=attack?7:2;j.footL[0]+=attack?7:2;
    j.footR[0]-=attack?8:3;
  }
  const R=rig.headR/k*(standing?.86:.9);
  j.eye=[j.head[0]+R*.2,j.head[1]];
  j.mouth=[j.head[0]+R*(v.headKind?1:.3),j.head[1]+R*.53];
  const points:P[]=[j.chest,j.pelvis,j.tailBase,[0,3]];
  const layers:string[]=[];
  const add=(s:string)=>layers.push(s);
  const {layer,extras}=geneLayers(v,rig,R,base,ink,thick,low,points,layers);
  const kind=v.headKind,bug=kind==="insect",beast=kind==="beast",dragon=kind==="dragon"||kind==="reptile";
  const fur=v.covers.some(c=>c.kind==="fur"),wool=v.covers.some(c=>c.kind==="shaggy");
  const face=()=>portraitFace(v,species,seed,mood,low,ink,rig.colors.eye==="#1b1b1b"?deep:rig.colors.eye,base);
  add(tint(oval(1,1,standing?16:24,2.5),"#4730242a"));
  if(!low)add(tint(oval(3,1,standing?11:18,1.4),"#47302422"));
  layer("shadow");layer("back");
  if(v.parts.some(p=>p.gene==="CB016")){
    const [x,y]=j.tailBase;points.push([x-33,y-14]);
    const tail=fur||wool?"M2 -3C-17 -11 -17 7 -33 -5C-29 8 -19 10 -10 4S-5 2 1 3Z":"M1 -4C-13 -4 -18 10 -32 -12C-27 7 -16 8 -7 4Q-3 1 2 3Z";
    add(group([x,y],1,shell(tail,base)+(low?"":line("M-22 4C-15 5 -9 -2 -5 -1",shadow,1.1))));
  }
  if(v.wingKind){
    const [x,y]=j.wingBase;points.push([x-58,y-54]);
    if(!low)add(group([x+1,y],.89,plumage(v.wingKind,d,low,true,shell),22));
    add(group([x,y],1,plumage(v.wingKind,d,low,false,shell)));
  }

  function limbs(far:boolean){
    const side=far?"R":"L";
    let body="",shade="",gleam="",joints="";
    function limb(a:P[],width:number,foot:boolean){
      points.push(...a);
      const [x,y]=a.at(-1)!;
      body+=contour(a,a.map((_,i)=>width*(i===0?1.1:i===a.length-1?.48:.76)));
      body+=foot?"M"+pt([x-width*.29,y-2])+"q1 -2 3 0l3 1q2 2 -5 1Z":oval(x,y,1.7,2.35);
      if(insect)for(let i=1;i<a.length-1;i++){
        const [u,w]=a[i]!, prev=a[i-1]!,next=a[i+1]!;
        joints+=oval((6*u+prev[0]+next[0])/8,(6*w+prev[1]+next[1])/8,width*.44);
      }
      if(!low&&!insect){
        const [u,w]=a[0]!, [ex,ey]=a[1]!;
        gleam+="M"+pt([u-1,w+1])+"L"+pt([(ex+u)/2-1,(ey+w)/2]);
        shade+="M"+pt(a[1]!)+"L"+pt([x+.5,y-1]);
      }
    }
    if(insect){
      for(const leg of rig.legs)limb(leg.map(q=>{const [x,y]=fit(q);return [x+(far?-5:0),y+(far?-2:0)];}),3,false);
    }else if(!plan.noLegs){
      limb([j[`hip${side}`],j[`knee${side}`],j[`foot${side}`]],Math.min(11,7*rig.thick.legs),true);
      for(const hip of rig.extraLegHips){
        const [x,y]=fit(hip),dx=far?-5:4;
        limb([[x,y],[x+dx+2,y/2],[x+dx,0]],7,true);
      }
    }
    if(!plan.noArms&&(!insect||rig.upper)&&(!plan.noLegs||standing||rig.weapon.code)){
      for(let n=0;n<=rig.extraArms;n++){
        const arm=[j[`shoulder${side}`],j[`elbow${side}`],j[`hand${side}`]];
        limb(arm.map(([x,y])=>[x+n*6,y+n*5]),Math.min(10,6*rig.thick.arms),plan.armsAreLegs);
      }
    }
    if(body)add(shell(body,far?shadow:base));
    if(joints)add(path(joints,far?deep:shadow,ink,.48));
    if(shade)add(line(shade,far?deep:shadow,insect?.52:1.12));
    if(gleam&&!far)add(line(gleam,light,.62));
  }
  if(!slime||rig.upper)limbs(true);
  layer("farLimb");
  if(slime){
    const at:P=rig.upper?[0,0]:[j.pelvis[0],0];
    points.push([-26,-44],[27,3]);
    add(group(at,1,jelly(d,low,!attack,aura)+(!rig.upper?group([2,-16],1.08,face()):"")));
  }else if(plan.form==="octopus"){
    let arms="";
    for(let i=0;i<8;i++){
      const x=(i-3.5)*9;
      arms+="M0 -22Q"+f(x*.62)+" 6 "+x+" "+(-6-i%3*4)+"q4 -8 5 0Q"+x+" 12 0 -12Z";
    }
    add(shell(arms,shadow));
    points.push([-38,-54],[40,3]);
    add(group([0,-29],1,shell("M-13 9C-27 -27 12 -35 16 -10Q22 15 5 16Q-8 18 -13 9Z",base)
      +tint("M-13 4Q1 16 16 0Q15 16 3 15Q-12 15 -13 4",shadow)
      +line("M-12 -9Q-11 -16 -4 -18",light,2)+(!rig.upper?face():"")));
  }else if(insect){
    for(const [i,at] of [j.pelvis,fit(rig.spine!.at(-1)!)].entries()){
      add(group(at,i?.73:1,shell(oval(0,0,15,12),i?shadow:base)
        +tint("M-14 2Q1 13 14 -2C14 13 -10 18 -14 2",deep)
        +line("M-11 -4Q-8 -9 -2 -9",light,1.9)));
    }
    points.push([j.pelvis[0]-16,j.pelvis[1]-13]);
  }else if(plan.noLegs&&rig.spine){
    const spine=rig.spine.map(fit);
    if(!rig.upper)spine.push(j.neck);
    points.push(...spine);
    add(shell(contour(spine,[1,7,12,14,12,9]),base));
    add(line("M"+spine.map(pt).join("L"),shadow,2));
  }else if(plan.armsAreLegs||plan.stance==="centaur"){
    add(group([j.pelvis[0]+13,j.pelvis[1]],1,coat(v,d,shell,low,high)));
    points.push([j.pelvis[0]-11,j.pelvis[1]-14]);
  }
  const hasHead=!!rig.upper||(!slime&&plan.form!=="octopus");
  if(hasHead){
    add(shell(contour([j.chest,j.neck,j.head],[standing?9:14,standing?7:10,8]),shadow));
    if(!low)add(tint(contour([j.neck,j.head],[6,9]),deep));
  }
  if(standing&&hasHead){
    const hip=rig.upper?fit(rig.upper):plan.stance==="centaur"?fit(rig.spine![1]!):j.pelvis;
    const [x,y]=hip,[u,w]=j.chest;
    add(shell(oval(x,y-1,7.8,5),shadow));
    if(v.covers.length||v.materialKind){
      add(group([(x+u)/2,(y+w)/2],.78,coat(v,d,shell,low,high),Math.atan2(w-y,u-x)*180/Math.PI));
    }else{
      const waist:P=[x*.54+u*.46,y*.54+w*.46];
      add(shell(contour([[x,y+2],waist,[u,w-3]],[16,13,19]),base));
      add(tint(contour([[x+4,y],[waist[0]+3,waist[1]],[u+5,w]],[5,4,6]),shadow));
      if(!low)add(group(hip,1,path("M-7 -6Q0 -4 7 -6L7 -3Q0 -1 -7 -3Z","#844b35",ink,.53)
        +line("M-4 -9Q0 -7 4 -10",deep,.58)+line("M-5 -19L-4 -13",light,1)));
    }
  }
  layer("body");
  if(!slime||rig.upper)limbs(false);
  layer("nearLimb");
  if(hasHead){
    const [x,y]=j.head;
    points.push([x-2*R,y-1.85*R],[x+2*R,y+1.2*R]);
    const human=!kind;
    const skin=human?"#edc398":base;
    let art=v.covers.some(c=>c.kind==="mane")?mantle(d):"";
    if(bug)art+=line("M-3 -7Q-5 -16 -10 -15M3 -7Q4 -16 10 -14",ink,.75)+tint(oval(-10,-15,1)+oval(10,-14,1),deep);
    if(dragon)art+=shell("M-7 -4Q-16 -8 -17 -17Q-12 -11 -2 -9L4 -8Q1 -12 2 -16Q5 -11 9 -6Z","#d6b782");
    if(beast&&!v.parts.some(p=>p.gene==="CB032"))art+=shell("M-8 -1Q-16 -20 -3 -9L5 -8Q14 -18 9 -1Z",base)+tint("M-8 -5Q-12 -15 -5 -8M6 -7Q11 -13 8 -5",deep);
    const skull=beast&&!fur&&!wool?"M-9 3C-14 -13 9 -14 10 0Q15 7 6 9Q-5 12 -9 3Z":dragon?"M-9 3Q-13 -13 3 -10Q8 -9 10 0L15 2Q18 8 8 9Q-5 12 -9 3Z"
      :wool?"M-8 5Q-15 3 -10 -3Q-13 -9 -6 -9Q-2 -15 3 -10Q10 -12 10 -4Q15 3 9 6Q2 14 -8 5Z"
      :fur?"M-10 0C-10 -14 10 -13 10 -1Q11 6 5 9C-2 13 -7 6 -12 7Q-13 6 -10 4Q-16 2 -10 0Z"
      :"M-9 3C-14 -12 8 -15 10 -3Q12 6 5 9Q-5 12 -9 3Z";
    art+=shell(skull,skin);
    art+=tint("M-9 1Q-4 10 8 6Q5 11 -2 9Q-8 7 -9 1",human?"#c5896b":shadow);
    if(human)art+=shell("M-8 4C-16 -7 -5 -15 5 -10Q11 -9 11 -4Q5 -4 1 -7Q0 -4 -6 -3L-7 3Z","#654637");
    if(!low)art+=line("M-7 -5Q-5 -8 -1 -8",human?"#a77c58":light,1);
    add(group(j.head,R/10,art+face()));
  }
  layer("head");layer("front");layer("fx");
  if(aura){
    const [x,y]=hasHead?j.head:[0,-27];
    for(const at of [[x-18,y-8],[x+17,y+6],[x-22,y+12]] as P[]){
      points.push(at);
      add(group(at,1,tint("M0 -4Q0 0 3 0Q0 0 0 4Q0 0 -3 0Q0 0 0 -4",aura)));
    }
  }
  return frameSvg(opt,points,k,ink,thick,"",layers,extras,true);
}

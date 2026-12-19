import type { ComposedVisual } from "@gameque/shared";
import { f, group, line, oval, path, tint } from "./genePaths.js";
import { shadeHex } from "./rig.js";
import type { Mood } from "./anime.js";

// Giữ độ nghiêng mày dưới 8 độ để lúc tập trung vẫn có vẻ điềm tĩnh.
export const MAX_BROW_DEGREES=8;
function hash(n:number){
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  n=Math.imul(n^(n>>>16),0x45d9f3b);
  return (n^(n>>>16))>>>0;
}
export const faceGroup=(seed:number)=>hash(seed)%8;
export function features(speciesId:number,seed:number,mood:Mood){
  const s=hash(speciesId+41),g=faceGroup(seed);
  const brow=(s>>>13)%4;
  return {
    eye:s%5,pupil:(s>>>5)%4,nose:(s>>>9)%4,brow,
    tilt:Math.min(MAX_BROW_DEGREES,(brow-1)*2+(mood==="fight"?3:0)),
    group:g,scale:.9+g*.2/7,spacing:4.35+((g*5)%8)*.17,
    curve:mood==="fight"?0:mood==="sad"?-.5:.2+((g*3)%8)*.21,
    mark:g===7?1+(s>>>18)%4:0
  };
}

/** Tọa độ trong khung mặt bán kính 10. Mõm thay đổi theo cấu trúc đầu. */
export function portraitFace(v:ComposedVisual,species:number,seed:number,mood:Mood,low:boolean,ink:string,iris:string,base:string){
  const a=features(species,seed,mood);
  const tired=mood==="sad",focused=mood==="fight";
  const kind=v.headKind,beak=kind==="bird",bug=kind==="insect",reptile=kind==="dragon"||kind==="reptile";
  const muzzle=kind==="beast"||reptile;
  const eyes=[
    oval(0,0,1.63,1.65),"M-2 0Q0 -2.6 2 0Q.2 2.2 -2 0Z",
    "M-2.2 -.4Q0 -1.5 2.2 -.2Q0 1.7 -2.2 -.4Z","M-2 -.7Q0 -1 2 .2Q0 2.5 -2 -.7Z",oval(0,0,2.05,1.94)
  ];
  const pupil=[oval(0,0,.65),oval(0,0,.33,1),oval(0,0,1,.35),oval(-.45,-.35,.46)+oval(.45,-.35,.46)+oval(0,.5,.46)];
  let art="";
  for(const far of [false,true]){
    const x=far?2+a.spacing:2-a.spacing;
    const y=tired?.65:.35;
    const k=a.scale*(far?.76:1)*(bug?1.42:1);
    if(low){art+=tint(oval(x,y,k,tired?.45:k*1.2),ink);continue;}
    const eye=path(eyes[a.eye]!,bug?iris:"#fff4dc",ink,.37)
      +tint(oval(.45,0,.9,a.eye===2?.67:1.05),iris)
      +group([.48,0],a.eye===2?.65:1,tint(pupil[a.pupil]!,ink))
      +tint(oval(.22,-.44,.26),"#fffcee");
    const browY=tired?-1.55:focused?-1.95:-2.6;
    const brow="M-1.9 0Q0 "+f(-.25*a.brow)+" 1.9 0";
    const lid=tired?line("M-2 -.4Q0 .4 2 .2",ink,.62):"";
    const eyeArt=tired?'<g transform="scale(1 .48)">'+eye+'</g>':eye;
    art+=group([x,y],k,eyeArt+lid+group([0,browY],1,line(brow,ink,.48),far?-a.tilt:a.tilt));
  }
  let mouthX=2.4;
  if(beak){
    art+=path("M1 3Q5 .8 9 2L"+(13+a.nose)+" 5Q9 4 6 7L2 6Z","#c98c3f",ink,.57);
    if(!low)art+=line("M3 4Q7 5 12 4.5",ink,.35);
  }else if(muzzle){
    const noseX=(reptile?12:9)+a.nose*.65;
    mouthX=noseX-3;
    art+=path("M.2 3Q3 1.8 6 2L"+f(noseX)+" 2.1Q"+f(noseX+1)+" 6.8 6 7.3Q1 8 .2 3",shadeHex(base,45),"none");
    art+=tint(reptile?oval(noseX-1.5,3,.7,.45):"M"+f(noseX-3)+" 2q5 -1 2 2.6q-1 1 -2 -2.6",ink);
  }else{
    const noses=["M2 1.4L2.9 3L1.7 3.2","M2 2Q4 3 2 3.4","M2 3L3.2 3.2","M3 1.3L1.5 3H3"];
    art+=line(noses[a.nose]!,ink,low?.85:.38);
  }
  if(!low&&!beak){
    art+=line("M"+f(mouthX-2)+" 5.5q2 "+f(a.curve)+" 4 -.15",ink,.46);
    if(a.mark===4)art+=path("M3 5.8L3.3 7L4 5.6","#fff3d4",ink,.2);
  }
  if(!low&&a.mark===1)art+=tint(oval(-5,3,.46),ink);
  if(!low&&a.mark===2)art+=line("M-7 2L-4 4M-6 3.6L-5 2.4","#984b3a",.46);
  if(!low&&a.mark===3)art=path(oval(2-a.spacing,.4,3.1,3.4),shadeHex(base,-32),"none")+art;
  return '<g data-eye="'+a.eye+'" data-brow="'+a.tilt+'">'+art+'</g>';
}

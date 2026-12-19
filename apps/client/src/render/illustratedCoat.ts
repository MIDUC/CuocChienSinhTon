import type { ComposedVisual } from "@gameque/shared";
import { group, line, oval, path, tint } from "./genePaths.js";
import { shadeHex } from "./rig.js";

export interface Dye { base:string; shadow:string; deep:string; light:string; ink:string }
export type Shell=(d:string,fill:string,width?:number)=>string;

/** Viền thân chuẩn dài 40. Các lọn có tiếp tuyến liên tục, trừ lông nhím. */
const smooth="M-19 1C-23 -9 -16 -12 -7 -11S9 -15 15 -11C24 -7 21 5 16 8S11 11 4 9C-5 7 -15 13 -19 1Z";
const silk="M-20 0C-22 -7 -16 -12 -10 -11S0 -9 8 -13S25 -7 20 3C18 7 15 6 12 10C9 14 4 12 1 10S-7 12 -11 10C-18 8 -21 5 -20 0Z";
const wool="M-20 0C-24 -5 -21 -10 -16 -10C-15 -15 -10 -16 -6 -13C-3 -16 2 -16 4 -13C7 -18 15 -16 15 -12C23 -15 25 -7 22 -4C27 1 23 7 19 7C20 13 12 16 8 12C4 16 -2 15 -4 12C-10 15 -15 12 -15 9C-21 10 -25 4 -20 0Z";
const quills="M-18 3L-30 -10L-20 -8L-29 -18L-14 -12L-20 -23L-6 -13L-10 -24L3 -13L1 -21L12 -12L14 -18L20 -5Q23 7 12 10Q-13 11 -18 3Z";
const hard="M-20 0L-16 -9L-6 -13L6 -12L15 -15L21 -5L19 6L12 10L0 8L-13 9Z";

export function coat(v:ComposedVisual,d:Dye,shell:Shell,low:boolean,high:boolean){
  const {base,ink,light,shadow,deep}=d;
  const cover=v.covers.at(-1)?.kind;
  const kind=v.materialKind??cover;
  const spiky=kind==="quills"||kind==="spikes";
  const rigid=kind==="plates"||kind==="rock"||kind==="crystal"||kind==="metal"||kind==="wood"||kind==="bark";
  const pattern=v.style.pattern;
  const outline=kind==="fur"?silk:kind==="shaggy"?wool:spiky?quills:rigid?hard:smooth;
  let art=shell(outline,base);
  art+=tint("M-18 1Q-7 7 6 3Q14 2 20 -3Q20 8 12 8Q6 7 0 7Q-14 11 -18 1",shadow);
  if(rigid){
    art+=tint("M-16 -8L-6 -12L-1 -4L-8 1L-17 -1ZM6 -11L14 -14L20 -5L12 -2Z",light)
      +tint("M-8 1L-1 -4L6 -11L12 -2L10 7L-1 6ZM-18 1L-8 2L-13 8Z",shadow);
    if(!low)art+=line("M-6 -12L-1 -4L-3 7M6 -11L12 -2L10 7M-18 -1L-8 1L-1 -4L12 -2L19 -5",deep,.54);
    if(kind==="wood"||kind==="bark")art+=line("M-15 -4Q-10 -7 -5 -5M1 -2Q6 -4 9 0M-9 6L0 4",deep,.65);
    if(kind==="crystal")art+=path("M-8 -9L-6 -19L0 -12L6 -20L11 -11L2 -6Z",light,ink,.7);
  }
  if(!low){
    art+=tint("M-10 6Q-2 4 6 7L13 3Q11 9 4 8Q0 6 -10 6",deep);
    if(kind==="fur"||pattern==="fur"){
      art+=line("M17 -6C7 -9 5 1 -7 -3S-15 -3 -18 -2M11 1C3 6 -3 -1 -11 4",shadow,1.2);
      if(high)art+=line("M17 -8C8 -11 5 -3 -1 -5S-11 -10 -16 -6M2 1Q-2 3 -8 1M15 -3Q13 1 9 1",light,.65);
    }else if(kind==="shaggy"){
      art+=line("M-20 0Q-18 -4 -14 -2Q-11 -6 -7 -2M-6 6Q-1 2 2 5Q6 2 10 4M11 -3Q16 -7 20 -2",shadow,1);
      art+=line("M-13 -10Q-11 -14 -7 -11M1 -8Q6 -12 8 -8M13 -9Q18 -12 19 -7",light,1);
    }else if(spiky){
      art+=line("M-19 -11L-12 -3M-11 -13L-5 -4M-3 -14L2 -4M6 -12L10 -6",deep,1);
    }else if(kind==="scales"||pattern==="scales"){
      for(let row=0;row<3;row++){
        const x=-16+row%2*3,y=-8+row*4;
        art+=line("M"+x+" "+y+"q3 6 6 0".repeat(5),deep,.68)
          +line("M"+(x+1)+" "+y+"q1 2 2 2m4 -2".repeat(5),light,.53);
      }
    }else if(kind==="feathers"||pattern==="feathers"){
      for(let i=0;i<5;i++)art+=group([i*6-9,-6],1,path("M0 0Q-13 6 -7 10Q-1 13 3 0",i%2?base:light,shadow,.5)+line("M1 0L-6 8",shadow,.45));
    }
    if(pattern==="spots")art+=tint(oval(-13,1,1.8)+oval(-8,-5,2)+oval(0,0,2.2)+oval(10,-4,2.5)+oval(13,2,1.6),deep);
    if(pattern==="stripes")art+=tint("M-12 -9Q-11 0 -5 2L-8 -9M-4 -9L2 0L0 -9M5 -10L11 0L9 -11",deep);
    art+=line("M-15 -8Q-11 -10 -6 -9",light,.88);
  }
  return '<g data-coat="'+(spiky?"quills":kind??"skin")+'">'+art+'</g>';
}

export function jelly(d:Dye,low:boolean,rest:boolean,aura?:string){
  const {base,shadow,light,deep}=d;
  const dome=rest?"M-24 -6C-23 -24 -16 -36 1 -36S23 -27 24 -7":"M-21 -6C-19 -29 -6 -43 8 -40S25 -25 23 -7";
  const skin=(aura?line(dome,aura,3):"")+path(dome+"Q25 -1 19 -1Q15 2 11 -3C8 -6 6 4 -1 1Q-4 -2 -8 -1C-17 2 -27 0 -24 -6Z",base+"d9",deep,1.3);
  return '<g data-coat="slime">'+skin
    +tint("M-21 -7C-10 -4 17 -2 20 -20Q25 -1 12 -5Q6 -7 1 -3Q-18 0 -21 -7",shadow+"b8")
    +tint(oval(-3,-17,14,12),light+"86")
    +'<g data-bubbles="">'+path(oval(-15,-12,2.1)+oval(11,-26,2.8)+oval(16,-22,1.3),light+"99",light,.55)+"</g>"
    +line(rest?"M-18 -21Q-13 -32 -3 -32":"M-12 -24Q-4 -35 5 -36","#fffbea",2.4)
    +(low?"":tint(oval(-6,-30,2,.75)+oval(7,-6,2,1),light)+line("M-14 -2Q-10 -1 -8 -3",deep,.74))+"</g>";
}

export function mantle(d:Dye){
  return path("M-8 -10C-19 -12 -17 -3 -20 3S-18 11 -14 10C-15 17 -11 21 -6 18C-5 26 3 26 6 19C14 22 16 15 14 9C21 6 18 -9 8 -10Z",d.deep)
    +path("M-9 -8C-16 -7 -11 2 -15 6Q-19 12 -9 9C-11 17 -2 19 0 13Q5 23 9 12Q17 9 12 -2L5 -7Z",d.shadow)
    +line("M-10 0Q-9 8 -12 8M-6 7Q-5 14 -2 14M6 5Q4 12 7 13",d.light,.7);
}

import { group, line, oval, path, tint } from "./genePaths.js";
import { shadeHex } from "./rig.js";
import type { Mood } from "./anime.js";

type Shell=(shape:string,color:string,width?:number)=>string;

// Bốn đường cong mỗi bên, hai lớp đan xen để thấy rõ từng tua khi thu nhỏ.
export function tentacles(base:string,low:boolean,attack:boolean,shell:Shell){
  const curls=[
    "M-5 -21C-18 -23 -23 -5 -28 -15C-32 -23 -41 -16 -36 -11C-34 -9 -33 -11 -34 -13C-30 -12 -33 -4 -25 -4C-14 -4 -16 -14 -4 -10Z",
    "M-6 -20C-21 -12 -13 -3 -23 -6C-30 -9 -32 1 -25 0C-22 -1 -27 -3 -24 -3C-12 5 -11 -7 -2 -10Z",
    "M-7 -20C-21 -16 -13 -3 -19 -4C-24 -6 -25 0 -19 0C-7 1 -13 -10 -2 -10Z",
    "M-5 -18C-14 -11 -3 -5 -9 -4C-15 -4 -13 2 -7 1C2 0 -3 -10 2 -12Z"
  ];
  let art="";
  for(const side of [1,-1]){
    const lift=attack?18:side===1?0:8;
    const outer=group([0,0],1,shell(curls[0]!,shadeHex(base,-26)),lift);
    const pair=outer+shell(curls[1]!,shadeHex(base,-17))+shell(curls[2]!,base)+shell(curls[3]!,base);
    const gleam=low?"":line("M-9 -15Q-14 -13 -14 -8M-5 -13Q-7 -11 -6 -8",shadeHex(base,61),1.3)
      +tint(oval(-17,-2.3,1.2,.8)+oval(-14.6,-4,.85)+oval(-8,-1.6,1,.7),"#ffdfbd");
    art+='<g transform="scale('+side+' 1)">'+pair+gleam+"</g>";
  }
  return '<g data-tentacles="8">'+art+"</g>";
}

export function softBody(blob:boolean,base:string,low:boolean,mood:Mood,shell:Shell){
  const attack=mood==="fight";
  const dark=shadeHex(base,-36),shine=shadeHex(base,78);
  const dome=attack?"M-23 -7C-21 -25 -7 -39 7 -39C22 -39 19 -17 25 -9":"M-25 -7C-24 -17 -18 -18 -16 -24C-11 -39 11 -39 17 -24C20 -16 25 -17 25 -9";
  const skin=blob?dome+"C28 -2 21 2 14 -1Q10 -3 6 0Q1 3 -6 0Q-10 -2 -15 0C-22 2 -28 -1 -25 -7Z"
    :"M-17 -25C-23 -44 -12 -53 1 -52C14 -51 22 -42 18 -28C15 -18 20 -12 4 -12C-12 -12 -17 -16 -17 -25Z";
  const shade=blob?"M-24 -7Q-3 2 22 -13Q29 -1 15 -3Q11 -5 5 -2Q1 1 -6 -2Q-11 -4 -16 -2Q-23 0 -24 -7"
    :"M-16 -29Q-11 -15 6 -20Q15 -22 18 -33C15 -20 18 -13 4 -13Q-16 -13 -16 -29";
  let art=shell(skin,blob?base+"dc":base,low?2:1.6)+tint(shade,dark+"ac");
  art+=line(blob?"M-13 -24Q-10 -30 -4 -31":"M-14 -36Q-13 -44 -5 -46","#eaffff",2.6);
  if(!low){
    art+=tint(blob?oval(1,-31,1.6,1):oval(0,-46,1.8,1.1),"#fff");
    if(blob)art+=tint("M-21 -13Q-13 -32 3 -33Q-10 -30 -9 -23Q-18 -21 -21 -13ZM-13 -6Q2 -4 15 -12Q7 -3 -13 -6",shine+"74");
    else art+=tint("M-16 -33Q-11 -43 4 -48Q-4 -43 -2 -39Q-9 -38 -16 -33ZM-13 -22Q-4 -16 8 -21Q1 -17 -13 -22",shine+"70")
      +tint(oval(-12,-31,1.4)+oval(-9,-34,1)+oval(11,-31,1.5)+oval(14,-34,1),shine+"bb");
    if(blob)art+='<g data-bubbles="">'+path(oval(-17,-11,2)+oval(11,-23,2.4)+oval(15,-19,1.1),shine+"85",shine,.8)+"</g>";
    else art+=tint(oval(9,-42,2.8,2)+oval(13,-38,1.6),shine+"ac");
  }
  return '<g data-soft="'+(blob?"blob":"octopus")+'">'+art+"</g>";
}

export function softFace(ink:string,low:boolean,mood:Mood,variant:number){
  const gap=5.5+variant*.18;
  const eyes=twinEyes(gap,ink,low,mood);
  return eyes+(low?"":line(mood==="sad"?"M-2 4Q0 2 2 4":mood==="fight"?"M-2 3H2":"M-2 3Q0 6 2 3",ink,1.25));
}

function twinEyes(gap:number,ink:string,low:boolean,mood:Mood){
  if(mood==="sad")return line("M-9 0Q-6 2 -4 0M4 0Q6 2 9 0",ink,1.8);
  const h=mood==="fight"?1.6:3.1;
  return tint(oval(-gap,0,2.25,h)+oval(gap,0,2.25,h),ink)
    +(low?"":tint(oval(-gap-.5,-.9,.86)+oval(gap-.5,-.9,.86),"#fff"));
}

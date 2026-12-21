import { group, line, path, tint, pt } from "./genePaths.js";
import { shadeHex, type P, type Rig } from "./rig.js";
import type { Mood } from "./anime.js";

// Bốn màng dùng chung gốc vai. Gân phụ chỉ xuất hiện khi xem gần.
export function glassWings(low:boolean, attack:boolean) {
  const membrane="M0 0C-17 -1 -36 -5 -35 -10C-32 -16 -14 -11 0 0ZM0 0C-16 -5 -36 -31 -32 -37C-27 -43 -9 -26 0 0Z";
  const veins="M0 0Q-26 -8 -34 -10M-1 -1Q-21 -18 -31 -36M-17 -6L-23 -11M-25 -8L-30 -6M-13 -12L-14 -22M-19 -20L-27 -21M-23 -25L-24 -34";
  const pair=path(membrane,"#d9f0f384","#302e36",1.1)+line(low?"M0 0L-31 -35M0 0L-33 -10":veins,"#536369",low?.75:.52)
    +(low?"":line("M-31 -10Q-28 -12 -19 -9M-29 -36Q-23 -35 -16 -24","#fff",1.1));
  return group([1,-1],.94,pair,attack?17:21)+group([0,0],1,pair,attack?3:8);
}

// Bốn đốt gối lên nhau tại các khớp xoay.
export function sting(low:boolean, attack:boolean) {
  const links:P[]=attack?[[0,0],[-18,-2],[-32,-14],[-30,-31],[-16,-38]]:[[0,0],[-17,-4],[-29,-17],[-28,-33],[-14,-42]];
  let shell="",light="",shadow="";
  for(let i=0;i<4;i++){
    const [x,y]=links[i]!,[u,v]=links[i+1]!;
    const point=(a:number,b:number)=>pt([x+(u-x)*a-(v-y)*b,y+(v-y)*a+(u-x)*b]);
    shell+="M"+point(0,-.26)+"Q"+point(.5,-.57)+" "+point(1,-.23)+"Q"+point(1.18,0)+" "+point(1,.23)+"Q"+point(.5,.54)+" "+point(0,.26)+"Q"+point(-.19,0)+" "+point(0,-.26)+"Z";
    light+="M"+point(.1,-.2)+"Q"+point(.42,-.46)+" "+point(.87,-.23)+"L"+point(.3,-.12)+"Z";
    shadow+="M"+point(.06,.09)+"Q"+point(.46,.35)+" "+point(.97,.01)+"L"+point(.95,.19)+"Q"+point(.46,.45)+" "+point(.06,.22)+"Z";
  }
  return path(shell,"#716963","#251f21",1.25)+tint(light,"#b6aba0")+(low?"":tint(shadow,"#433e40"))
    +group(links[4]!,1,path("M-2 -3C5 -6 13 3 3 12Q7 5 0 3Q-4 1 -2 -3Z","#925329","#281e1c",1.1)
      +tint("M-1 -2Q4 -4 6 2Q3 -1 -1 -2","#f8c57b"),attack?-26:0);
}

export function pelt(base:string) {
  const mid=shadeHex(base,10);
  return {mid,shade:shadeHex(mid,-36),lit:shadeHex(mid,55),ink:shadeHex(mid,-81)};
}
type Coat=ReturnType<typeof pelt>;

export function wolfHead(c:Coat,mood:Mood,low:boolean,eye:string,variation:number) {
  const {mid,shade,lit,ink}=c;
  const bite=mood==="fight", closed=mood==="sleep";
  const ear=variation%3;
  const skull="M-10 -4L-12 -14Q-6 -12 -3 -8Q1 -9 5 -6L9 -2L16 1Q17 4 13 5L5 4Q0 6 -6 8L-5 6L-14 9L-11 5L-17 6Q-15 2 -12 0L-15 0Z";
  const mandible="M-3 3L14 4Q14 10 7 8L2 7L-2 9Z";
  const farEar="M0 -7L"+(7+ear)+" -14L6 -4Z";
  const jaw=group([0,0],1,path(mandible,shade,ink,1)+tint("M1 5L13 5L11 7Z","#311f23")
    +(low?"":path("M9 7L10 5L11 7Z","#fff2ce",ink,.35)),bite?19:0);
  const gaze=closed?line("M.5 -3Q3 0 5 -2",ink,1):
    path("M-1 -4L5 -2Q1 .8 -1 -4Z",eye,ink,.85)+line("M2 -2.8L2.2 -1.7",ink,.7);
  return path(farEar,shade,ink,1.1)+jaw+path(skull,mid,ink,1.2)
    +tint("M-11 -12L-6 -7L-9 -5ZM-14 5Q-8 -1 -3 -1L-6 2L0 0L8 3L3 3L-5 6L-3 4ZM-5 -4Q0 -7 7 -2L2 -2Z",shade)
    +tint("M-13 0L-6 -5L-8 -2Q-2 -9 3 -6L7 -2L0 -5L-4 -2L-3 -4ZM-8 5Q0 -1 5 0L14 2L13 4L4 3L-1 4L0 2Z",lit)
    +gaze+path("M13 1Q19 -1 16 3L14 4Z","#272226",ink,.7)
    +path("M6 4L7 6.7L8 4M11 4.6L12 7L13 4.8","#fff5db",ink,.5)
    +(low?"":line("M-11 2L-7 0M-8 -8L-9 -10M9 2H9.4M11 3H11.3",ink,.45)+line("M14 1.4L15.5 1.2","#fff",.55));
}

// Hông, ức và cổ bám theo các khớp trên bộ xương.
export function wolfBody(j:Rig["j"],c:Coat,low:boolean,shaggy:boolean) {
  const {mid,shade,lit,ink}=c;
  const [x,y]=j.pelvis,[u,v]=j.chest,[h,k]=j.head;
  const a=(dx:number,dy:number)=>pt([x+dx,y+dy]);
  const b=(dx:number,dy:number)=>pt([u+dx,v+dy]);
  const n=(dx:number,dy:number)=>pt([h+dx,k+dy]);
  const d="M"+a(-9,5)+"Q"+a(-12,-11)+" "+a(3,-10)+"Q"+b(-5,-7)+" "+n(-14,-6)+"L"+n(-13,-3)+" "+n(0,-5)+" "+n(1,6)+"Q"+b(9,-5)+" "+b(12,2)+"L"+b(9,1)+" "+b(7,9)+" "+b(5,7)+"Q"+b(1,15)+" "+b(-9,9)+"L"+b(-9,11)+"Q"+a(9,4)+" "+a(-4,8)+"Z";
  const shadow="M"+a(-7,6)+"Q"+a(7,0)+" "+b(-9,4)+"L"+b(-11,1)+" "+b(1,6)+" "+b(8,-5)+" "+b(6,6)+"Q"+b(2,13)+" "+b(-9,8)+"L"+b(-10,9)+" "+a(8,5)+"Z";
  const crest="M"+a(-8,-3)+"Q"+a(-5,-12)+" "+a(5,-9)+"L"+a(1,-7)+" "+b(-8,-8)+" "+b(-15,-4)+" "+a(5,-6)+" "+a(-1,-3)+" "+a(1,-6)+"Z";
  return path(d,mid,ink,1.35)+tint(shadow,shade)+tint(crest,lit)
    +group(j.head,shaggy?1.09:1,path("M-9 -6Q-18 -6 -23 1L-19 0Q-24 3 -26 9L-22 7L-24 13L-18 10Q-19 14 -14 18L-14 14L-9 20L-8 15L-5 17L-3 10L0 11L-2 5L-4 -2Z",mid,ink,.85)
    +tint("M-21 9L-12 2L-15 8L-8 5L-10 10L-4 7L-6 15L-9 12L-10 17L-15 11L-16 14L-17 8Z",shade)
    +tint("M-22 6L-16 0L-19 0Q-15 -5 -8 -4L-12 0L-16 5L-15 2ZM-14 9L-10 6L-12 10L-7 8L-8 13Z",lit))
    +(low?"":line("M"+a(4,-3)+"l-3 4 6 -3 -1 3M"+b(-10,-2)+"l-4 4 5 -2",shade,.68));
}

export function wolfLegs(j:Rig["j"],c:Coat,low:boolean,far:boolean,claws:boolean,hoof:boolean,fur:boolean) {
  const side=far?"R":"L";
  const {mid,lit,shade,ink}=c;
  let legs="",shadow="",shine="",nails="",seams="";
  for(const front of [false,true]){
    const [x,y]=front?j[`shoulder${side}`]:j[`hip${side}`];
    const [u,v]=front?j[`hand${side}`]:j[`foot${side}`];
    const a=(dx:number,dy:number)=>pt([x+dx,y+dy]),p=(dx:number,dy:number)=>pt([u+dx,v+dy]);
    const bend=front?0:-4;
    const knee=front?-3:0;
    legs+="M"+a(-6,1)+"Q"+a(-5,-6)+" "+a(2,-4)+"Q"+a(9,0)+" "+a(4,10)
      +"Q"+p(bend+1,-12)+" "+p(bend+2,-9)+"L"+p(2,-5)+"Q"+p(7,-5)+" "+p(7,0)
      +"L"+p(-2,0)+"Q"+p(bend-3,-8)+" "+p(bend-2,-11)+"L"+a(knee-3,10)+" "+a(-7,12)+"Z";
    seams+="M"+a(-5,8)+"L"+a(-7,0)+" "+a(-4,-6)+" "+a(2,-6)+" "+a(7,-2)+" "+a(4,7)+" "+a(2,2)+" "+a(0,7)+"Z";
    shadow+="M"+a(4,0)+"Q"+a(6,6)+" "+a(3,10)+"Q"+p(bend,-12)+" "+p(bend+1,-9)+"L"+p(1,-5)+" "+p(5,-4)+" "+p(-1,-2)+" "+p(bend-1,-10)+" "+a(-2,9)+" "+a(0,10)+"Z";
    shine+="M"+a(-5,7)+"Q"+a(-5,-3)+" "+a(2,-3)+"L"+a(-2,3)+" "+a(0,2)+" "+a(-4,9)+"ZM"+p(-2,-3)+"q4 -3 7 0Z";
    if(hoof)nails+="M"+p(-2,-4)+"l5 -1 3 5h-8Z";
    else if(!low||front&&claws)for(const dx of [0,3,6])nails+="M"+p(dx,-3)+(front&&claws?"q4 0 3 4l-3 -3Z":"l2 3 -2 -1Z");
  }
  const tufts=low||far||!fur?"":frontTufts(j.shoulderL)+frontTufts(j.hipL);
  function frontTufts(root:P){
    return "M"+pt(root)+"m-4 1q3 -5 7 -3l-3 1 2 1 -4 2 1 -3ZM"+pt(root)+"m-4 7l-1 3 5 -4 -2 4 4 -4 -1 5 -5 3 1 -3 -3 1Z";
  }
  return path(legs,far?shade:mid,ink,1.2)+(!far?tint(seams,mid)+tint(shadow,shade)+tint(shine,lit)+(tufts?tint(tufts,shade):""):"")
    +(nails?path(nails,"#694833",ink,.65):"");
}

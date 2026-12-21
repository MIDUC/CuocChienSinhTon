import { group, line, oval, path, tint } from "./genePaths.js";
import { shadeHex } from "./rig.js";
import type { Mood } from "./anime.js";
import type { pelt } from "./wildlife.js";

type Coat = ReturnType<typeof pelt>;
export type Skull = "dragon"|"bird"|"bat"|"deer"|"cat"|"lion"|"ant"|"spider";
const bone="#fff0cd", gold="#eaa139";

// Đầu nghiêng nhẹ sang phải. Gốc hàm nằm ngay dưới mắt để mở miệng khi lao tới.
export function animalHead(kind:Skull,c:Coat,mood:Mood,low:boolean,eye:string,variation:number){
  const {mid,lit,shade,ink}=c;
  const bite=mood==="fight";
  const shell=(d:string,fill=mid,w=1.15)=>path(d,fill,ink,w);
  const pupil=eye==="#1b1b1b"?"#ffc03b":eye;
  const gaze=(x:number,y:number)=>group([x,y],.95+.035*(variation%4),
    mood==="sleep"?line("M-3 0Q0 3 3 0",ink,1.1):
    shell(bite?"M-4 -2L3 0Q0 4 -4 -2Z":"M-3 -1Q1 -2 3 0Q0 4 -3 -1Z",pupil,.75)
    +tint(oval(.6,0,.8,1.35),ink)+(low?"":tint(oval(-.3,-.7,.53),"white")));
  const jaw=(d:string,fill:string)=>group([0,2],1,shell(d,fill,.95),bite?19:0);
  if(kind==="dragon"){
    const horns="M-6 -4Q-14 -8 -19 -19Q-11 -12 -2 -12L-6 -16L5 -10L1 -19L10 -8Z";
    const cheek="M-6 -8L-20 -10L-14 -4L-19 -3L-12 1L-17 4L-7 7Z";
    return shell(horns,bone)+shell(cheek,shade)
      +jaw("M-5 -1L17 1Q16 7 9 7L1 6L-5 9Z",bone)
      +shell("M-11 -5L-5 -11Q2 -13 8 -7L11 -3L17 -2L19 0L17 4L9 4L5 3L0 6L-9 8L-6 4L-13 3L-9 0L-14 -3Z")
      +tint("M-12 -3L-3 -4L-5 -1L3 -2L-1 3L8 1L1 5L-7 6L-4 3L-11 2L-7 0Z",shade)
      +tint("M-9 -6L-4 -10Q3 -12 8 -6L3 -8L-3 -5L-2 -8ZM6 -5L11 -2L17 -1L13 0L10 0ZM-5 -6L3 -6L6 -4L2 -5Z",lit)
      +gaze(3,-3)+tint("M13 .5Q14 -1 16 0L14 1.3Z",ink)
      +shell("M6 3L7 7L9 4M12 4L13 6L14 4",bone,.55)
      +(low?"":line("M-12 -12L-10 -10M-9 -12L-7 -9M-8 -1L-5 1L-2 0M-4 -6L2 -7L6 -5M-6 4L-2 3L0 1M10 6H15",ink,.57));
  }
  if(kind==="bird"){
    return shell("M-10 -4L-17 -11L-9 -10L-14 -16Q-9 -17 0 -11Q8 -11 10 -3L8 4L3 11L1 8L-5 14L-5 9L-13 12L-10 6L-16 7L-11 1L-15 0Z")
      +tint("M-12 5L-3 -4L9 -3L5 3L-1 9L0 5L-9 9L-6 4Z",shade)
      +tint("M-12 -14Q-3 -11 1 -9Q6 -9 9 -4L3 -6L-6 -2L-3 -6L-12 -9L-6 -9ZM-7 5L2 1L7 3L1 8L2 5L-4 9L-2 5Z",lit)
      +gaze(3,-2.5)+jaw("M3 0L15 1Q10 7 5 4Z","#b76225")
      +shell("M8 -4Q19 -3 17 6Q14 2 5 2Z",gold)
      +tint("M9 -3L14 -1L8 0Z",bone)+tint(oval(10,-1,.9,.45),ink);
  }
  if(kind==="spider"||kind==="ant"){
    const spider=kind==="spider";
    const eyes=spider?oval(-5,-1,2.9,3.6)+oval(2,-1,3.5,4)+oval(-7,-6,1.2)+oval(-2,-7,1.4)+oval(3,-7,1.2)+oval(7,-4,1.1):oval(-1,-2,5.1,6.2)+oval(8,-3,2.4,4.2);
    return (spider?"":line("M-4 -6Q-9 -20 -16 -20M5 -7Q7 -18 15 -20",ink,1.3)+tint(oval(-16,-20,1.6)+oval(15,-20,1.6),ink))
      +shell("M-11 -2C-11 -15 9 -15 11 -3Q13 7 3 9Q-10 10 -11 -2Z")
      +tint("M-10 -3Q-4 6 10 1Q8 11 -3 7Z",shade)+tint("M-9 -5Q-5 -13 5 -9Q-5 -9 -9 -2Z",lit)
      +shell(eyes,"#292333",.8)+tint(spider?oval(-6,-2,1)+oval(1,-2,1.4):oval(-2,-4,1.9,2.3)+oval(8,-5,.9),"#dcfcff")
      +shell(spider?"M-6 5Q-1 3 1 13Q-5 11 -6 5ZM4 5Q9 3 7 12L4 9Z":
        "M-1 5Q1 15 11 11L5 5ZM8 4L14 9L14 4Z",spider?bone:shade,.9)
      +(low?"":line("M-5 0L-3 2M1 1L4 -1","#9fb7d7",.66));
  }
  if(kind==="bat"){
    return shell("M-9 0L-14 -19Q-2 -17 0 -9Q6 -19 13 -18L9 -1Z")
      +tint("M-9 -4L-12 -16L-4 -9M4 -8L11 -16L8 -5Z","#e697a9")
      +shell("M-10 -5Q0 -14 10 -4L12 3L8 9L-1 10L-10 6L-7 4L-13 3Z")
      +tint("M-10 1L-2 -4L-4 2L5 1L-2 8Z",shade)+tint("M-7 -5Q0 -10 7 -5L2 -6L-5 -2Z",lit)
      +gaze(1,-1)+shell("M5 1L9 -3L13 2L9 5Z","#c3808a",.85)
      +shell("M3 5L5 10L7 5M8 5L10 9L11 5",bone,.6);
  }
  const deer=kind==="deer",lion=kind==="lion";
  const rack="M-5 -6Q-18 -13 -19 -23L-13 -17L-15 -28L-10 -19L-6 -24L-8 -15L-1 -9L5 -16L6 -26L9 -20L15 -25L10 -15L16 -16L7 -11L3 -6Z";
  const mane="M-5 -14Q-19 -15 -20 -4L-16 -6Q-22 3 -19 11L-15 8Q-14 16 -7 19L-6 15L1 22L3 17L7 19L13 7L10 -7Q5 -16 -5 -14Z";
  return (deer?shell(rack,"#edc38b",1):lion?shell(mane,"#974521")
    +tint("M-18 -3Q-14 -15 -4 -13Q6 -14 10 -6L1 -8L-14 3L-12 -4ZM-15 6L-9 1L-10 9L-5 7L-2 15L-9 12L-11 14Z","#d97b28"):"")
    +shell(deer?"M-6 -3Q-16 -2 -18 -10Q-9 -12 -3 -7L9 -14Q13 -6 6 -2Z":
      "M-8 -3C-18 -12 -8 -16 -3 -9L5 -8Q14 -15 9 -3Z")
    +shell(deer?"M-9 -4Q-5 -13 5 -8L9 -2L15 4L12 9L5 7L-4 6L-9 1Z":
      "M-11 -3Q-9 -11 0 -10Q8 -10 10 -2L14 2L10 9L3 10L-7 7L-11 3L-8 3L-13 1Z")
    +tint("M-9 -3L-1 -5L-5 -1L1 -1L-5 5L-9 2L-6 1ZM1 -3L9 -3L4 1Z",shade)
    +tint("M-7 -6Q-3 -11 4 -8L7 -5L2 -6L-5 -3ZM-3 5Q1 0 7 2L13 4L10 8L4 7Z",deer?lit:bone)
    +gaze(3,-2)+tint(deer?"M11 2L15 4L14 6L11 5Z":"M7 2L14 2L11 5Z",ink)
    +line("M10 5Q8 7 4 5",ink,.8)
    +(deer?"":shell("M5 6L6 9L7 6",bone,.5))
    +(!lion&&!deer?tint(oval(-6,-4,1.2)+oval(-2,-7,1.3)+oval(-3,1,1)+oval(-7,2,1.2)+oval(2,-7,1),ink):"");
}

// Lông bay chia thành ba tầng. Màng da căng theo từng đốt ngón.
export function flight(kind:"feather"|"fallen"|"dragon"|"bat",base:string,ink:string,low:boolean,far:boolean,aura?:string){
  const plume=kind==="feather"||kind==="fallen",bat=kind==="bat";
  const color=kind==="feather"?"#fff1d3":kind==="fallen"?"#836591":bat?"#9972b0":shadeHex(base,6);
  const mid=far?shadeHex(color,-22):color,shadow=shadeHex(mid,-31),light=shadeHex(mid,57);
  const shape=plume?"M2 4Q-4 -17 -22 -24Q-40 -29 -51 -50Q-52 -34 -41 -25L-56 -36Q-54 -24 -41 -17L-53 -21Q-52 -14 -38 -8L-47 -11Q-40 -1 -30 0L-34 1Q-25 7 -16 5Q-7 10 2 4Z":
    bat?"M1 3Q-16 -14 -15 -43Q-46 -30 -54 7Q-43 -5 -32 6Q-24 -1 -15 10Q-8 3 1 5Z":
    "M2 4Q-13 -11 -20 -38L-19 -48L-27 -39Q-53 -25 -59 -2Q-43 -13 -37 4Q-24 -7 -18 9Q-9 3 2 6Z";
  let art=(aura&&!far?line(shape,aura,3):"")+path(shape,mid,ink,1.35);
  if(plume){
    art+=tint("M-3 4Q-19 -11 -29 -10L-24 -6Q-36 -9 -46 -16L-38 -9L-31 -6L-36 -5L-20 2L-23 3Q-14 2 -9 5Z",shadow);
    if(!low&&!far)art+=line("M-5 3Q-18 -13 -31 -15L-27 -12Q-42 -19 -48 -30M-15 1Q-32 -4 -41 -12M-25 1L-35 -4M-17 -12L-25 -21M-32 -20L-42 -27",shadow,1.1)
      +tint("M-44 -33Q-35 -24 -24 -22Q-7 -16 -4 -4L-15 -13L-13 -9L-24 -17L-20 -12L-31 -19Z",light)
      +line("M-4 0Q-10 -14 -22 -17L-19 -14Q-29 -17 -36 -23",ink,.68);
  }else{
    const ribs=bat?"M-53 5Q-43 -19 -15 -42Q-33 -19 -32 6M-15 -42Q-21 -14 -15 9":
      "M-58 -3Q-45 -26 -24 -38Q-38 -19 -37 3M-24 -38Q-26 -16 -18 8";
    art+=tint(bat?"M-15 -41Q-15 -12 -1 4L-10 4L-15 8Q-21 -19 -15 -41M-33 4L-41 0L-36 -13Z":
      "M-22 -40Q-15 -10 0 4L-12 4L-18 7Q-26 -13 -22 -40M-38 2L-45 -7L-38 -17Z",shadow);
    art+=line(ribs,ink,low?1.2:1);
    if(!low&&!far)art+=line(bat?"M-2 1Q-16 -17 -16 -39Q-30 -28 -41 -16M-18 -32Q-29 -16 -30 0":
      "M-3 1Q-19 -17 -22 -38Q-40 -28 -49 -16M-24 -34Q-32 -21 -35 -4",light,1.8)
      +path(bat?"M-19 -40L-12 -48L-15 -37Z":"M-25 -38L-19 -48L-21 -37Z",bone,ink,.8);
  }
  return art;
}

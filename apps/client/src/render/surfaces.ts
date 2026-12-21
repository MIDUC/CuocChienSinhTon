import { group, line, oval, path, tint } from "./genePaths.js";
import type { pelt } from "./wildlife.js";
import type { ComposedVisual } from "@gameque/shared";

type Coat=ReturnType<typeof pelt>;

// Từng phiến ôm theo vòm lưng, phần dưới để lộ màu da giữa các đốt.
export function bonePlates(low:boolean,ink:string,bug:boolean) {
  const plates="M-11 -4Q-8 -12 -3 -10L-1 -4L-6 2L-8 -4ZM-4 -8Q-1 -13 4 -11L6 -4L1 2L-1 -5ZM3 -9Q7 -13 11 -10L14 -3L9 2L7 -5Z";
  return group([0,bug?0:-1],bug?.88:1,path(plates,"#eedaba",ink,1)
    +tint("M-10 -5L-4 -9L-6 0L-8 -5ZM-3 -8L3 -10L1 0L0 -6ZM5 -9L10 -9L9 0L7 -6Z","#ac8668")
    +(low?"":line("M-9 -7L-5 -9M-2 -10L2 -10M6 -10H9","#fff8eb",1.6)));
}

export function carapace(c:Coat,low:boolean,spider:boolean){
  const {mid,ink,shade,lit}=c;
  const abdomen=spider?"M-17 -3C-16 -21 8 -18 11 -4Q19 -13 25 -5Q33 7 15 7L10 4C0 17 -17 12 -17 -3Z":
    "M-15 -3C-15 -15 3 -15 10 -4L15 -2Q20 -12 28 -5C37 4 22 13 15 3L9 2Q-9 15 -15 -3Z";
  return path(abdomen,mid,ink,1.4)
    +tint("M-14 -4Q-7 7 10 -3L8 2Q-9 14 -14 -4ZM16 0Q22 4 29 -2Q28 9 16 3Z",shade)
    +tint("M-12 -5Q-9 -12 0 -9Q-6 -8 -9 -4ZM18 -3Q21 -8 26 -5L21 -3Z",lit)
    +(low?"":line("M-6 -10Q3 -4 -3 6M1 -9Q9 -3 4 4M17 -4Q21 1 18 4",ink,.75)
      +tint(spider?"M-13 -6L-6 -8L-8 -4L-5 0L-10 -1Z":oval(-7,-6,1.8,1),spider?"#e4b98a":"#fff"));
}

// Hình thể nguyên tố vẫn dùng khớp người, nhưng có đường bao vai và sọ riêng.
export function elemental(kind:NonNullable<ComposedVisual["materialKind"]>,c:Coat,low:boolean,head:boolean){
  const {mid,ink,shade,lit}=c;
  const shell=(d:string,color=mid)=>path(d,color,ink,1.1);
  const wood=kind==="wood", crystal=kind==="crystal";
  if(!head){
    if(wood)return shell("M-9 -7Q-22 -7 -21 -17Q-11 -18 -8 -11Q-10 -19 -3 -23L2 -10Q10 -21 19 -16L12 -6L17 0L4 2L-1 9L-7 2L-18 0Z","#41724a")
      +tint("M-20 -16L-6 -6L-9 -12L-1 -4L-4 -20L3 -9L15 -15L5 -3Z","#a4cf67")
      +line("M-16 -10L-4 -2L-1 3L11 -9",ink,.8);
    if(crystal)return shell("M-18 1L-25 -15L-17 -11L-15 -23L-7 -12L-2 -15L8 -10L17 -20L16 -10L22 -8L15 3L3 8L-6 5Z")
      +tint("M-24 -14L-16 -7L-13 2L-20 -5ZM-15 -22L-9 -6L-15 -4ZM16 -18L10 -6L13 -3ZM2 -8L8 -1L2 6L-3 -2Z","#dffffd")
      +tint("M-16 -11L-11 1L-5 -6L1 7L-6 4L-14 2ZM8 -2L16 -9L12 3L3 7Z",shade);
    return shell("M-23 -1L-19 -13L-11 -17L-4 -9L7 -9L13 -15L22 -9L24 0L14 2L6 9L-6 7L-13 1Z")
      +tint("M-22 -1L-11 -5L-5 -8L1 1L15 -5L22 0L12 1L5 8L-10 4Z",shade)
      +tint("M-21 -6L-18 -12L-11 -16L-8 -11ZM8 -8L13 -14L21 -9L13 -10Z",lit)
      +(low?"":line("M-13 -15L-15 -9L-10 -8L-12 0M6 -8L2 -1L5 6M14 -9L18 -4L15 1",ink,1));
  }
  const crown=wood?"M-9 -5L-12 -21L-9 -16L-4 -19L-7 -13L-3 -6L5 -12L6 -21L9 -15L14 -18L9 -8L6 -4Z":
    crystal?"M-11 -2L-15 -15L-7 -12L-3 -22L3 -13L11 -18L10 -4Z":"M-11 -3L-9 -11L-3 -14L6 -13L12 -7L11 0Z";
  const mask=wood?"M-11 -6L-2 -11L10 -6L9 4L3 11L0 8L-3 11L-9 5Z":
    crystal?"M-10 -6L-1 -12L11 -5L9 4L2 12L-8 6Z":"M-13 -4L-8 -10L9 -8L13 -3L10 8L5 11L-8 9L-12 4Z";
  return shell(crown)+shell(mask)+tint("M-10 -4L-4 -8L-4 1L2 8L-7 5ZM5 3L10 -2L8 5L3 8Z",shade)
    +tint(crystal?"M-3 -20L1 -11L-4 -7ZM-6 -6L1 -11L8 -6L1 -7L3 2Z":"M-8 -6L-4 -9L7 -7L-1 -5Z",lit)
    +path("M-8 -3L0 -1L-6 1ZM4 -1L10 -3L7 1Z",wood?"#c5ff75":"#cbffff",ink,.9)
    +(wood?shell("M-7 -13Q-17 -11 -20 -20Q-11 -21 -7 -13ZM8 -12Q10 -22 18 -21Q16 -12 8 -12Z","#76ac4d"):"")
    +(low?"":line(wood?"M-7 2L-4 4L-3 8M6 2L3 6L3 9":"M-7 2L-2 5L6 4M-5 6L-3 8",ink,.7));
}

export function mantle(c:Coat,fallen:boolean,fur:boolean,low:boolean){
  const {shade,lit,mid,ink}=c;
  const edge=fallen?"#efb34d":fur?lit:"#e6cca2";
  if(low)return path("M-14 -5L0 -6L10 -8L15 -3L3 10L-7 5L-16 4Z",shade,edge,1);
  return path("M-14 -5Q-6 -11 0 -6L9 -8L15 -3L11 3L6 2L3 11L-2 6L-7 9L-10 3L-16 4Z",shade,ink,1.1)
    +tint("M-13 -4L-6 -6L2 0L11 -6L8 0L4 1L3 8L-4 2L-5 6Z",mid)
    +line("M-12 -5L0 2L10 -5",edge,1.5)
    +(low?"":path("M-3 1L1 -2L5 1L1 6Z",edge,ink,.8));
}

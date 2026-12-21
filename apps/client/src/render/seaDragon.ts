import { group, line, oval, path, tint } from "./genePaths.js";
import { shadeHex } from "./rig.js";
import type { Mood } from "./anime.js";

const ink="#251c25", ivory="#fff1cf", stripe="#31222a";

// Sọc ở trán, má và tai đi cùng đầu thú kể cả khi ghép thân dưới khác.
export function tigerHead(mood:Mood,low:boolean,seed:number){
  const attack=mood==="fight";
  const fur="#ed882c",light="#ffc05a";
  const shell=(d:string,color=fur,w=1)=>path(d,color,ink,w);
  const ears="M-13 -4C-22 -14 -14 -22 -5 -14L1 -13C7 -22 16 -17 11 -7Z";
  const head="M-14 -4Q-14 -14 -3 -15Q9 -16 12 -7L13 -4L16 -1L15 4L11 8L5 11L-1 10L-6 14L-6 10L-15 13L-13 8L-19 8L-15 3L-20 1Z";
  const jaw=group([1,2],1,shell("M-6 1Q7 -3 13 1L11 8Q7 13 0 9L-4 6Z",ivory)+tint("M-4 2L12 1L10 7Q4 10 -4 2Z","#54212b")+
    (attack?tint("M2 6Q6 4 10 7L7 8Z","#ec7975"):""),attack?19:0);
  const eyes=mood==="sleep"?line("M-5 -4Q-2 -1 2 -3M8 -4L11 -5",ink,.85):
    shell("M-6 -6Q-2 -6 2 -3Q-4 0 -6 -6ZM8 -4L11 -7Q12 -3 9 -2Z","#ffdb48",.8)+
    tint(oval(-1.5,-3.8,.75,1.42)+oval(10,-4.5,.55,1.1),ink);
  return shell(ears,stripe)+tint("M-14 -9Q-18 -18 -7 -13L-9 -8ZM4 -12Q13 -19 10 -9Z","#e5997e")
    +shell(head)+tint("M-18 1L-7 -6L-11 0L-4 -3L1 8L-5 11L-4 7L-13 11L-11 5L-17 6L-13 2Z","#b34d21")
    +tint("M-12 -6Q-10 -13 -1 -14Q8 -14 10 -8L3 -10L-4 -8L-3 -11ZM2 -6L7 -7L9 -1L4 1Z",light)
    +tint("M-15 3L-6 -2L0 -1L4 4L-3 10L-3 6L-12 11L-10 6L-16 7L-10 2ZM-9 -7Q-6 -11 2 -6L-5 -7L-2 -5ZM8 -6L9 -9L12 -9Z",ivory)
    +tint("M-14 -6L-7 -5L-11 -3L-6 -1L-15 -2L-12 -4ZM-17 1L-8 0L-12 2ZM-14 5L-5 2L-8 5ZM-11 9L-5 6L-9 10ZM-9 -12L-1 -9L-5 -13ZM7 -12L10 -10L6 -8Z",stripe)
    +group([seed%3*.26,0],1,tint("M-4 -14L1 -12L5 -14L2 -10L5 -10L2 -8L3 -6L-2 -10L0 -10Z",stripe))
    +eyes+jaw+shell("M-2 0Q3 -3 7 0Q14 -3 16 2Q18 7 11 6L8 5Q4 9 -2 5L-5 6L-3 3L-7 3Z",ivory,.8)
    +shell("M4 0Q9 -2 13 0L9 3L7 3Z","#5e3433",.75)
    +shell("M1 6Q2 10 4 11L5 6M12 6L13 10L15 5",ivory,.67)
    +(low?"":line("M8 3L8 5M3 3H3.4M0 2H.4M1 4H1.4M12 3H12.4M-2 3Q-14 2 -21 6M-2 4Q-13 5 -18 11",ink,.48)
      +tint(oval(-2.2,-4.5,.55)+oval(9.6,-5,.42),"#fff"));
}

// Cuộn bụng rồng đặt lên gốc tám xúc tu, cổ nối từ vai đến sau hàm.
export function scaledMantle(base:string,low:boolean){
  const jade=shadeHex(base,6),shade=shadeHex(base,-41),lit=shadeHex(base,52);
  const crest="M-15 -16Q-28 -20 -32 -31L-25 -28L-31 -41L-23 -36L-24 -49L-19 -45L-17 -57L-11 -51L-6 -61L1 -52L9 -56L12 -43Z";
  const body="M-18 -11C-33 -21 -25 -48 -8 -51Q6 -55 17 -47L22 -34Q8 -37 5 -29Q22 -30 23 -17Q20 -8 7 -10L-3 -7Z";
  return path(crest,"#dd8231",ink,1.5)
    +tint("M-29 -38L-20 -32L-23 -46L-17 -40L-16 -53L-10 -48L-6 -57L-4 -48Z","#ffdb80")
    +path(body,jade,ink,1.65)
    +tint("M-22 -35Q-20 -24 -9 -24Q-2 -37 12 -36L5 -29Q16 -30 21 -20L15 -14L-9 -10L-20 -16Z",shade)
    +tint("M-23 -30Q-19 -52 2 -50L-4 -46L-2 -45L-13 -41L-11 -39L-19 -36Z",lit)
    +path("M-11 -24Q-3 -45 16 -42L19 -34Q9 -37 5 -29Q1 -20 -11 -16Z","#f7d596",ink,1.1)
    +line("M-8 -29L1 -24M-4 -34L5 -29M1 -38L9 -33M7 -41L13 -35",ink,.85)
    +(low?"":line("M-22 -30q3 5 6 0q3 5 6 0M-20 -35q3 5 6 0q3 5 6 0M-15 -40q3 5 6 0q3 5 6 0M-9 -44q3 5 6 0q3 5 6 0M-22 -24q3 5 6 0M7 -25q3 5 6 0",shade,1.2)
      +line("M-20 -36L-17 -34M-14 -41L-11 -39M-9 -45L-6 -43M-19 -30L-16 -28",ivory,.87));
}

// Hai hàng, mỗi hàng bốn tua. Tua ngoài nhấc cao khi tấn công.
export function seaArms(base:string,low:boolean,attack:boolean,front:boolean){
  const color=shadeHex(base,front?2:-36);
  const left=front?"M-1 -22C-24 -26 -21 -6 -32 -10C-41 -14 -39 -3 -35 -6C-28 -3 -22 -1 -14 -9L-5 -11Z":
    "M-6 -22C-16 -31 -29 -19 -32 -30C-34 -37 -27 -40 -31 -43C-39 -43 -45 -28 -37 -21C-30 -14 -21 -23 -10 -13Z";
  const inner=front?"M1 -19C-14 -23 -11 -4 -18 -5C-26 -8 -29 2 -22 0C-17 -3 -15 7 -1 -5L4 -11Z":
    "M-6 -16C-20 -17 -26 -16 -35 -9C-43 -3 -52 -12 -47 -17C-45 -19 -44 -14 -42 -15C-36 -16 -27 -33 -6 -22Z";
  let art="";
  for(const side of [-1,1]){
    if(low){
      art+='<g transform="scale('+side+' 1)">'+path(left+inner,color,ink,1.35)+'</g>';
      continue;
    }
    art+='<g transform="scale('+side+' 1)">'+group([0,0],1,path(left,color,ink,1.35),front?0:attack?12:side===1?4:-5)
      +path(inner,color,ink,1.25)+(!front?line("M-34 -22Q-40 -28 -35 -37M-45 -10Q-39 -6 -32 -15","#f4a46d",2)
        +tint(oval(-35,-24,1.15)+oval(-37,-28,1)+oval(-37,-32,.8)+oval(-42,-9,.9)+oval(-38,-10,1)+oval(-35,-12,.75),ivory):tint("M-22 -8Q-13 -23 -8 -18L-12 -15L-11 -18ZM-11 -4Q-10 -14 -3 -16L-6 -10Z",shadeHex(color,54))
      +line("M-31 -7Q-24 -2 -17 -10M-17 -2Q-11 0 -7 -6","#ef976d",2.5)
      +tint(oval(-29,-6,1.1)+oval(-25,-5,1)+oval(-21,-7,.92)+oval(-14,-1,1.2)+oval(-10,-3,1),ivory))+"</g>";
  }
  return art;
}

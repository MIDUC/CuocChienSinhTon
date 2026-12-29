import { MONSTERS } from "../../../server/src/clan/monsters.js";

const sources = [
  new URL("./atlas/mobs0.webp",import.meta.url),new URL("./atlas/mobs1.webp",import.meta.url),
  new URL("./atlas/mobs2.webp",import.meta.url),new URL("./atlas/mobs3.webp",import.meta.url)
];
const art: HTMLCanvasElement[] = [], urls: string[] = [];
const index = new Map(MONSTERS.map((n,i)=>[n,i]));
export const monsterArt=(name:string)=>art[index.get(name) ?? -1];
export const monsterIcon=(n:number)=>{const i=n%MONSTERS.length;return urls[i] ? `<img class="mob-art" alt="${MONSTERS[i]}" src="${urls[i]}">` : "";};
let loading:Promise<void>|undefined;
export function loadMonsters(){
  return loading ??= Promise.all(sources.map(async (src,k)=>{
    const atlas=new Image();atlas.src=src.href;await atlas.decode();
    const jobs: Promise<void>[]=[];
    for(let i=0;i<25;i++){
      const id=k*25+i, tile=document.createElement("canvas");
      tile.width=tile.height=144;
      const ctx=tile.getContext("2d",{willReadFrequently:true})!;
      const w=atlas.width/5,h=atlas.height/5;
      ctx.drawImage(atlas,w*(i%5),h*Math.floor(i/5),w,h,0,0,144,144);
      // Bỏ lớp sương bán trong suốt ngoài nét vẽ để không lộ ô vuông trên sân.
      const im=ctx.getImageData(0,0,144,144),d=im.data;
      for(let p=3;p<d.length;p+=4){
        const a=d[p]!;
        d[p]=k===0 ? (a-210)*12 : (a-65)*1.4;
      }
      // Loại mảnh nhỏ dính mép ô từ hình kế bên, giữ nguyên các chi tiết rời bên trong.
      const seen=new Uint8Array(144*144);
      for(let z=0;z<144;z++)for(const edge of [z,143*144+z,z*144,z*144+143]){
        if(seen[edge] || !d[edge*4+3])continue;
        const group=[edge];seen[edge]=1;
        for(let j=0;j<group.length;j++){
          const p=group[j]!;
          for(const q of [p-144,p+144,p-1,p+1]){
            if(Math.abs(q%144-p%144)>1 || seen[q] || !d[q*4+3])continue;
            group.push(q);seen[q]=1;
          }
        }
        if(group.length<360)for(const p of group)d[p*4+3]=0;
      }
      ctx.putImageData(im,0,0);art[id]=tile;
      jobs.push(new Promise<void>(resolve=>tile.toBlob(blob=>{if(blob)urls[id]=URL.createObjectURL(blob);resolve();})));
    }
    await Promise.all(jobs);
  })).then(()=>{});
}

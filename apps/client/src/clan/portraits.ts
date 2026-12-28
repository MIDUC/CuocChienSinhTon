import {auraStyle,loadGuardians} from "./aura.js";
import {stamp} from "./spirit.js";
import { Rectangle, Texture } from "pixi.js";
import { WORK_FROM, WORK_TO } from "../../../server/src/clan/rules.js";

const sheets = [
  new URL("../../../../design/nguoi/01-nguoi-lon.png", import.meta.url).href,
  new URL("../../../../design/nguoi/01b-nguoi-lon.png", import.meta.url).href,
];
const frames = new Map<number, Texture>();
let sheet: HTMLCanvasElement | undefined;
const width = 128, height = 256;

/** Mỗi bảng có hai hàng nam, nữ. Cột cuối mỗi hàng là người cao tuổi. */
export function model(id: number, male: boolean, elder: boolean): number {
  const n = Math.imul(id, 0x9e3779b1) >>> 0;
  return (n >>> 31) * 10 + (male ? 0 : 5) + (elder ? 4 : (n >>> 29) & 3);
}

export interface Appearance { id:number; sex:number; age:number }
export const portraitIndex=(p:Appearance)=>model(p.id,!!p.sex,p.age>=WORK_TO);

/** Mỗi hàng mười ảnh: năm nam rồi năm nữ, xem model(). */
export const maleLook=(index:number)=>index%10<5;

/** Dùng cùng khung hình với thẻ Dân, kể cả khi đội hình đổi hàng. */
export function drawCitizen(c:CanvasRenderingContext2D,index:number,clock:number,moving:boolean,attack:number,cast:number,hurt:number,color:string,arm:string,ring=true){
  if(!sheet)return false;
  const x=index%5*width,y=Math.floor(index/5)*height;
  const magic=cast<700,slash=!magic&&attack<510;
  const wind=magic?cast/700:slash?attack/510:0;
  const force=Math.sin(Math.PI*wind)**2;
  const recoil=hurt<320?Math.sin(Math.PI*hurt/320):0;
  const stride=moving?Math.sin(clock/110+index):0;
  if(ring){c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();c.ellipse(0,0,12,3.5,0,0,7);c.stroke();}
  c.translate(force*(slash?8:2)-4*recoil,-Math.abs(stride)*1.4-force*(magic?4:0));
  c.rotate(.16*force-.12*recoil+.025*stride);
  // Hai bàn chân bước ngược pha, áo và đầu giữ nguyên theo ảnh của người này.
  if(moving){
    for(const sign of [-1,1]){
      c.save();c.translate(0,-12);c.rotate(sign*.27*stride);
      c.drawImage(sheet,x+(sign>0?64:0),y+208,64,48,sign>0?0:-16,0,16,12);c.restore();
    }
    c.drawImage(sheet,x,y,width,210,-16,-64,32,52.5);
  }else c.drawImage(sheet,x,y,width,height,-16,-64,32,64);
  if(magic){
    c.translate(12+force*6,-25-force*12);
    c.rotate(wind*5);c.lineWidth=1.6;c.strokeStyle=color;c.fillStyle="#fffacdce";
    c.beginPath();c.arc(0,0,2+8*force,0,7);c.fill();c.stroke();
    for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.fillRect(11*force,-1,5*force,2);}
  }else if(slash){
    c.translate(8,-26);c.rotate(-1.75+2.5*wind);
    c.strokeStyle="#223f51";c.lineWidth=3;c.fillStyle="#fff4b1";
    if(arm==="Cung"){
      c.beginPath();c.arc(0,0,17,-1.25,1.25);c.closePath();c.stroke();
    }else{
      const length=arm==="Giáo"?41:32;
      c.beginPath();c.moveTo(-6,0);c.lineTo(length,0);c.stroke();
      c.beginPath();c.moveTo(4,-2);c.lineTo(length+3,0);c.lineTo(4,2);c.fill();c.fillRect(3,-5,2,10);
      c.globalAlpha*=force;c.strokeStyle="#a7ffffbd";c.lineWidth=5;
      stamp(c,8,10,-9,57,62,-.5,.95);
    }
  }
  return true;
}

export const citizenTexture=(p:Appearance)=>frames.get(portraitIndex(p));

/** Bản đồ chỉ có dân đại diện, không cần tải danh sách từng nhà. */
export function walkerTexture(seed: number, elder: boolean): Texture | undefined {
  return frames.get(model(seed, (seed & 1) !== 0, elder));
}

export function portrait(p: { id: number; sex: number; age: number; realm?: number; way?: number }): string {
  if (p.age < WORK_FROM) return "";
  const i = portraitIndex(p);
  if (!frames.has(i)) return "";
  if(p.realm)return `<i class="villager cultivated" aria-hidden="true" style="${auraStyle(p.realm,p.way??-1,!!p.sex)}"><i style="background-position:${i%5*25}% ${Math.floor(i/5)*100/3}%"></i></i>`;
  return `<i class="villager" aria-hidden="true" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 100 / 3}%"></i>`;
}

/** Khử nền hồng một lần khi vào làng. Pixi và các bảng dùng chung bố cục ảnh. */
async function prepare() {
  const atlas = document.createElement("canvas");
  atlas.width = width * 5; atlas.height = height * 4;
  const ctx = atlas.getContext("2d")!;
  const source = document.createElement("canvas");
  source.width = 1536; source.height = 1024;
  const brush = source.getContext("2d", { willReadFrequently: true })!;
  for (const [sheet, url] of sheets.entries()) {
    const image = new Image(); image.src = url; await image.decode();
    brush.drawImage(image, 0, 0);
    const pixels = brush.getImageData(0, 0, source.width, source.height), d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      const spill = Math.min(d[i]!, d[i + 2]!) - d[i + 1]!;
      if (spill > 100) d[i + 3] = 0;
      else if (spill > 0) { d[i] = d[i]! - spill; d[i + 2] = d[i + 2]! - spill; }
    }
    brush.putImageData(pixels, 0, 0);
    // Tâm từng cột và đường chân đo trên bản vẽ, giữ chênh lệch chiều cao.
    for (const [col, x] of [220, 496, 772, 1040, 1310].entries()) {
      for (const [row, y] of [0, 512].entries()) {
        ctx.drawImage(source, x - 128, y, 256, row ? 512 : 488, col * width, (sheet * 2 + row) * height + (row ? 0 : 12), width, row ? 256 : 244);
      }
    }
  }
  sheet = atlas;
  const texture = Texture.from(atlas);
  document.documentElement.style.setProperty("--villagers", `url("${atlas.toDataURL()}")`);
  for (let i = 0; i < 20; i++) {
    const frame = new Rectangle(i % 5 * width, Math.floor(i / 5) * height, width, height);
    frames.set(i, new Texture({ source: texture.source, frame }));
  }
}

let ready: Promise<void> | undefined;
export function loadPortraits() {
  return ready ??= Promise.all([prepare(),loadGuardians().catch(()=>undefined)]).then(()=>{}).catch(() => { ready = undefined; });
}

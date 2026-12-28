/** Các bảng ảnh dùng chung cho túi sách, diễn võ và chiến đấu. */
const pictures=new Map<number,HTMLCanvasElement>();
const thumbs=new Map<number,string>();
export const extra=(id:number)=>id>=201&&id<=240;
export const spirit=(key:number)=>pictures.get(key);
export const spiritIcon=(key:number)=>thumbs.has(key)?`<img class="painted" alt="" src="${thumbs.get(key)}">`:"";

function canvas(n:number){
  const el=document.createElement("canvas");el.width=el.height=n;return el.getContext("2d")!;
}
async function sheet(url:string,first:number){
  const img=new Image();img.src=url;await img.decode();
  const cols=extra(first)?5:3,rows=extra(first)?4:3,w=img.width/cols,h=img.height/rows;
  for(let i=0;i<cols*rows;i++){
    const key=i+first;
    const n=256,c=canvas(n);
    c.drawImage(img,i%cols*w,Math.floor(i/cols)*h,w,h,0,0,n,n);
    // Làm tan rìa khói một lần để không lộ đường cắt khi xoay và phóng to.
    c.globalCompositeOperation="destination-in";
    const mask=c.createRadialGradient(128,128,0,128,128,132);
    mask.addColorStop(0,"white");mask.addColorStop(.76,"white");mask.addColorStop(1,"transparent");
    c.fillStyle=mask;c.fillRect(0,0,n,n);
    pictures.set(key,c.canvas);
    if(key>=300)continue;
    const icon=canvas(80);icon.drawImage(c.canvas,0,0,80,80);thumbs.set(key,icon.canvas.toDataURL("image/webp",.9));
  }
}
export async function loadSpirit(){
  await Promise.allSettled([
    sheet(new URL("./atlas/phoenix.webp",import.meta.url).href,300),
    sheet(new URL("./atlas/magic.webp",import.meta.url).href,310),
    sheet(new URL("./atlas/spirit.webp",import.meta.url).href,0),
    sheet(new URL("./atlas/arts1.webp",import.meta.url).href,201),
    sheet(new URL("./atlas/arts2.webp",import.meta.url).href,221)
  ]);
}

// Gốc tọa độ ở giữa hình; lật ngang bằng chiều rộng âm.
export function stamp(c:CanvasRenderingContext2D,key:number,x:number,y:number,w:number,h:number,angle:number,alpha:number){
  const pic=spirit(key);if(!pic||alpha<=0)return;
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
  if(w<0)c.scale(-1,1);
  c.drawImage(pic,-Math.abs(w)/2,-h/2,Math.abs(w),h);
  c.restore();
}

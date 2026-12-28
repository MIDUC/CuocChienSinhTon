/** Cắt ảnh một lần lúc vào làng. Tâm hông và đường chân cố định khi chuyển tư thế. */
export const gardens: HTMLCanvasElement[]=[];
export let ginsengImage="";
let stage:HTMLImageElement|undefined;
const poses:HTMLCanvasElement[][]=[];
async function image(src:string){
  const img=new Image(); img.src=src; await img.decode();return img;
}
function surface(w:number,h:number){
  const c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d")!;
}
export async function loadScenes(){
  await Promise.allSettled([
    image(new URL("./atlas/arena.webp",import.meta.url).href).then(img=>{stage=img;}),
    Promise.all([image(new URL("./atlas/gardens.webp",import.meta.url).href),
      image(new URL("./atlas/ginseng.webp",import.meta.url).href).catch(()=>undefined)]).then(([img,pair])=>{
      for(let i=0;i<3;i++){
        const c=surface(256,256);
        c.drawImage(img,i*img.width/3,0,img.width/3,img.height,0,0,256,256);
        if(i===1&&pair){
          // Dựng đúng năm hàng, năm cây mỗi hàng trên nền đất trống.
          c.clearRect(0,0,256,256);
          c.drawImage(pair,0,0,620,600,-11,0,267,256);
          for(let a=0;a<5;a++)for(let b=0;b<5;b++){
            const x=128+(a-b)*24,y=85+(a+b)*14;
            c.fillStyle="#391e1580";c.beginPath();c.ellipse(x,y,11,4,0,0,7);c.fill();
            c.drawImage(pair,726,84,360,432,x-13,y-30,26,31);
          }
          ginsengImage=c.canvas.toDataURL("image/webp",.93);
        }
        gardens[i]=c.canvas;
      }
    }),
    image(new URL("./atlas/motion.webp",import.meta.url).href).then(img=>{
      for(const hue of [0,60,125,205]){
        const row:HTMLCanvasElement[]=[];
        for(let i=0;i<16;i++){
          const c=surface(200,144), x=125*(i%4),y=125*Math.floor(i/4);
          const foot=[121,121,121,121,244,245,242,244,374,374,374,374,498,498,498,498][i]!;
          const center=[66,188,315,440,65,187,304,438,64,184,306,438,64,184,306,438][i]!;
          c.translate(80-center,142-foot);
          c.beginPath();c.rect(x,y,125,125);
          // Mũi kiếm khi đâm vượt qua ranh giới ô kế bên.
          if(i===6||i===7)c.rect(375,165,37,22);
          c.clip("evenodd");c.filter="hue-rotate("+hue+"deg) saturate(140%)";
          c.drawImage(img,0,0,500,500);row.push(c.canvas);
        }
        poses.push(row);
      }
    })
  ]);
}
export function backdrop(c:CanvasRenderingContext2D,w:number,h:number){
  if(!stage)return false;
  const sw=Math.min(stage.width,stage.height*w/h);
  c.drawImage(stage,(stage.width-sw)/2,0,sw,stage.height,0,0,w,h);
  return true;
}
export function warrior(c:CanvasRenderingContext2D,id:number,time:number,walking:boolean,attack:number,cast:number,hurt:number,tint:string){
  const frames=poses[Math.abs(id)%4];if(!frames)return false;
  const magic=cast<700, slash=!magic&&attack<510, recoil=!magic&&!slash&&hurt<245;
  const phase=magic?cast/700:slash?attack/510:0;
  const idx=magic||slash?(magic?8:4)+Math.min(3,Math.floor(phase*4)):recoil?14:walking?Math.floor(time/148+Math.abs(id))%4:12;
  const lunge=Math.sin(phase*Math.PI)**2;
  c.strokeStyle=tint;c.lineWidth=1.8;c.beginPath();c.ellipse(0,0,13,4,0,0,7);c.stroke();
  c.translate((slash?9:3)*lunge-(recoil?4*Math.sin(Math.PI*hurt/245):0),walking?-1.8*Math.abs(Math.sin(time*Math.PI/296)):0);
  c.scale(.5,.5+.007*Math.sin(time/320+id));
  // Hòa ngắn giữa hai nhịp để chân không bật khi đổi hướng vung kiếm.
  const beat=magic||slash?phase*4:time/148+Math.abs(id);
  const blend=Math.max(0,(beat%1-.74)/.26);
  if(blend && (magic||slash||walking&&!recoil)){
    const next=magic||slash?(idx%4===3?12:idx+1):(idx+1)%4;
    const opacity=c.globalAlpha;
    c.globalAlpha=opacity*(1-blend);c.drawImage(frames[idx]!,-80,-142);
    c.globalAlpha=opacity*blend;c.drawImage(frames[next]!,-80,-142);
    c.globalAlpha=opacity;
  }else c.drawImage(frames[idx]!,-80,-142);
  if(slash&&phase>.28&&phase<.84){
    const f=(phase-.28)/.56;
    c.save();c.globalAlpha*=Math.sin(f*Math.PI);c.rotate((f-.5)*1.6);
    c.translate(0,-63);c.fillStyle="#a5fffaa3";c.strokeStyle="#fffce0";c.lineWidth=3;
    c.beginPath();c.moveTo(12,-81);c.bezierCurveTo(144,-57,121,37,37,62);c.bezierCurveTo(104,23,117,-45,12,-81);c.fill();c.stroke();c.restore();
  }
  return true;
}

/** Hiệu ứng cảnh giới: vầng sáng dưới chân, khí thư pháp quanh thân và pháp thân từ Nguyên Anh. */
// Dùng chung một ảnh cho mỗi tổ hợp cảnh giới, hệ tu và giới tính, gốc ở chân (40, 96).
type Ctx=CanvasRenderingContext2D;
type Curve=readonly [number,number,number,number,number,number,number,number];
const colors=["","","#16bba8","#963cf7","#f6b316","#f33328"];
const cache=new Map<number,HTMLCanvasElement>();
let guardians:HTMLImageElement[]=[];
export async function loadGuardians(){
  const images=[new URL("./atlas/aura.webp",import.meta.url).href,new URL("./atlas/aura2.webp",import.meta.url).href].map(src=>{
    const image=new Image();image.src=src;return image;
  });
  await Promise.all(images.map(image=>image.decode()));
  guardians=images;cache.clear();urls.clear();
}
/** Bảng một vẽ Họa và Âm Luật là nữ, tám hệ kia là nam. Bảng hai ngược lại. */
export const guardianSheet=(way:number,male:boolean):0|1=>male===(way!==5&&way!==7)?0:1;
export function auraKey(realm:number,way:number,male:boolean){
  return realm*32+(realm>=4&&way>=0&&way<10?(way+1)*2+(male?1:0):0);
}

const noise=(i:number)=>{const v=Math.sin(i*71.43+12.7)*4312.8;return v-Math.floor(v);};
const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
/** Lực bút: tì đậm lúc vào nét, nhấc mảnh ở giữa, tì lại rồi hất đuôi. */
const press=(t:number)=>smooth(t/.13)*(1-smooth((t-.72)/.28))*(.3+.7*Math.exp(-(((t-.2)/.13)**2))+.55*Math.exp(-(((t-.6)/.14)**2)));

/** Một nét bút lông theo đường cong, đuôi tách thành từng sợi lông khô. */
function brush(c:Ctx,q:Curve,width:number,color:string,alpha:number,seed:number){
  const at=(t:number)=>{
    const s=1-t,a=s*s*s,b=3*s*s*t,d=3*s*t*t,e=t*t*t;
    const dx=3*(s*s*(q[2]-q[0])+2*s*t*(q[4]-q[2])+t*t*(q[6]-q[4])),dy=3*(s*s*(q[3]-q[1])+2*s*t*(q[5]-q[3])+t*t*(q[7]-q[5]));
    const n=Math.hypot(dx,dy)||1;
    return [a*q[0]+b*q[2]+d*q[4]+e*q[6],a*q[1]+b*q[3]+d*q[5]+e*q[7],-dy/n,dx/n] as const;
  };
  c.save();c.fillStyle=c.strokeStyle=color;c.lineCap="round";
  const steps=44,left:[number,number][]=[],right:[number,number][]=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,[x,y,nx,ny]=at(t),w=width*press(t)*(.9+.2*noise(seed+i));
    left.push([x+nx*w*.62,y+ny*w*.62]);right.push([x-nx*w*.38,y-ny*w*.38]);
  }
  c.globalAlpha=alpha;c.beginPath();
  for(const [x,y] of [...left,...right.reverse()])c.lineTo(x,y);
  c.closePath();c.fill();
  // Sợi lông bám theo thân nét rồi xòe ra ở đuôi, sợi nào cũng dừng ở chỗ khác nhau.
  for(let k=0;k<7;k++){
    const side=(k-3)/3,from=.42+.2*noise(seed+k*3),to=.84+.16*noise(seed+k*5+1);
    c.globalAlpha=alpha*(.4+.45*noise(seed+k*7));c.lineWidth=width*(.05+.07*noise(seed+k));
    c.beginPath();
    for(let i=0;i<=16;i++){
      const t=from+(to-from)*i/16,[x,y,nx,ny]=at(t),off=side*width*(.24+.42*smooth((t-.6)/.4));
      c.lineTo(x+nx*off,y+ny*off);
    }
    c.stroke();
  }
  c.restore();
}
/** Viền mực loãng theo màu cảnh giới nằm dưới để nét trắng vẫn rõ trên nền sáng. */
function qi(c:Ctx,q:Curve,width:number,color:string,alpha:number,seed:number){
  brush(c,q,width*1.5,color||"#6f8f96",alpha*.42,seed);
  brush(c,q,width,"#fffffa",alpha,seed);
}
// Nét quấn: vòng qua hông phải ra sau lưng, sang vai trái rồi hất đuôi quá đầu.
const behind:Curve[]=[
  [-25,-7,6,8,46,-20,-4,-43],
  [23,-24,-6,-8,-50,-34,12,-61],
  [-17,-45,-33,-66,2,-82,21,-66],
  [14,-2,40,-12,33,-40,19,-56],
];

export function aura(realm:number,way:number,male:boolean){
  const key=auraKey(realm,way,male);
  const old=cache.get(key);if(old)return old;
  const canvas=document.createElement("canvas");
  canvas.width=240;canvas.height=312;
  const c=canvas.getContext("2d")!;
  c.scale(3,3);c.translate(40,96);
  const sheet=guardians[guardianSheet(way,male)];
  if(realm>=4&&sheet&&key%32){
    const w=sheet.width/5,h=sheet.height/2;
    c.globalAlpha=realm===4?.34:.55;
    c.drawImage(sheet,way%5*w+2,Math.floor(way/5)*h+2,w-4,h-4,-27,-95,54,84);
    c.globalAlpha=1;
  }
  const color=colors[realm]??"";
  if(color){
    c.save();c.scale(1,.29);
    const g=c.createRadialGradient(0,0,0,0,0,27);
    g.addColorStop(0,"#fffff0cc");g.addColorStop(.47,color+"9e");g.addColorStop(1,color+"00");
    c.fillStyle=g;c.fillRect(-27,-27,54,54);c.restore();
    for(const r of [17,20]){
      c.beginPath();c.ellipse(0,0,r,r*.245,0,0,Math.PI*2);
      c.strokeStyle=color+(r===17?"d0":"77");c.lineWidth=r===17?1.6:.8;c.stroke();
      c.strokeStyle="#ffffeeab";c.lineWidth=.52;c.stroke();
    }
    const up=c.createLinearGradient(0,0,0,-28);
    up.addColorStop(0,color+"65");up.addColorStop(1,color+"00");
    c.fillStyle=up;c.fillRect(-13,-28,26,28);
  }
  // Luyện Khí mới có hai nét mảnh. Cảnh giới cao thêm nét ngoài và tì bút đậm hơn.
  // Có pháp thân thì bỏ nét vòng trên đầu để không che mặt.
  for(const j of realm===1?[0,1]:realm>=4?[0,1,3]:[0,1,2,3])qi(c,behind[j]!,realm===1?3.4:4+realm*.25,color,realm===1?.7:.74,realm*40+j*11);
  cache.set(key,canvas);return canvas;
}
const urls=new Map<number,string>();
export function auraStyle(realm:number,way:number,male:boolean){
  const key=auraKey(realm,way,male);
  if(!urls.has(key))urls.set(key,aura(realm,way,male).toDataURL("image/webp",.94));
  return `--aura:url('${urls.get(key)}')`;
}
export function auraBehind(c:Ctx,realm:number,way:number,male:boolean,phase:number){
  c.save();c.globalAlpha*=.91+.09*Math.sin(phase);
  c.drawImage(aura(realm,way,male),-40,-96,80,104);c.restore();
}

/** Nét vắt ngang trước thân, vẽ sẵn một lần cho mỗi cảnh giới vì trận đấu gọi mỗi khung hình. */
const sashes=new Map<number,HTMLCanvasElement>();
function sash(realm:number){
  const old=sashes.get(realm);if(old)return old;
  const canvas=document.createElement("canvas");canvas.width=192;canvas.height=96;
  const c=canvas.getContext("2d")!;c.scale(4,4);c.translate(24,12);
  qi(c,[-20,2,-9,10,8,3,21,-7],realm===1?2.4:3.4,colors[realm]??"",realm===1?.6:.85,realm*17+5);
  sashes.set(realm,canvas);return canvas;
}
export function auraFront(c:Ctx,realm:number,phase:number){
  const image=sash(realm),n=realm===1?1:2;
  for(let j=0;j<n;j++){
    const p=(phase*.12+j*.5)%1;
    c.save();c.globalAlpha*=Math.sin(p*Math.PI);
    // Hai nét lệch pha vắt ngược chiều nhau, thu hẹp dần khi bay lên.
    c.translate(0,-4-42*p);c.scale((j?-1:1)*(1-.25*p),1);
    c.drawImage(image,-24,-12,48,24);c.restore();
  }
}

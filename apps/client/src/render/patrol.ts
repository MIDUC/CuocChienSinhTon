import { GRID, type Landform } from "@gameque/shared";

/** Đường đi ngắn trên mặt ô. Không thay vị trí trong dữ liệu chơi. */
export interface Patrol { dx:number; dy:number; phase:number; duration:number }

export function patrol(id:number,ground:Landform,occupied:Int32Array,nest?:[number,number]){
  const h=Math.imul(id,0x9e3779b1)>>>0;
  const inside=(n:number)=>Math.max(1,Math.min(GRID-2,Math.floor(n)));
  const home=(axis:number,value:number)=>inside(nest?nest[axis]!+value*5-2.5:1+value*(GRID-2));
  let i=home(0,(h&1023)/1024),j=home(1,((h>>>10)&1023)/1024);
  const free=(x:number,y:number)=>{
    const n=y*GRID+x;
    return x>=1&&y>=1&&x<GRID-1&&y<GRID-1&&!occupied[n]&&!ground.obstacle[n];
  };
  if(!free(i,j)){
    let best=Infinity,ax=i,ay=j;
    for(let y=1;y<GRID-1;y++)for(let x=1;x<GRID-1;x++){
      const d=(x-i)**2+(y-j)**2;
      if(d<best&&free(x,y)){best=d;ax=x;ay=y;}
    }
    i=ax;j=ay;
  }
  const start=j*GRID+i;
  let di=0,dj=0;
  for(let n=0;n<4;n++){
    const dir=((h>>>20)+n)%4;
    const a=[1,0,-1,0][dir]!,b=[0,1,0,-1][dir]!;
    let length=0;
    for(let step=1;step<=2;step++){
      const x=i+a*step,y=j+b*step,k=y*GRID+x;
      if(!free(x,y)||ground.level[k]!==ground.level[start]||!!ground.water[k]!==!!ground.water[start])break;
      length=step;
    }
    if(length>Math.abs(di)+Math.abs(dj)){di=a*length;dj=b*length;}
    if(length===2)break;
  }
  // Tọa độ chuẩn hóa trong mặt hình thoi, kể cả khi tổ ở sát góc.
  const motion:Patrol={dx:(di-dj)/GRID,dy:(di+dj)/GRID,phase:h/4294967296,duration:6400+(h%3800)};
  return {i:i+.5,j:j+.5,level:ground.level[start]!,motion};
}

/** Hai chặng đi về, xen kẽ cúi kiếm ăn và ngẩng đầu canh chừng. */
export function patrolPose(route:Patrol,ms:number){
  const t=(ms/route.duration+route.phase)%1;
  const back=t>=.5;
  const local=t% .5;
  const step=Math.min(1,local/.32);
  const distance=(1-Math.cos(step*Math.PI))/2;
  const amount=back?1-distance:distance;
  const stride=step<1?Math.sin(step*Math.PI*6):0;
  const pause=local>.32?Math.sin((local-.32)/.18*Math.PI):0;
  const facing=(back?-1:1)*Math.sign(route.dx||1);
  return {x:route.dx*amount,y:route.dy*amount,facing,
    turn:facing*(stride*.064+pause*(back?-.14:.43)),
    stretch:1+.045*stride-pause*(back?-.06:.19)};
}

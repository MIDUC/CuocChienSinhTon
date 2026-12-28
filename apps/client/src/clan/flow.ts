import {stamp,spirit} from "./spirit.js";
type C=CanvasRenderingContext2D;
const tau=2*Math.PI;
const clip=(x:number)=>Math.max(0,Math.min(1,x));
const ease=(x:number)=>{const n=clip(x);return n*n*(3-2*n);};
// Dùng cùng một dãy khi tua lại để tia sét và giọt mực không đổi vị trí.
function noise(i:number){
  const v=Math.sin(i*71.43+12.7)*4312.8;
  return v-Math.floor(v);
}
export function glow(c:C,x:number,y:number,r:number,tint:string){
  if(r<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+"00");
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function line(c:C,ink:string,width:number){
  c.lineWidth=width;c.strokeStyle=ink;c.stroke();
}
function ring(c:C,r:number,color:string){
  c.beginPath();c.ellipse(0,0,r,r*.26,0,0,tau);line(c,color,1.25);
}
// Kênh dẫn điện phân nhánh ở nhiều thang độ dài. Tia hồi đi theo đúng kênh vừa mở.
type Point=[number,number];
function fracture(a:Point,b:Point,seed:number,depth:number):Point[]{
  const points=[a];
  function split(p:Point,q:Point,n:number,id:number){
    if(!n){points.push(q);return;}
    const f=.39+.22*noise(id),r=(noise(id+123)-.5)*.47;
    const dx=q[0]-p[0],dy=q[1]-p[1];
    const m:Point=[p[0]+dx*f+dy*r,p[1]+dy*f-dx*r];
    split(p,m,n-1,id*2);split(m,q,n-1,id*2+1);
  }
  split(a,b,depth,seed);
  return points;
}
function channel(seed:number){
  const trunk=fracture([noise(seed)*.42-.21,0],[0,1],seed,6);
  const forks:{at:number;path:Point[];thin:boolean}[]=[];
  for(let j=0;j<10;j++){
    const i=6+j*5+Math.floor(noise(seed+j)*4),p=trunk[i]!;
    const k=seed*20+j,side=noise(k)>.46?1:-1;
    const dx=side*(.064+.27*noise(k+43)),dy=Math.min(.98-p[1],.055+.25*noise(k+71));
    const path=fracture(p,[p[0]+dx,p[1]+dy],k,4);
    forks.push({at:i,path,thin:false});
    for(const index of [5,10]){
      const q=path[index]!;
      forks.push({at:i+index*.6,path:fracture(q,[q[0]+dx*.42,q[1]+dy*(index===5?-.18:.74)],k+index,3),thin:true});
    }
  }
  return {trunk,forks};
}
const channels=[channel(31),channel(48),channel(92),channel(67)];
export function lightning(c:C,t:number,top:number,key:number){
  const gold=key===201,purple=key===222;
  const edge=gold?"#ffac38":purple?"#a67aff":"#519cfc";
  const core=gold?"#fff1ab":purple?"#e0ccff":"#c8eeff";
  const h=Math.max(1,-top),width=Math.min(230,h*1.12);
  const leader=clip((t-.215)/.145);
  const pulse=(start:number)=>t<start?0:Math.exp(-(t-start)*26);
  const flash=pulse(.36)+.62*pulse(.487)+(purple?.77*pulse(.624):0);
  const base=c.globalAlpha,fade=1-ease((t-.6)/.35);
  c.save();c.lineCap="round";c.lineJoin="round";
  // Mây che sáng cục bộ, tránh làm tối cả chiến trường khi nhiều người cùng gọi sét.
  c.save();c.translate(0,top*.64);c.scale(1,(h+44)/165);
  c.globalAlpha*=fade;
  glow(c,0,0,175,"#080e27ec");c.restore();
  for(let j=-1;j<=1;j++){
    stamp(c,316,j*56+8*Math.sin(t*6+j),top+4,j===1?-150:145,66,j*.17,.81*fade);
  }
  function trace(points:Point[],end:number,start=0){
    if(end<=start)return;
    const a=points[start]!;
    c.moveTo(a[0]*width,top+a[1]*h);
    for(let i=start+1;i<=end;i++){
      const p=points[i]!;
      c.lineTo(p[0]*width,top+p[1]*h);
    }
  }
  const main=channels[gold?1:purple?2:0]!;
  const origin=main.trunk[0]![0]*width;
  glow(c,origin,top+11,42+flash*50,edge+"aa");
  c.save();c.globalCompositeOperation="lighter";
  c.globalAlpha=base*clip(.18+flash*.72+.16*Math.sin(46*t))*fade;
  glow(c,origin,top+10,73,core+"cf");c.restore();
  function discharge(bolt:typeof main,progress:number,strength:number){
    if(progress<=0||strength<.018)return;
    const n=Math.floor(progress*64);
    c.globalAlpha=base*strength;
    for(const thin of [true,false]){
      c.beginPath();
      for(const f of bolt.forks){
        if(f.thin!==thin||f.at>=n)continue;
        trace(f.path,Math.min(f.path.length-1,Math.floor((n-f.at)*1.5)));
      }
      line(c,edge+"64",thin?1:2.3);line(c,"#effaff",thin?.34:.66);
    }
    c.beginPath();trace(bolt.trunk,n);
    const power=.38+.62*strength;
    line(c,edge+"20",19*power);line(c,edge+"44",8*power);line(c,edge+"99",3.6*power);
    line(c,core,1.97*power);line(c,"#ffffff",1.18*power);
    if(progress<1){
      const p=bolt.trunk[n]!;
      glow(c,p[0]*width,top+p[1]*h,4,"#e4faffbc");
    }else{
      c.save();c.globalCompositeOperation="lighter";c.globalAlpha*=.65;
      line(c,core+"51",5);
      for(let i=4;i<64;i+=9){
        const p=bolt.trunk[i]!;
        glow(c,p[0]*width,top+p[1]*h,13+noise(i)*15,edge+"80");
      }
      c.restore();
    }
  }
  discharge(main,leader,t<.36?.86:clip(.08*fade+flash*1.42));
  if(purple)discharge(channels[3]!,clip((t-.45)/.037),clip(pulse(.487)*1.5+.8*pulse(.624)));
  if(t>=.36){
    const f=clip((t-.36)/.6);
    c.globalAlpha=base*(1-f);
    stamp(c,7,0,-10*f,68+90*f,25+43*f,.05,.87);
    c.save();c.scale(1,.26);glow(c,0,0,65+18*flash,edge+"e3");c.restore();
    c.globalAlpha=base*clip(flash*1.4);
    glow(c,0,-7,65,core+"cf");glow(c,0,-4,29,"#ffffff");
    c.beginPath();
    for(let j=0;j<11;j++){
      const a=noise(j)*tau,r=19+noise(j+21)*41;
      c.moveTo(0,0);
      for(let k=1;k<=8;k++)c.lineTo(Math.cos(a)*r*k/8+5*noise(j*8+k),Math.sin(a)*r*k/30+3*noise(k*j));
    }
    line(c,edge+"aa",1.5);line(c,"#ffffff",.58);
  }
  c.restore();
}
// Mỗi lưỡi lửa có chân cố định và một chu kỳ bùng riêng, đầu ngọn bị gió kéo theo.
export function fire(c:C,t:number,hot=false){
  const base=c.globalAlpha, power=ease((t-.06)/.26)*(1-ease((t-.64)/.35));
  const edge=hot?"#ac210c":"#321047",light=hot?"#ff6621":"#9a26ed",heart=hot?"#ffe67a":"#ffc1ff";
  c.save();c.globalAlpha*=ease(t/.19);
  c.fillStyle=edge+"ae";c.beginPath();c.ellipse(0,0,34*ease(t/.24),7,0,0,tau);c.fill();
  ring(c,36*ease(t/.24),light);
  glow(c,0,-19,58*power,light+"92");
  for(let i=0;i<6;i++){
    const f=(i*.17+t*1.6)%1;
    stamp(c,7,18*Math.sin(i*7+f*2),-f*78,37+33*f,26+48*f,f*Math.PI,Math.sin(f*Math.PI)*power*.6);
  }
  const gradient=c.createLinearGradient(0,0,0,-75);
  gradient.addColorStop(0,edge);gradient.addColorStop(.38,light);gradient.addColorStop(1,edge+"00");
  for(let i=0;i<18;i++){
    const x=(noise(i)-.5)*53,phase=t*(2.2+noise(i+12)*1.8)+i*.61;
    const f=phase%1,angle=phase*tau, height=(1-Math.abs(x)/36)*(62+noise(i+25)*38)*power;
    const h=height*(.42+.58*f),w=(4+noise(i+5)*9)*Math.sin(f*Math.PI);
    if(h<1)continue;
    c.globalAlpha=base*.38*Math.min(1,(1-f)*4);
    c.save();c.translate(x,2);c.scale(1,h/75);
    const dx=12*Math.sin(angle+1),bend=10*Math.cos(angle);
    c.beginPath();c.moveTo(-w,0);
    c.bezierCurveTo(-w-5,-26,bend+8,-30,dx,-75);
    c.bezierCurveTo(dx+14,-45,bend-3,-35,w,0);
    c.fillStyle=gradient;c.fill();
    c.beginPath();c.moveTo(-w*.65,0);c.quadraticCurveTo(-w,-12,bend,-48);c.quadraticCurveTo(bend*.5,-14,w*.65,0);
    c.fillStyle=i%3?light:heart;c.fill();c.restore();
  }
  c.globalAlpha=base*power;
  // Chân lửa neo sát đất. Các lớp bốc lên lệch pha và đổi hướng theo gió.
  for(let i=-2;i<=2;i++){
    const phase=24*t+i*4, h=power*(104-21*Math.abs(i)+14*Math.sin(phase));
    const a=.14*Math.sin(phase*.72)+i*.13;
    stamp(c,hot?314:313,11*i+Math.sin(a)*h*.45,-h*.44,
      (i%2?-1:1)*(74-13*Math.abs(i)),h,a,i===0?1:.78);
  }
  stamp(c,7,0,0,102,19,0,.55);
  glow(c,0,-8,23,heart+"de");
  for(let i=0;i<27;i++){
    const f=(t*(1.3+noise(i))+.73*i)%1;
    c.fillStyle=i%2?heart:light;
    c.beginPath();c.arc((noise(i+3)-.5)*66+5*Math.sin(8*f+i),-f*86,1.5*(1-f),0,tau);c.fill();
  }
  c.restore();
}

// Đầu bút đi trước. Từng sợi lông để lại một nét mực không đổi sau khi bút nhấc lên.
// Bút đi theo sống của nét vẽ. Chỉ mở phần mực mà đầu lông vừa lướt qua.
export function ink(c:C,t:number){
  const brush=spirit(330),wash=spirit(331);
  if(!brush||!wash){stamp(c,211,0,0,88,88,0,1);return;}
  const q=ease((t-.12)/.48),lift=ease((t-.60)/.17);
  const spine=[6,2,-3,-5,-4,-1,2,4,3,0,-6];
  function height(f:number){
    const i=Math.min(9,Math.floor(10*f));
    return spine[i]!+(spine[i+1]!-spine[i]!)*(10*f-i);
  }
  c.save();c.rotate(.66);
  const x=124*q-62,y=height(q);
  if(q>0){
    c.save();c.globalAlpha*=1-ease((t-.68)/.32);
    // Mép vệt cong mềm theo bụng bút khi tì xuống.
    c.beginPath();c.moveTo(-65,-20);c.lineTo(x-6,-20);
    c.quadraticCurveTo(x+6,y,x-6,20);c.lineTo(-65,20);c.closePath();
    if(q<1)c.clip();
    c.drawImage(wash,-62,-19,124,38);
    // Sợi mực ướt gom dưới chóp lông, nhỏ dần khi nhấc bút.
    const wet=18*ease(q/.12)*(1-ease((q-.46)/.54));
    if(wet>0)stamp(c,328,x-4,y,wet,wet*1.45,-.5,.82);
    c.restore();
    for(let i=1;i<=33;i++){
      const f=noise(i),age=t-(.12+.48*Math.acos(1-2*f)/Math.PI);
      if(f>q||age<0)continue;
      const p=1-Math.exp(-age*10),d=(noise(i+67)-.5)*48;
      c.fillStyle=i%4?"#151319c7":"#29364887";
      c.beginPath();c.ellipse(124*f-62+6*p,height(f)+d*p,.4+noise(i+9)**4*1.8,.5+noise(i)*.45,d,0,tau);c.fill();
    }
  }
  if(lift<1){
    c.translate(x+lift*9,y-lift*24-13*(1-ease(t/.12)));
    c.rotate(.19+.59*q-.48*lift);
    c.globalAlpha*=1-lift;
    // Chóp lông nằm ở vị trí (758,94) trên phần ảnh bút rộng 768 px.
    c.drawImage(brush,-75.8,-9.4,76.8,26);
  }
  c.restore();
}

// Lông cánh ngoài trễ nhịp so với vai, xòe khi đập xuống và khép khi thu lên.
function wing(c:C,beat:number,far:boolean,crane:boolean){
  c.save();
  const a=beat-(far ? .17:0),down=Math.cos(a),fold=.5-.5*Math.sin(a);
  c.translate(3,far?-3:0);
  c.scale(far ? .8:1,far ? .86:1);
  if(far)c.globalAlpha*=.77;
  const elbowX=(far?11:-12)-5*fold,elbowY=-14*down;
  const wristX=elbowX+(far?4:-5)-8*fold,wristY=elbowY-14*Math.cos(a-.46);
  const fill=c.createLinearGradient(0,0,wristX,wristY);
  const plumage=c.createLinearGradient(0,0,wristX-7,wristY*1.7);
  plumage.addColorStop(0,crane?"#9cbdc3":"#831328");
  plumage.addColorStop(.47,crane?"#f6feff":"#d92d0b");
  plumage.addColorStop(.82,crane?"#38405a":"#ff9826");
  plumage.addColorStop(1,crane?"#263050":"#ffe495");
  fill.addColorStop(0,crane?"#a8bfc6":"#8c1510");fill.addColorStop(.7,crane?"#fffdf1":"#fc4515");fill.addColorStop(1,crane?"#a2b3c5":"#ffbb32");
  c.beginPath();c.moveTo(3,1);c.quadraticCurveTo(elbowX+8,elbowY-4,wristX,wristY);
  c.lineTo(wristX-14,wristY*.84);c.quadraticCurveTo(-18,elbowY*.51,-9,3);c.closePath();c.fillStyle=fill;c.fill();
  for(let i=0;i<14;i++){
    const f=i/13,j=1-f,lag=Math.cos(a-.45-.58*f);
    const bx=wristX*f-4*j,by=wristY*f;
    const ex=bx-19*j-9*fold+f*(far?3:-4),ey=by-lag*(6+23*f)+7*j;
    const bend=7*Math.sin(a-.3)*f;
    c.beginPath();c.moveTo(bx+4,by);
    c.bezierCurveTo(bx+1,by+(.55*(ey-by)),ex+5+bend,ey+4,ex,ey);
    c.quadraticCurveTo((bx+ex)*.5-6+bend,(by+ey)*.5,bx-3,by);
    c.fillStyle=plumage;
    c.fill();line(c,crane?"#798e9c":"#ffce5eb0",.42);
    c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo((bx+ex)/2+bend,(by+ey)/2,ex,ey);
    line(c,crane?"#eef5fa":"#ffed9d",.35);
  }
  c.beginPath();c.moveTo(3,0);c.quadraticCurveTo(elbowX+7,elbowY-4,wristX,wristY);
  line(c,crane?"#f7fcff":"#ffae2c",3);line(c,"#fff9c4",.95);
  c.restore();
}

export function bird(c:C,t:number,crane:boolean){
  if(!crane&&spirit(300)){
    // Canh gốc cánh theo thân chim ở cả ba hàng hình.
    const frame=Math.floor(t*30)%9;
    const y=Math.sin(t*21)*3;
    glow(c,-12,y,54,"#ff681889");
    for(let i=0;i<3;i++){
      const a=21*t+i*2;
      c.beginPath();c.moveTo(-8,y);
      c.bezierCurveTo(-39,y+18*Math.sin(a),-61,14*Math.cos(a),-103,14*Math.sin(a-2));
      line(c,"#ff551745",5);line(c,"#ffdf8099",1);
    }
    for(let i=0;i<28;i++){
      const f=(noise(i)+t*1.9)%1;
      const x=-10-f*90,b=y+Math.sin(i*32+6*f)*f*23;
      c.beginPath();c.moveTo(x,b);c.lineTo(x-5*(1-f),b+Math.cos(i));
      line(c,i%2?"#ffcb58":"#ff711e",1.5*(1-f));
    }
    stamp(c,300+frame,-18,y+(frame<3?-8:3),123,123,0,1);
    return;
  }
  const beat=t*tau*(crane?2.6:3.65);
  const red=crane?"#344050":"#b12616",gold=crane?"#fafafa":"#ffa122";
  c.save();c.translate(0,3*Math.sin(beat-.6));
  glow(c,0,0,48,crane?"#56c8dc80":"#ffae4190");
  for(let i=1;i<=20;i++){
    const f=(noise(i)+t*2)%1;
    c.fillStyle=crane?"#baffff":"#ffaf29";
    c.beginPath();c.arc(-12-f*80,Math.sin(i*4+3*f)*f*28,1.35*(1-f),0,tau);c.fill();
  }
  // Đuôi từng dải lụa uốn theo luồng khí sau cánh.
  for(let i=-3;i<=3;i++){
    const len=crane?24:66-6*Math.abs(i),dy=i*5+6*Math.sin(beat*.6+i);
    c.beginPath();c.moveTo(-9,1);
    c.bezierCurveTo(-29,i*5+5*Math.sin(beat),-len*.68,dy+11*Math.cos(beat*.6+i),-len,dy);
    line(c,crane?"#39434e":i%2?"#de3522":"#f78017",crane?1.2:3.4);
    line(c,gold,.8);
    if(!crane){c.beginPath();c.ellipse(-len,dy,4,1.6,-.35,0,tau);c.fillStyle="#ffce62";c.fill();}
  }
  wing(c,beat,true,crane);
  c.beginPath();c.moveTo(-23,1);c.bezierCurveTo(-7,-12,6,4,15,-6);
  c.bezierCurveTo(15,8,-6,11,-23,1);
  c.fillStyle=crane?"#eff9ff":"#ef4314";c.fill();line(c,gold,1.4);
  wing(c,beat,false,crane);
  glow(c,0,0,21,crane?"#fffefa95":"#ffd07690");
  const neck=crane?29:19;
  c.beginPath();c.moveTo(0,3);c.bezierCurveTo(12,6,11,-12,neck,-10);
  line(c,red,7);line(c,gold,4);line(c,"#fff9c6",1.1);
  c.translate(neck,-10);
  if(!crane)for(let i=0;i<3;i++){
    c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(-7,-11,-12-i*3,-7-i*3+Math.sin(beat));line(c,i%2?red:gold,1.45);
  }
  c.beginPath();c.arc(0,0,5,0,tau);c.fillStyle=crane?"#f8f8f4":"#ef4e10";c.fill();line(c,gold,1);
  c.fillStyle=crane?"#bc2d20":"#ffcd41";c.fillRect(-3,-5,5,2);
  c.beginPath();c.moveTo(4,-1);c.lineTo(crane?22:12,1);c.lineTo(4,2);c.fillStyle="#f8bc38";c.fill();line(c,"#7d3a15",.7);
  c.beginPath();c.arc(1.8,-1,1.35,0,tau);c.fillStyle="#151424";c.fill();line(c,"white",.55);
  c.restore();
}

// Mặt sóng phát ra theo nhịp đàn, sáo, chuông và trống.
export function waves(c:C,t:number,r:number,tone:string,radial:boolean){
  c.save();
  const alpha=c.globalAlpha;
  for(let i=0;i<4;i++){
    const k=(t-.13*i)/.59;
    if(k<0||k>1)continue;
    c.globalAlpha=alpha*Math.sin(k*Math.PI);
    c.beginPath();
    if(radial)c.ellipse(0,0,6+k*61,4+k*27,0,0,tau);
    else c.ellipse(r*k,0,6+k*12,8+k*36,0,0,tau);
    line(c,tone+"66",5);line(c,"#fff6cc",1.5);
    if(!radial){
      c.beginPath();c.moveTo(0,0);
      for(let j=1;j<=24;j++)c.lineTo(r*k*j/24,Math.sin(j*.63-t*18+i)*(4+i*2)*Math.sin(j*Math.PI/24));
      line(c,tone,.9);
    }
  }
  c.restore();
}

// Các mũi tinh thể nhô dần từ mặt đất, nứt rồi văng thành mảnh.
export function frost(c:C,t:number){
  c.save();
  const breakUp=ease((t-.56)/.42);
  stamp(c,317,0,-16-18*t,145,63,0,.7);
  for(let i=-5;i<=5;i++){
    const k=ease((t-.12-.04*Math.abs(i))/.27);
    if(!k)continue;
    const h=(89-10*Math.abs(i)+noise(i+42)*12)*k;
    c.save();
    c.translate(i*(4+breakUp*6),4-breakUp*(1-breakUp)*86);c.rotate(i*(.16+breakUp*.26));
    stamp(c,315,0,-h*.43,h*.84,h,0,1-breakUp);
    glow(c,0,-h*.83,7,"#c1ffffba");
    c.restore();
  }
  const burst=ease((t-.25)/.24);
  stamp(c,318,0,-25*burst-15*breakUp,145*burst,78*burst,0,.67);
  stamp(c,317,10*Math.sin(t*8),-5,-130,29,t*.1,.94);c.restore();
}

// Sóng chạy dọc thân rồng, từng đốt nối tiếp đầu đi theo đường uốn.
export function dragon(c:C,t:number){
  const y=(i:number)=>Math.sin(i*.52-19*t)*9+Math.sin(i*.24-10*t)*5;
  const angle=(i:number)=>Math.atan2(y(i-1)-y(i+1),12);
  for(let i=0;i<4;i++){
    const f=(t*1.4+i*.25)%1;
    stamp(c,317,-f*110,y(f*17),-90,56,Math.sin(f*7)*.28,.76*Math.sin(f*Math.PI));
  }
  stamp(c,312,-106,y(15)-16*Math.sin(angle(15)),43,42,angle(15),1);
  for(let i=15;i>=0;i--){
    stamp(c,311,-6*i,y(i),20,46-i*2,angle(i),1);
  }
  c.save();c.translate(0,y(0));c.rotate(angle(0)*.49);
  stamp(c,310,13,-4,57,57,0,1);
  glow(c,25,-6,6,"#ffcc45e9");
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(33,-3);
    c.bezierCurveTo(38,14,-2,side*21+Math.sin(t*23)*6,-26,side*13+Math.sin(t*23-2)*8);
    line(c,"#ffdf8ab0",.8);
  }
  c.restore();
}

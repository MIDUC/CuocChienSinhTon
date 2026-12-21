import type { ComposedVisual } from "@gameque/shared";
import { rot, type Rig, type P } from "./rig.js";
import type { Mood } from "./anime.js";

/** Chỉ chỉnh bản sao khớp đã quy về đơn vị của hình, giữ nguyên mốc đặt chân. */
export function stance(v:ComposedVisual,r:Rig,mood:Mood){
  const {j}=r,plan=v.bodyPlan;
  const attack=mood==="fight",tired=mood==="sad"||mood==="sleep";
  const upright=plan.stance==="upright",horse=plan.stance==="centaur";
  const feline=v.style.pattern==="spots",heavy=v.materialKind==="rock";
  const claws=v.parts.some(p=>p.gene==="CB036");
  const antler=v.headKind==="beast"&&v.parts.some(p=>p.gene==="CB021");
  const mane=v.covers.some(c=>c.kind==="mane");
  const high=antler||mane||v.headKind==="bird";
  const reach=v.look.limbLen/100;
  if(upright||horse||r.upper){
    const pivot=j.chest;
    const tilt=attack?19:tired?12:claws?7:-3;
    for(const key of ["head","neck","chest","back","wingBase","shoulderL","shoulderR","elbowL","elbowR","handL","handR"] as const){
      const [x,y]=rot(j[key],pivot,tilt);
      j[key]=[x+(attack?10:claws?3:0),y+(attack?6:tired?4:claws?2:0)];
      if(!r.weapon.plant)r.jointRot[key]=(r.jointRot[key]??0)+tilt;
    }
    const [x,y]=j.chest;
    j.shoulderL=[x-7,y-1];j.shoulderR=[x+7,y-2];
    j.wingBase=[x-5,y+2];
    if(r.weapon.plant){
      j.handL=[x+20*reach,y+6];
      j.elbowL=[x+5*reach,y+15];
      j.elbowR=[x+14*reach,y+12];
      j.handR=[x+10*reach,y+24];
    }else if(!r.weapon.code){
      // Tách khuỷu khỏi sườn, thả cổ tay gần hông khi nghỉ.
      const at=(dx:number,dy:number):P=>[x+dx*reach,y+dy*reach];
      if(attack){
        j.elbowL=at(-17,11);j.handL=at(-4,16);
        j.elbowR=at(20,2);j.handR=at(34,-5);
      }else if(tired){
        j.elbowL=at(-12,14);j.handL=at(-9,28);
        j.elbowR=at(13,13);j.handR=at(14,26);
      }else if(heavy||claws){
        j.elbowL=at(-17,13);j.handL=at(-12,27);
        j.elbowR=at(16,11);j.handR=heavy?at(18,24):at(26,4);
      }else if(v.headKind==="bird"||v.materialKind==="wood"){
        j.elbowL=at(-16,12);j.handL=at(-7,21);
        j.elbowR=at(15,12);j.handR=at(26,8);
      }else{
        j.elbowL=at(-12,13);j.handL=at(-10,26);
        j.elbowR=at(16,10);j.handR=at(19,-2);
      }
    }
    if(upright&&!r.upper){
      const [cx,cy]=j.pelvis;
      const spread=attack?21:heavy||claws?16:11;
      j.hipL=[cx-4,cy];j.hipR=[cx+4,cy-1];
      j.kneeL=[cx-spread*.55,cy*.51];j.footL=[cx-spread,0];
      j.kneeR=[cx+spread*(attack?1.13:.88),cy*.55];j.footR=[cx+spread+2,-2];
    }
  }else if(!plan.form){
    // Nâng cổ lúc nghỉ, vươn về trước khi lao tới.
    const drop=attack?7:tired?6:feline?4:high?-6:v.headKind==="dragon"?-5:-1;
    j.neck=[j.neck[0]+(attack?5:0),j.neck[1]+drop*.5];
    j.head=[j.head[0]+(attack?10:high?1:4),j.head[1]+drop];
    if(plan.stance==="slither")j.chest=[j.chest[0],j.chest[1]+(attack?4:0)];
    if(r.legs.length){
      j.head[0]-=3;
      j.head[1]-=attack?2:4;
    }
  }
  if(plan.armsAreLegs||horse){
    const [x,y]=j.pelvis;
    j.hipL=[x+1,y];j.hipR=[x-2,y-1];
    j.kneeL=[x+6,y*.61];j.kneeR=[x-3,y*.61];
    j.footL=[x+(attack?-3:4),0];j.footR=[x-(attack?17:9),-2];
    if(plan.armsAreLegs){
      const [u,w]=j.chest;
      j.shoulderL=[u+3,w];j.shoulderR=[u-3,w];
      j.elbowL=[u+3,w*.5];j.elbowR=[u-5,w*.52];
      j.handL=[u+(attack?16:feline?11:7),0];j.handR=[u-5,-2];
      j.wingBase=[u-4,w-5];
    }
  }
}

/** Chân sau có thêm khớp gót giữa gối và bàn chân. */
export function hindLeg(hip:P,knee:P,foot:P,far:boolean):P[]{
  return [hip,knee,[foot[0]-(far?2:5),foot[1]+(hip[1]-foot[1])*.29],foot];
}

/** Tách hai hàng chân gần và xa để rõ khớp. */
export function insectLeg(leg:P[],far:boolean,attack:boolean):P[]{
  const sign=Math.sign(leg.at(-1)![0])||1;
  return leg.map(([x,y],i)=>{
    if(!i)return [x,y];
    const end=i===leg.length-1;
    return [x*(attack?1.24:1.1)+(far?-4:2)+sign*(end?2:0),end?(far?-2:0):y+(far?-3:2)];
  });
}

import { hasBuilding } from "./plots.js";
import { ADULT_AGE_TICKS, STAT_INDEX as S, type FoodSource, type GameConfig } from "@gameque/shared";
import { FLAG, type Individual, type Territory, type Tile } from "./types.js";
import { activeCodes } from "./effectiveCache.js";
import { dietOf } from "./diet.js";
import { emptySocial, pairKey, relationKey, type HuntSocialContext, type SocialEvent, type SocialGroup, type SocialState, type SpeciesRelation } from "./socialTypes.js";

/** Cân bằng xã hội đề xuất: mọi trần đều cố định, không so từng cặp cá thể. */
export const SOCIAL_RULES={maxRelations:4096,maxEvents:120,partnersPerGroup:3,refuge:4,maxMigrate:16,migrationCooldown:12,donorTicks:24,receiverTicks:8,workCap:250,huntCap:250,friendSafety:700}as const;
const clamp=(n:number,min=0,max=1000)=>Math.max(min,Math.min(max,Math.floor(n)));
export interface Group extends SocialGroup{
  members:Individual[];traits:Map<string,number>;sources:Set<FoodSource>;needs:number;stored:number;tile:Tile;queenId?:number;
}
export interface SocialFrame{groups:Group[];byKey:Map<string,Group>;byTile:Map<number,Group[]>;contexts:Map<number,HuntSocialContext>;oldCounts:Map<string,number>}
const groupKey=(tileId:number,speciesId:number)=>`${tileId}:${speciesId}`;
const has=(g:Group,...codes:string[])=>codes.some((c)=>(g.traits.get(c)??0)>0);
export function socialEvent(s:SocialState,tick:number,tileId:number,kind:SocialEvent["kind"],a:number,b:number|null,amount:number,unitId:number|null=null):void{
  s.events.push({seq:s.nextEvent++,tick,tileId,kind,a,b,amount,unitId});if(s.events.length>SOCIAL_RULES.maxEvents)s.events.splice(0,s.events.length-SOCIAL_RULES.maxEvents);
}
function relationship(s:SocialState,a:Group,b:Group,tick:number):SpeciesRelation{
  const key=relationKey(a.tileId,a.speciesId,b.tileId,b.speciesId);let r=s.relations.get(key);
  if(!r){const forward=a.speciesId<b.speciesId;r={tileA:forward?a.tileId:b.tileId,tileB:forward?b.tileId:a.tileId,a:forward?a.speciesId:b.speciesId,b:forward?b.speciesId:a.speciesId,bond:0,tension:0,meetings:0,shared:0,trade:0,huntsA:0,huntsB:0,lastTick:tick};s.relations.set(key,r);}
  // Chuyển về cuối Map theo lần tương tác: cơ chế LRU xác định, không dùng đồng hồ thật.
  s.relations.delete(key);s.relations.set(key,r);r.lastTick=tick;
  while(s.relations.size>SOCIAL_RULES.maxRelations)s.relations.delete(s.relations.keys().next().value!);
  return r;
}
function transfer(donors:Individual[],receivers:Individual[],targetTicks:number):number{
  let donorAt=0,total=0;
  for(const recipient of receivers){
    let need=Math.max(0,recipient.stats[S.FOOD]!*targetTicks-recipient.store);
    while(need>0&&donorAt<donors.length){const donor=donors[donorAt]!,surplus=Math.max(0,donor.store-donor.stats[S.FOOD]!*SOCIAL_RULES.donorTicks);if(!surplus||donor===recipient){donorAt++;continue;}const amount=Math.min(surplus,need);donor.store-=amount;recipient.store+=amount;need-=amount;total+=amount;if(amount===surplus)donorAt++;}
  }
  return total;
}
/** Chuẩn bị quan hệ, phân công và chia thức ăn trước nhịp ăn/sinh sản. */
export function prepareSocial(cfg:GameConfig,t:Territory):SocialFrame{
  const s=t.social??=emptySocial(),byKey=new Map<string,Group>(),byTile=new Map<number,Group[]>(),tiles=new Map(t.tiles.map((tile)=>[tile.id,tile]));
  const previous=new Map(s.groups.map((g)=>[groupKey(g.tileId,g.speciesId),g]));
  for(const i of t.individuals){
    const tile=tiles.get(i.tileId??t.tiles[0]!.id)!;if(!tile||hasBuilding(tile,"CT013"))continue;
    const key=groupKey(tile.id,i.speciesId);let g=byKey.get(key);
    if(!g){g={tileId:tile.id,speciesId:i.speciesId,count:0,leaderId:null,cohesion:0,morale:0,hungry:0,young:0,workers:0,guards:0,carers:0,shared:0,workBonus:0,births:0,deaths:0,members:[],traits:new Map(),sources:new Set(),needs:0,stored:0,tile};byKey.set(key,g);let list=byTile.get(tile.id);if(!list)byTile.set(tile.id,list=[]);list.push(g);}
    g.members.push(i);g.count++;g.needs+=i.stats[S.FOOD]!;g.stored+=i.store;g.cohesion+=i.stats[S.SOC]!;
    if(i.hunger>0)g.hungry++;if(i.age<ADULT_AGE_TICKS)g.young++;if(i.stats[S.WRK]!>0)g.workers++;
    const codes=activeCodes(cfg,i.genes);for(const code of codes)if(code.startsWith("XH")||code.startsWith("HY"))g.traits.set(code,(g.traits.get(code)??0)+1);
    if(codes.has("XH009")||codes.has("XH015"))g.guards++;if(codes.has("XH008")||codes.has("XH047"))g.carers++;
    for(const d of dietOf(cfg,i.genes))g.sources.add(d.source);
  }
  const groups=[...byKey.values()].sort((a,b)=>a.tileId-b.tileId||a.speciesId-b.speciesId),contexts=new Map<number,HuntSocialContext>();
  for(const g of groups){
    g.members.sort((a,b)=>a.id-b.id);
    const avg=Math.floor(g.cohesion/g.count),packCount=["XH002","XH003","XH011","XH012"].reduce((n,c)=>n+(g.traits.get(c)??0),0),solitary=(g.traits.get("XH001")??0)*2>=g.count;
    g.cohesion=clamp(avg+Math.floor(180*Math.min(g.count,packCount)/g.count)+(g.count>=5?60:0)-Math.floor(200*(g.traits.get("XH001")??0)/g.count)-Math.floor(220*(g.traits.get("XH039")??0)/g.count));
    g.queenId=g.members.find((i)=>{const codes=activeCodes(cfg,i.genes);return i.age>=ADULT_AGE_TICKS&&codes.has("XH013")&&!codes.has("SS001");})?.id;
    if(g.count>1&&(g.traits.get("XH031")??0)*2<g.count&&(!solitary||packCount*2>=g.count)){
      let best=-1;
      for(const i of g.members){const codes=activeCodes(cfg,i.genes);let score=i.stats[S.SOC]!+i.stats[S.INT]!+i.level*20+(i.flags&FLAG.HERO?500:0)+(codes.has("XH005")?800:codes.has("XH004")?400:0)+(i.id===g.queenId?1200:0);
        if(has(g,"XH043"))score+=codes.has("SS002")?i.age:0;if(has(g,"XH044"))score+=codes.has("SS001")?i.stats[S.ATK]!:0;
        if(score>best){best=score;g.leaderId=i.id;}
      }
      const old=previous.get(groupKey(g.tileId,g.speciesId));if(g.leaderId!==old?.leaderId)socialEvent(s,t.tick,g.tileId,"leader",g.speciesId,null,1,g.leaderId);
    }
    g.morale=clamp(400+avg+Math.min(200,Math.floor(g.stored*100/Math.max(1,g.needs*12)))-(g.hungry*450/Math.max(1,g.count))+(g.leaderId?80:0));
    const share=has(g,"XH007","XH008","XH011","XH012","XH047")||g.cohesion>=350;
    if(share){
      const donors=g.members.filter((i)=>!activeCodes(cfg,i.genes).has("XH032"));
      const young=g.members.filter((i)=>i.age<ADULT_AGE_TICKS),adults=g.members.filter((i)=>i.age>=ADULT_AGE_TICKS&&i.store<i.stats[S.FOOD]!*SOCIAL_RULES.receiverTicks);
      g.shared=transfer(donors,young,g.carers?12:8)+transfer(donors,adults,SOCIAL_RULES.receiverTicks);
      if(g.shared)socialEvent(s,t.tick,g.tileId,"share",g.speciesId,null,g.shared);
    }
    g.workBonus=has(g,"XH010","XH011","XH012")?Math.min(SOCIAL_RULES.workCap,Math.floor(g.cohesion/3)):0;
    let ctx=contexts.get(g.tileId);if(!ctx)contexts.set(g.tileId,ctx={attackBonus:new Map(),preySafety:new Map(),pairSafety:new Map(),predation:new Map()});
    if(has(g,"XH016","XH026")&&g.count>=5)ctx.attackBonus.set(g.speciesId,Math.min(SOCIAL_RULES.huntCap,Math.floor(g.cohesion/3)));
    if(g.guards||has(g,"XH021","XH045"))ctx.preySafety.set(g.speciesId,Math.min(500,Math.floor(g.cohesion/2)+g.guards*10));
  }
  // Mỗi nhóm gặp tối đa 3 nhóm ở cùng ô hoặc ô liền kề; không duyệt tích Descartes quần thể.
  const at=new Map(t.tiles.map((tile)=>[`${tile.x??0},${tile.y??0}`,tile.id])),seen=new Set<string>(),degree=new Map<Group,number>();
  for(const g of groups){
    const neighbors=[g.tileId,...[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>at.get(`${(g.tile.x??0)+dx!},${(g.tile.y??0)+dy!}`)).filter((id):id is number=>id!==undefined)];
    const lists=neighbors.map((id)=>byTile.get(id)??[]);let budget=SOCIAL_RULES.partnersPerGroup;
    for(let offset=0;offset<SOCIAL_RULES.partnersPerGroup&&budget>0;offset++)for(const list of lists){
      if(!list.length||budget<=0)continue;const b=list[(t.tick+g.speciesId+offset)%list.length]!;if(b===g||b.speciesId===g.speciesId)continue;
      const key=relationKey(g.tileId,g.speciesId,b.tileId,b.speciesId);if(seen.has(key)||(degree.get(g)??0)>=SOCIAL_RULES.partnersPerGroup||(degree.get(b)??0)>=SOCIAL_RULES.partnersPerGroup)continue;seen.add(key);budget--;degree.set(g,(degree.get(g)??0)+1);degree.set(b,(degree.get(b)??0)+1);
      const r=relationship(s,g,b,t.tick);r.meetings++;r.bond-=Math.sign(r.bond);r.tension=Math.max(0,r.tension-2);
      const compatible=[...g.sources].some((source)=>b.sources.has(source)),aggressive=has(g,"XH019","XH049")||has(b,"XH019","XH049");
      const willing=s.policy!=="wild"&&(has(g,"XH018","XH020","XH041","XH048")||has(b,"XH018","XH020","XH041","XH048")||s.policy==="cooperate")&&!aggressive;
      if(willing){
        r.bond=clamp(r.bond+8,-1000,1000);
        if(compatible&&r.bond>=100){const donors=g.stored>b.stored?g:b,receivers=donors===g?b:g,shared=transfer(donors.members.filter((i)=>!activeCodes(cfg,i.genes).has("XH032")),receivers.members,SOCIAL_RULES.receiverTicks);r.shared+=shared;if(shared){r.bond=clamp(r.bond+20,-1000,1000);socialEvent(s,t.tick,g.tileId,"share",donors.speciesId,receivers.speciesId,shared);}}
        if(has(g,"XH041")||has(b,"XH041")){r.trade++;g.workBonus=Math.min(SOCIAL_RULES.workCap,g.workBonus+50);b.workBonus=Math.min(SOCIAL_RULES.workCap,b.workBonus+50);if(t.tick%6===0)socialEvent(s,t.tick,g.tileId,"trade",g.speciesId,b.speciesId,1);}
      }
      const shortage=g.hungry+b.hungry;
      if(compatible&&shortage>0){r.tension=clamp(r.tension+Math.min(40,shortage*4));if(!willing)r.bond=clamp(r.bond-6,-1000,1000);}
      if(aggressive){r.tension=clamp(r.tension+12);r.bond=clamp(r.bond-10,-1000,1000);}
      if(r.tension>=600&&t.tick%12===0)socialEvent(s,t.tick,g.tileId,"rivalry",g.speciesId,b.speciesId,r.tension);
      if(g.tileId===b.tileId&&s.policy!=="wild"&&r.bond>=200)contexts.get(g.tileId)!.pairSafety.set(pairKey(g.speciesId,b.speciesId),Math.min(SOCIAL_RULES.friendSafety,r.bond));
      if(has(g,"XH034")||has(b,"XH034")){
        const parasite=has(g,"XH034")?g:b,host=parasite===g?b:g,recipient=parasite.members.find((i)=>i.store<i.stats[S.FOOD]!*8),donor=host.members.find((i)=>i.store>i.stats[S.FOOD]!*12);
        if(recipient&&donor){const amount=Math.min(donor.store-donor.stats[S.FOOD]!*12,recipient.stats[S.FOOD]!*2);donor.store-=amount;recipient.store+=Math.floor(amount*4/5);r.tension=clamp(r.tension+15);r.bond=clamp(r.bond-8,-1000,1000);socialEvent(s,t.tick,g.tileId,"parasite",parasite.speciesId,host.speciesId,amount);}
      }
    }
  }
  return{groups,byKey,byTile,contexts,oldCounts:new Map(groups.map((g)=>[groupKey(g.tileId,g.speciesId),g.count]))};
}

/** Ghi kết quả sinh/tử, chuỗi thức ăn và di cư; không thay gene/chỉ số gốc. */
export function finishSocial(cfg:GameConfig,t:Territory,frame:SocialFrame):void{
  const s=t.social!,living=new Map<number,Individual[]>(),byGroup=new Map<string,Individual[]>(),used=new Map<number,number>(),preyCount=new Map<number,number>(),preySpecies=new Map<string,number>();
  for(const i of t.individuals){let list=living.get(i.tileId!);if(!list)living.set(i.tileId!,list=[]);list.push(i);const key=groupKey(i.tileId!,i.speciesId);let group=byGroup.get(key);if(!group)byGroup.set(key,group=[]);group.push(i);used.set(i.tileId!,(used.get(i.tileId!)??0)+i.stats[S.SIZ]!);if(!(i.flags&(FLAG.PROTECTED|FLAG.HERO))){preyCount.set(i.tileId!,(preyCount.get(i.tileId!)??0)+1);preySpecies.set(key,(preySpecies.get(key)??0)+1);}}
  const aliveIds=new Set(t.individuals.map((i)=>i.id));
  for(const g of frame.groups){
    const now=byGroup.get(groupKey(g.tileId,g.speciesId))??[],old=new Set(g.members.map((i)=>i.id));
    g.births=now.filter((i)=>!old.has(i.id)).length;g.deaths=g.members.filter((i)=>!aliveIds.has(i.id)).length;
    if(g.births)socialEvent(s,t.tick,g.tileId,"birth",g.speciesId,null,g.births);
    if(g.leaderId&&!aliveIds.has(g.leaderId))g.leaderId=null;
    g.count=now.length;g.hungry=now.filter((i)=>i.hunger>0).length;g.young=now.filter((i)=>i.age<ADULT_AGE_TICKS).length;
  }
  for(const[tileId,ctx]of frame.contexts)for(const[key,count]of ctx.predation){const[a,b]=key.split(":").map(Number),ga=frame.byKey.get(groupKey(tileId,a!)),gb=frame.byKey.get(groupKey(tileId,b!));if(!ga||!gb)continue;const r=relationship(s,ga,gb,t.tick);if(a===r.a)r.huntsA+=count;else r.huntsB+=count;r.bond=clamp(r.bond-count*30,-1000,1000);r.tension=clamp(r.tension+count*20);socialEvent(s,t.tick,tileId,"hunt",a!,b!,count);}
  if(s.migration){
    const at=new Map(t.tiles.map((tile)=>[`${tile.x??0},${tile.y??0}`,tile])),incoming=new Set<number>();
    for(const g of frame.groups){
      if(incoming.has(g.tileId))continue;
      // Kẻ săn ở ô không còn mồi thì đi tìm mồi sớm, không đợi đói lả.
      const noPrey=g.sources.has("THIT")&&(preyCount.get(g.tileId)??0)-(preySpecies.get(groupKey(g.tileId,g.speciesId))??0)<=0;
      if(!(g.hungry>0||noPrey||(used.get(g.tileId)??0)>g.tile.capacity*3/4))continue;
      // Đàn nhỏ chỉ rời ô khi cả đàn đang đói hoặc hết mồi (bỏ đi cùng nhau, không để lại vài con lẻ).
      const exodus=g.count<=SOCIAL_RULES.refuge&&(noPrey||g.hungry*2>=g.count);
      if(g.count<=SOCIAL_RULES.refuge&&!exodus)continue;
      const neighbors=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>at.get(`${(g.tile.x??0)+dx!},${(g.tile.y??0)+dy!}`)).filter((tile):tile is Tile=>!!tile&&!hasBuilding(tile,"CT013"));
      let budget=exodus?g.count:Math.min(SOCIAL_RULES.maxMigrate,Math.max(1,Math.floor(g.count/10)),g.count-SOCIAL_RULES.refuge),moved=0;
      for(const i of g.members){if(!budget)break;if(!aliveIds.has(i.id)||i.tileId!==g.tileId||t.tick-(i.lastMigrationTick??-1000)<SOCIAL_RULES.migrationCooldown||i.flags&(FLAG.PROTECTED|FLAG.HERO)||i.age<ADULT_AGE_TICKS&&g.carers>0)continue;if(i.hunger<3&&!noPrey&&(used.get(g.tileId)??0)<=g.tile.capacity*3/4&&!has(g,"XH050"))continue;
        let best:Tile|undefined,bestScore=-1;
        for(const tile of neighbors){const after=(used.get(tile.id)??0)+i.stats[S.SIZ]!;if(after>tile.capacity)continue;if(i.hunger<3&&!noPrey&&after*g.tile.capacity>=(used.get(g.tileId)??0)*tile.capacity)continue;let score=0;for(const diet of dietOf(cfg,i.genes))score+=diet.source==="THIT"?((preyCount.get(tile.id)??0)-(preySpecies.get(groupKey(tile.id,i.speciesId))??0))*100:Math.floor((tile.res[diet.source]??0)*diet.eff/100);if(score>bestScore){best=tile;bestScore=score;}}
        if(!best||bestScore<=0)continue;i.tileId=best.id;i.lastMigrationTick=t.tick;incoming.add(best.id);used.set(g.tileId,(used.get(g.tileId)??0)-i.stats[S.SIZ]!);used.set(best.id,(used.get(best.id)??0)+i.stats[S.SIZ]!);budget--;moved++;
      }
      if(moved)socialEvent(s,t.tick,g.tileId,"migration",g.speciesId,null,moved);
    }
  }
  // Bỏ tham chiếu cá thể/Map gene trong báo cáo để snapshot và lưu DB nhỏ, ổn định.
  const reports=new Map(frame.groups.map(({members,traits,sources,needs,stored,tile,queenId,...g})=>[groupKey(g.tileId,g.speciesId),{...g,count:0,hungry:0,young:0,workers:0,guards:0,carers:0}]));
  for(const i of t.individuals){const key=groupKey(i.tileId!,i.speciesId);let report=reports.get(key);if(!report){report={tileId:i.tileId!,speciesId:i.speciesId,count:0,leaderId:null,cohesion:0,morale:400,hungry:0,young:0,workers:0,guards:0,carers:0,shared:0,workBonus:0,births:0,deaths:0};reports.set(key,report);}report.count++;if(i.hunger)report.hungry++;if(i.age<ADULT_AGE_TICKS)report.young++;if(i.stats[S.WRK]!>0)report.workers++;const codes=activeCodes(cfg,i.genes);if(codes.has("XH009")||codes.has("XH015"))report.guards++;if(codes.has("XH008")||codes.has("XH047"))report.carers++;}
  const leaderHomes=new Map(t.individuals.map((i)=>[i.id,groupKey(i.tileId!,i.speciesId)]));for(const[key,g]of reports)if(g.leaderId&&leaderHomes.get(g.leaderId)!==key)g.leaderId=null;
  s.groups=[...reports.values()].filter((g)=>g.count>0);
}

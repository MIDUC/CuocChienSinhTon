import { materialsOf } from "../sim/materials.js";
import { MATERIAL_ON_RELEASE } from "../sim/rules.js";
import { buildingPlots, hasBuilding, nextPlotId, tileBlocked } from "../sim/plots.js";
import { CELLS, CELL_LAND, CELL_SPRING, CELL_WATER, EDIT_NONE, LEVEL_MAX, SPRING_MAX, W_SPRING, W_STILL, cellKind, encodeCell, landform, occupancy, terrainLinks, PLOT_BUILDING, findSpot, fits, Rng, STAT_INDEX as S, COUNTER_KEYS, effectiveGenes, gene, type GeneDef } from "@gameque/shared";
import { RATION_FOOD } from "../sim/food.js";
import { SCULPT_FAITH, SCULPT_STONE_LOWER, SCULPT_STONE_RAISE } from "../sim/rules.js";
import { BUILDING_MAX_LEVEL, BUILDING_SIZE, MATERIALS, RECIPES, config as cfg, gachaRows } from "../config.js";
/** Hạn mức công trình toàn lãnh thổ theo cấp người chơi. */
export const buildLimit=(playerLevel:number)=>3+2*playerLevel;
import { FLAG, breed, capacityUsed, equipItem, makeIndividual, recalc, unequipItem } from "../sim/index.js";
import { GameError, individual, type GameCommand, type PlayerGame } from "./model.js";
import { acceleratedTicks, addTile, BUILDING_NAMES, recordDeath, seedSpecies, tileOf, WORLD_RULES } from "./world.js";
import { emptySocial } from "../sim/socialTypes.js";
import { bump, claimQuest, syncQuestDay } from "./quests.js";

export const SHOP = [
  {code:"FOOD",name:"Khẩu phần đa năng",price:5,desc:"Ô có thêm 20 thức ăn mỗi loại đến hết năm game."},
  {code:"SPEED6",name:"Tua 6 nhịp",price:10,desc:"Tiến 30 phút thật; tín ngưỡng thưởng tối đa 10 điểm."},
  {code:"SPEED72",name:"Tua một năm",price:100,desc:"Tiến 72 nhịp; tín ngưỡng thưởng tối đa 100 điểm."},
  {code:"SPEED2",name:"Gia tốc ×2",price:100,desc:"Một giờ thật, tín ngưỡng thêm tối đa 100 điểm."},
  {code:"SPEED3",name:"Gia tốc ×3",price:100,desc:"Một giờ thật, tín ngưỡng thêm tối đa 100 điểm."},
  {code:"REVIVE",name:"Hạt hồi sinh",price:100,desc:"Hồi sinh một linh hồn, cấp trở về 1."},
  {code:"HERO",name:"Dấu ấn anh hùng",price:1000,desc:"60% trở thành anh hùng; giới hạn theo cấp người chơi."},
  {code:"CHALLENGE",name:"Vé thách đấu",price:10,desc:"Mời người chơi khác; từ chối hoặc hết 24 giờ sẽ hoàn vé."},
  {code:"WOOD",name:"Gỗ",price:1,desc:"Dùng nâng cấp ô và xây công trình."},
  {code:"STONE",name:"Đá",price:1,desc:"Dùng nâng cấp ô và xây công trình."},
  {code:"DNA",name:"Tinh chất gene",price:10,desc:"Dùng nhân mẫu gene tại Kho Gene."},
  {code:"INSURANCE",name:"Bảo hiểm quay",price:10,desc:"Lần quay tiếp theo tăng thêm một bước bảo hiểm."},
] as const;
const EXTRA_NAMES:Record<string,string>={TILE:"Vé mở ô",TILE_HIGH:"Vé ô màu mỡ",SAMPLE:"Lấy mẫu gene",TRAIN:"Đánh tập"};
export const itemName = (code:string):string => MATERIALS.get(code)?.name ?? SHOP.find((x)=>x.code===code)?.name ?? EXTRA_NAMES[code] ?? BUILDING_NAMES[code] ?? (code.startsWith("GENE:")?cfg.genes.get(code.slice(5))?.name:undefined) ?? cfg.equipment.get(code)?.name ?? code;
export function quantity(g:PlayerGame,code:string):number{return g.world.stash.get(code)??0;}
export function grant(g:PlayerGame,code:string,count=1):void{g.world.stash.set(code,quantity(g,code)+count);}
export function spend(g:PlayerGame,code:string,count=1):void{if(quantity(g,code)<count)throw new GameError(`Không đủ ${itemName(code)}.`);g.world.stash.set(code,quantity(g,code)-count);}
export function charge(g:PlayerGame,points:number):void{if(g.world.faith<points*100)throw new GameError("Không đủ điểm tín ngưỡng.");g.world.faith-=points*100;}
const random=(g:PlayerGame)=>new Rng(g.world.seed^Math.imul(g.version+1,0x85ebca6b)^Math.imul(g.world.nextId+1,0xc2b2ae35));
export function roll(g:PlayerGame,price:10|100|1000):{code:string;name:string;pity:number;guaranteed:boolean}{
  const pool=gachaRows.filter((r)=>r.price===price);
  if(!pool.length)throw new GameError("Bể quay không tồn tại.");
  charge(g,price);
  const rng=random(g), index=price===10?0:price===100?1:2, limit=[10,20,30][index]!;
  let progress=(g.pity[index]??0)+1;
  if(quantity(g,"INSURANCE")>0){spend(g,"INSURANCE");progress++;}
  const guaranteed=progress>=limit;
  const rare=pool.length-1;
  let choice=rare;
  if(!guaranteed){let n=rng.int(10000);for(let k=0;k<pool.length;k++){n-=Math.round(pool[k]!.rate*10000);if(n<0){choice=k;break;}}}
  const row=pool[choice]!;
  g.pity[index]=choice===rare?0:progress;
  let code="FOOD";
  if(row.category==="Tăng tốc")code=price===10?"SPEED6":rng.pick(["SPEED72","SPEED2","SPEED3"]);
  else if(row.category==="Trang bị"){
    const rarity:GeneDef["rarity"]=price===10?"Thường":price===100?(rng.chance(333)?"Hiếm":"Ít gặp"):row.item.includes("Huyền thoại")?"Huyền thoại":"Sử thi";
    const items=[...cfg.equipment.values()].filter((e)=>e.rarity===rarity);code=rng.pick(items).code;
  }else if(row.category==="Gene"){
    const rarity:GeneDef["rarity"]=row.item.includes("Huyền thoại")?"Huyền thoại":price===1000?"Sử thi":price===100?"Hiếm":"Thường";
    const genes=[...cfg.genes.values()].filter((d)=>d.rarity===rarity&&d.heritable!=="Không");code="GENE:"+rng.pick(genes).code;
  }else if(row.category==="Công trình")code=rng.pick(Object.keys(BUILDING_NAMES));
  else if(row.category==="Vé")code="CHALLENGE";
  else if(row.category==="Lãnh thổ")code=price===1000?"TILE_HIGH":"TILE";
  else if(row.category==="Vật phẩm")code=row.item.includes("Hồi sinh")?"REVIVE":"HERO";
  grant(g,code,code==="FOOD"?5:1);
  g.xp++;
  return{code,name:itemName(code),pity:g.pity[index]!,guaranteed};
}

function building(g:PlayerGame,tileId:number|undefined,code:string){const tile=tileOf(g,tileId??0);if(!hasBuilding(tile,code))throw new GameError(`Cần ${BUILDING_NAMES[code]} trên ô này.`);return tile;}
function room(g:PlayerGame,tileId:number,size:number):void{const tile=tileOf(g,tileId);const used=g.world.individuals.filter((i)=>i.tileId===tileId).reduce((n,i)=>n+i.stats[S.SIZ]!,0);if(used+size>tile.capacity)throw new GameError("Ô không còn đủ sức chứa.");}

export function applyCommand(g:PlayerGame,c:GameCommand,now:number):{message:string;reward?:unknown}{
  const rng=random(g),t=g.world;
  switch(c.type){
    case"social":{const social=t.social??=emptySocial();social.policy=c.policy;social.migration=c.migration;return{message:"Đã lưu chính sách xã hội và di cư của lãnh thổ."};}
    case"rename":{individual(g,c.id).name=c.name.trim();bump(g,"rename");return{message:"Đã đặt tên cá thể."};}
    case"flags":{bump(g,"breedToggle");for(const id of c.ids){const i=individual(g,id);if(c.breed!==undefined)i.flags=c.breed?i.flags|FLAG.BREED:i.flags&~FLAG.BREED;if(c.protected!==undefined)i.flags=c.protected?i.flags|FLAG.PROTECTED:i.flags&~FLAG.PROTECTED;}return{message:"Đã lưu chế độ chăm sóc."};}
    case"equip":{const why=equipItem(cfg,t,individual(g,c.id),c.code);if(why)throw new GameError(why);bump(g,"equip");return{message:"Đã đeo trang bị."};}
    case"unequip":{if(!unequipItem(cfg,t,individual(g,c.id),c.code))throw new GameError("Cá thể không đeo món này.");return{message:"Đã trả trang bị về kho."};}
    case"move":{const tile=tileOf(g,c.tileId);let size=0;for(const id of c.ids){const i=individual(g,id);if(i.tileId===tile.id)continue;const old=tileOf(g,i.tileId??0);if(Math.abs((old.x??0)-(tile.x??0))+Math.abs((old.y??0)-(tile.y??0))>1&&!hasBuilding(old,"CT014")&&!hasBuilding(tile,"CT014"))throw new GameError("Chỉ di chuyển sang ô cạnh bên hoặc qua Cổng Di Cư.");size+=i.stats[S.SIZ]!;}room(g,tile.id,size);for(const id of c.ids){const i=individual(g,id);if(i.tileId!==tile.id){i.tileId=tile.id;i.lastMigrationTick=t.tick;i.counters[COUNTER_KEYS.indexOf("tilesVisited")]!++;}}bump(g,"move");return{message:"Đã chuyển cá thể sang ô mới."};}
    case"species":{if(t.individuals.length+4>WORLD_RULES.maxPopulation)throw new GameError("Đã đạt giới hạn dân số.");charge(g,WORLD_RULES.speciesPrice/100);const source=c.diet==="TA002"?"NUI_DA":c.diet==="TA005"?"HO":"DONG_CO";const tile=t.tiles.find((x)=>x.terrain===source&&x.capacity-t.individuals.filter((i)=>i.tileId===x.id).reduce((n,i)=>n+i.stats[S.SIZ]!,0)>=1600);if(!tile)throw new GameError("Cần một ô phù hợp còn ít nhất 16 sức chứa.");seedSpecies(g,c.name,c.diet,c.body,tile.id,4,c.social);g.xp+=10;bump(g,"species");return{message:"Một loài mới đã xuất hiện."};}
    case"buy":{const item=SHOP.find((x)=>x.code===c.code);if(!item)throw new GameError("Mặt hàng không tồn tại.");charge(g,item.price*c.count);grant(g,c.code,c.count);bump(g,"buy");return{message:`Đã mua ${c.count} ${item.name}.`};}
    case"roll":{const reward=roll(g,c.price);bump(g,"roll");return{message:`Nhận được ${reward.name}.`,reward};}
    case"defense":{for(const id of c.ids)individual(g,id);g.defense=[...c.ids];return{message:"Đã lưu đội hình phòng thủ."};}
    case"upgrade":{const tile=tileOf(g,c.tileId),level=tile.level??1;if(level>=10)throw new GameError("Ô đã đạt cấp tối đa.");charge(g,10*level);spend(g,"WOOD",20*level);spend(g,"STONE",15*level);bump(g,"upgrade");tile.level=level+1;tile.capacity+=Math.floor(cfg.sim.terrains.find((d)=>d.code===tile.terrain)!.capacity*50);g.xp+=5;return{message:`Ô đã lên cấp ${tile.level}.`};}
    case"build":{const tile=tileOf(g,c.tileId);if(!BUILDING_NAMES[c.code])throw new GameError("Công trình không tồn tại.");
      if(hasBuilding(tile,c.code))throw new GameError("Ô đã có công trình này.");
      if(t.tiles.reduce((n,x)=>n+buildingPlots(x).length,0)>=buildLimit(t.playerLevel))throw new GameError("Cần lên cấp người chơi để xây thêm.");
      const size=BUILDING_SIZE[c.code]??4,plots=tile.plots??=[];
      let cx=c.cx,cy=c.cy;if(cx===undefined||cy===undefined){const spot=findSpot(tileBlocked(tile,t.tiles),plots,size);if(!spot)throw new GameError(`Ô không còn chỗ trống ${size}×${size}.`);[cx,cy]=spot;}
      if(!fits(tileBlocked(tile,t.tiles),plots,cx,cy,size))throw new GameError("Chỗ này bị chặn hoặc đè lên công trình/tổ khác.");
      spend(g,c.code);spend(g,"WOOD",20);spend(g,"STONE",10);bump(g,"build");
      plots.push({id:nextPlotId(tile),kind:PLOT_BUILDING,code:c.code,cx,cy,size,owner:0,level:1,mark:-1,since:t.tick,work:0});
      if(c.code==="CT016")(tile.buildingState??=[])[0]=Math.floor(t.tick/288)%4;
      return{message:`Đã xây ${BUILDING_NAMES[c.code]}.`};}
    case"demolish":{const tile=tileOf(g,c.tileId),plots=tile.plots??[],p=plots.find((x)=>x.id===c.plotId);if(!p)throw new GameError("Không có công trình hay tổ này.");
      tile.plots=plots.filter((x)=>x!==p);bump(g,"demolish");
      if(p.kind===PLOT_BUILDING){grant(g,"WOOD",10);grant(g,"STONE",5);return{message:`Đã phá ${BUILDING_NAMES[p.code]}, hoàn lại 10 gỗ và 5 đá.`};}
      return{message:"Đã phá tổ; đàn sẽ phải dựng lại."};}
    case"upgradeBuilding":{const tile=tileOf(g,c.tileId),p=(tile.plots??[]).find((x)=>x.id===c.plotId&&x.kind===PLOT_BUILDING);if(!p)throw new GameError("Không có công trình này.");
      const max=BUILDING_MAX_LEVEL[p.code]??4;if(p.level>=max)throw new GameError(`${BUILDING_NAMES[p.code]} đã đạt cấp tối đa ${max}.`);
      // Nâng cấp cần thêm một bản thiết kế cùng loại và tín ngưỡng; huyền thoại đắt gấp ba.
      const cost=(max>=5?300:100)*p.level;spend(g,p.code);charge(g,cost);p.level++;bump(g,"upgrade");
      return{message:`${BUILDING_NAMES[p.code]} lên cấp ${p.level}${p.level===max?" (tối đa)":""}.`};}
    case"sculpt":return sculpt(g,c);
    case "craft": {
      const recipe = RECIPES.get(c.code);
      if (!recipe) throw new GameError("Không có công thức rèn này.");
      const count = c.count ?? 1;
      if (!Number.isInteger(count) || count < 1 || count > 10) throw new GameError("Mỗi lần chỉ rèn từ 1 đến 10 món.");
      const costs = Object.entries(recipe.cost);
      const faith = recipe.faith * count;
      // Kiểm tra cả lô trước khi thay đổi kho hoặc tín ngưỡng.
      for (const [code, qty] of costs) {
        if (quantity(g, code) < qty * count) throw new GameError(`Không đủ ${itemName(code)}.`);
      }
      if (t.faith < faith * 100) throw new GameError("Không đủ điểm tín ngưỡng.");
      syncQuestDay(g, now);
      for (const [code, qty] of costs) spend(g, code, qty * count);
      charge(g, faith);
      grant(g, c.code, count);
      bump(g, "craft", count);
      return { message: `Đã rèn ${count} ${itemName(c.code)}.` };
    }
    case"release":{
      // T29: loại cá thể khỏi đàn để nhường thức ăn cho con mới. Trang bị về kho; không tính là chết.
      const set=new Set(c.ids);const gone=t.individuals.filter((i)=>set.has(i.id));
      if(gone.length!==set.size)throw new GameError("Có cá thể không còn trong lãnh thổ.");
      for (const i of gone) {
        for (const code of i.equip) grant(g, code);
        for (const code of materialsOf(cfg, i)) grant(g, code, MATERIAL_ON_RELEASE);
      }
      t.individuals=t.individuals.filter((i)=>!set.has(i.id));
      if(g.defense)g.defense=g.defense.filter((id)=>!set.has(id));
      bump(g,"release",gone.length);
      return{message:`Đã thả ${gone.length} cá thể khỏi đàn.`};
    }
    case"moveBuilding":{const tile=tileOf(g,c.tileId),plots=tile.plots??[],p=plots.find((x)=>x.id===c.plotId&&x.kind===PLOT_BUILDING);if(!p)throw new GameError("Không có công trình này.");
      if(!fits(tileBlocked(tile,t.tiles),plots,c.cx,c.cy,p.size,p.id))throw new GameError("Chỗ này bị chặn hoặc đè lên công trình/tổ khác.");
      spend(g,"WOOD",5);p.cx=c.cx;p.cy=c.cy;return{message:`Đã dời ${BUILDING_NAMES[p.code]}.`};}
    case"quest":return{message:claimQuest(g,c.action,c.index,now,itemName)};
    case"recover":{if(t.individuals.length)throw new GameError("Chỉ khởi tạo lại đàn khi lãnh thổ không còn cá thể.");const tile=t.tiles.find((x)=>x.terrain==="DONG_CO");if(!tile)throw new GameError("Cần một ô đồng cỏ.");seedSpecies(g,"Mầm Sống Mới","TA001","HT039",tile.id,4);return{message:"Bốn cá thể mới đã được ban cho lãnh thổ."};}
    case"use":{
      const code=c.code;bump(g,"useItem");if(code==="FOOD")bump(g,"feed");if(code.startsWith("GENE:"))bump(g,"gene");
      if(code==="FOOD"){const tile=tileOf(g,c.tileId??0);spend(g,code);const st=tile.buildingState??=[];st[0]??=0;st[1]??=0;st[2]=(st[2]??0)+RATION_FOOD;return{message:`Ô có thêm ${RATION_FOOD} thức ăn mỗi loại đến hết năm game.`};}
      if(code==="SPEED6"||code==="SPEED72"){spend(g,code);acceleratedTicks(g,code==="SPEED6"?6:72,now,code==="SPEED6"?1000:10000);return{message:"Lãnh thổ đã tiến thêm thời gian."};}
      if(code==="SPEED2"||code==="SPEED3"){if(g.speedUntil>now)throw new GameError("Gia tốc hiện tại vẫn còn hiệu lực.");spend(g,code);g.speedMult=code==="SPEED2"?2:3;g.speedUntil=now+3600000;g.speedBudget=10000;return{message:`Đã bật gia tốc ×${g.speedMult} trong một giờ.`};}
      if(code==="TILE"||code==="TILE_HIGH"){if(t.tiles.length>=256)throw new GameError("Lãnh thổ đã đạt 256 ô.");spend(g,code);const tile=addTile(g,rng.pick(cfg.sim.terrains.filter(t => t.code !== "TU_DIA" && t.code !== "DAT_THIENG")).code);if(code==="TILE_HIGH"){tile.level=3;tile.capacity*=2;}return{message:"Đã mở thêm một ô lãnh thổ."};}
      if(code.startsWith("GENE:")){const i=individual(g,c.id??0),geneCode=code.slice(5);if(!cfg.genes.has(geneCode)||geneCode==="HY038")throw new GameError("Mẫu gene không thể sử dụng.");if(i.genes.some((r)=>r.code===geneCode))throw new GameError("Cá thể đã mang gene này.");if(i.lockedGene&&cfg.genes.get(i.lockedGene)!.line===cfg.genes.get(geneCode)!.line)throw new GameError("Gene đã phong ấn không được đổi bậc.");spend(g,code);i.genes.push({code:geneCode,tier:1,hidden:false});recalc(cfg,t.species.get(i.speciesId)!,i);i.hp=Math.min(i.hp,i.stats[S.HP]!);return{message:"Đã tiêm gene; gene chỉ biểu hiện khi đủ điều kiện và không bị xung đột."};}
      if(code==="HERO"){const i=individual(g,c.id??0);if(i.flags&FLAG.HERO)throw new GameError("Cá thể đã là anh hùng.");if(t.individuals.filter((x)=>x.flags&FLAG.HERO).length+g.souls.length>=t.playerLevel)throw new GameError("Đã đủ số anh hùng theo cấp người chơi.");spend(g,code);if(!rng.chance(600))return{message:"Dấu ấn chưa thức tỉnh được cá thể này."};i.flags|=FLAG.HERO;i.genes.push({code:"HY038",tier:1,hidden:false});recalc(cfg,t.species.get(i.speciesId)!,i);return{message:"Anh hùng đã thức tỉnh."};}
      if(code==="REVIVE"){const soul=g.souls.find((s)=>s.id===c.id&&(s.expiresAt===null||s.expiresAt>now));if(!soul)throw new GameError("Linh hồn không còn tồn tại.");if(t.individuals.length>=WORLD_RULES.maxPopulation)throw new GameError("Đã đạt giới hạn dân số.");const tile=tileOf(g,c.tileId??t.tiles[0]!.id);const i=makeIndividual(cfg,t,t.species.get(soul.speciesId)!,soul.genes.map((r)=>({...r})),rng,Int16Array.from(soul.look));room(g,tile.id,i.stats[S.SIZ]!);spend(g,code);i.tileId=tile.id;i.flags=soul.flags;i.name=soul.name;i.lockedGene=soul.lockedGene;i.store=i.stats[S.FOOD]!*12;t.individuals.push(i);g.souls=g.souls.filter((s)=>s!==soul);return{message:"Anh hùng đã trở lại ở cấp 1."};}
      if(code==="SAMPLE"){const tile=building(g,c.tileId,"CT006"),i=individual(g,c.id??0);if(i.tileId!==tile.id||!c.gene||c.gene==="HY038"||!i.genes.some((r)=>r.code===c.gene))throw new GameError("Chọn một gene hợp lệ của cá thể trên ô.");if(quantity(g,"GENE:"+c.gene)>=g.world.playerLevel*5)throw new GameError("Kho mẫu của gene này đã đầy.");spend(g,"DNA");grant(g,"GENE:"+c.gene);return{message:"Đã lưu một mẫu gene."};}
      if(code==="SACRIFICE"){const tile=building(g,c.tileId,"CT002"),donor=individual(g,c.id??0),recipient=individual(g,c.otherId??0);if(donor===recipient||donor.tileId!==tile.id||recipient.tileId!==tile.id)throw new GameError("Chọn hai cá thể khác nhau trên ô.");const options=donor.genes.filter((r)=>r.code!=="HY038"&&!recipient.genes.some((x)=>x.code===r.code));if(!options.length)throw new GameError("Không có gene mới để truyền.");recipient.genes.push({...rng.pick(options)});recalc(cfg,t.species.get(recipient.speciesId)!,recipient);recordDeath(g,donor,"env",now);t.individuals=t.individuals.filter((x)=>x!==donor);return{message:"Nghi thức đã truyền một gene; cá thể hiến tế đã mất."};}
      if(code==="HYBRID"){const tile=building(g,c.tileId,"CT005"),a=individual(g,c.id??0),b=individual(g,c.otherId??0);if(t.individuals.length>=WORLD_RULES.maxPopulation)throw new GameError("Đã đạt giới hạn dân số.");if(a===b||a.speciesId===b.speciesId||a.tileId!==tile.id||b.tileId!==tile.id)throw new GameError("Chọn hai cá thể khác loài trên ô.");charge(g,50);const aa=t.species.get(a.speciesId)!.base,bb=t.species.get(b.speciesId)!.base;const base=Int32Array.from(aa,(v,n)=>Math.floor((v+bb[n]!)/2));base[S.FER]=Math.floor(base[S.FER]!/2);const id=Math.max(...t.species.keys())+1;const sp={...t.species.get(a.speciesId)!,id,name:`Loài lai ${id}`,base,born:0,deaths:{battle:0,hunted:0,starve:0,old:0,env:0}};t.species.set(id,sp);const used=t.individuals.filter((i)=>i.tileId===tile.id).reduce((n,i)=>n+i.stats[S.SIZ]!,0);const child=breed(cfg,t,sp,a,b,rng,tile.capacity-used);if(!child)throw new GameError("Ô không đủ chỗ cho con lai.");if(rng.chance(700))child.genes.push({code:"SS017",tier:1,hidden:false});recalc(cfg,sp,child);child.tileId=tile.id;t.individuals.push(child);return{message:"Một loài lai mới đã ra đời."};}
      if(code==="SEAL"){const tile=building(g,c.tileId,"CT008"),i=individual(g,c.id??0);if(i.tileId!==tile.id||!c.gene||c.gene==="HY038"||/^SS00[1-4]$/.test(c.gene)||!i.genes.some((r)=>r.code===c.gene)||cfg.genes.get(c.gene)?.heritable==="Không")throw new GameError("Chọn gene di truyền của cá thể trên ô, trừ giới tính và anh hùng.");if(i.lockedGene)throw new GameError("Mỗi cá thể chỉ phong ấn một gene.");spend(g,"DNA");i.lockedGene=c.gene;return{message:"Đã khóa gene; con sinh ra giữ gene này và không đổi bậc."};}
      if(code==="WEATHER"){const tile=building(g,c.tileId,"CT016");const state=tile.buildingState??=[];state[0]=((state[0]??0)+1)%4;return{message:`Đã cố định mùa ${["xuân","hạ","thu","đông"][state[0]!]} trên ô.`};}
      throw new GameError("Vật phẩm cần được đeo hoặc xây trên ô; không thể dùng trực tiếp.");
    }
  }
}

/**
 * T28: vẽ địa hình từng ô nhỏ. Bỏ qua ô có công trình/tổ và ô không đổi gì.
 * Đào nước / lấp đất tốn tín ngưỡng; nguồn nước tốn nhiều hơn và tối đa SPRING_MAX mỗi ô; nâng tốn đá, hạ được trả đá.
 */
function sculpt(g:PlayerGame,c:Extract<GameCommand,{type:"sculpt"}>):{message:string}{
  const t=g.world,tile=tileOf(g,c.tileId),occ=occupancy(tile.plots??[],-1),links=terrainLinks(t.tiles,tile),cur=landform(tile.terrain,tile.id,links,tile.edits);
  const edits=tile.edits?[...tile.edits]:new Array<number>(CELLS).fill(EDIT_NONE);
  // loại gốc của ô (dòng chảy là kết quả tính ra, không phải loại ô)
  const kindOf=(k:number)=>edits[k]!>=0?cellKind(edits[k]!):cur.water[k]===W_STILL?CELL_WATER:CELL_LAND;
  let faith=0,stoneIn=0,stoneOut=0,changed=0;
  for(const k of c.cells){
    if(occ[k])continue;
    const lv=cur.level[k]!,w=cur.water[k]!;
    switch(c.tool){
      case"water":if(w===W_STILL)continue;edits[k]=encodeCell(lv,CELL_WATER);faith+=SCULPT_FAITH.water;break;
      case"spring":if(w===W_SPRING)continue;edits[k]=encodeCell(lv,CELL_SPRING);faith+=SCULPT_FAITH.spring;break;
      case"land":if(!w&&!cur.obstacle[k])continue;edits[k]=encodeCell(lv,CELL_LAND);faith+=SCULPT_FAITH.land;break;
      case"raise":if(lv>=LEVEL_MAX)continue;edits[k]=encodeCell(lv+1,kindOf(k));stoneIn+=SCULPT_STONE_RAISE;break;
      case"lower":if(lv<=0)continue;edits[k]=encodeCell(lv-1,kindOf(k));stoneOut+=SCULPT_STONE_LOWER;break;
    }
    changed++;
  }
  if(!changed)throw new GameError("Không có ô nhỏ nào thay đổi (ô có công trình hoặc tổ thì không vẽ được).");
  if(edits.filter((e)=>e>=0&&cellKind(e)===CELL_SPRING).length>SPRING_MAX)throw new GameError(`Mỗi ô chỉ đặt tối đa ${SPRING_MAX} nguồn nước.`);
  if(faith)charge(g,faith);
  if(stoneIn)spend(g,"STONE",stoneIn);
  if(stoneOut)grant(g,"STONE",stoneOut);
  tile.edits=edits.some((e)=>e>=0)?edits:undefined;
  bump(g,"sculpt",changed);
  const cost=[faith?`${faith} tín ngưỡng`:"",stoneIn?`${stoneIn} đá`:"",stoneOut?`nhận lại ${stoneOut} đá`:""].filter(Boolean).join(", ");
  return{message:`Đã vẽ ${changed} ô nhỏ${cost?` (${cost})`:""}.`};
}

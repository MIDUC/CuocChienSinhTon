import { packPlots, unpackPlots } from "@gameque/shared";
import { migrateLegacyBuilding } from "../sim/plots.js";
import { BUILDING_SIZE } from "../config.js";
import { formatGeneList, parseGeneList } from "@gameque/shared";
import type { Sql } from "../db.js";
import { DEATH_CAUSES, emptyTerritory, type Individual } from "../sim/index.js";
import type { PlayerGame } from "./model.js";
import { GameError, promotePlayer } from "./model.js";
import { emptySocial } from "../sim/socialTypes.js";

export async function loadGame(sql: Sql, id: string, lock = true): Promise<PlayerGame> {
  const { rows } = await sql.query(`SELECT w.*, a.username, a.display_name FROM game_worlds w
    JOIN game_accounts a ON a.id=w.account_id WHERE w.account_id=$1 ${lock ? "FOR UPDATE OF w" : ""}`, [id]);
  const row = rows[0];
  if (!row) throw new GameError("Không tìm thấy lãnh thổ.", 404);
  const [species, tiles, individuals, items, souls,groups,relations,events] = await Promise.all([
    sql.query("SELECT * FROM game_species WHERE account_id=$1 ORDER BY id", [id]),
    sql.query("SELECT * FROM game_tiles WHERE account_id=$1 ORDER BY id", [id]),
    sql.query("SELECT * FROM game_individuals WHERE account_id=$1 ORDER BY id", [id]),
    sql.query("SELECT code,qty FROM game_items WHERE account_id=$1", [id]),
    sql.query("SELECT * FROM game_souls WHERE account_id=$1 ORDER BY id", [id]),
    sql.query("SELECT * FROM game_social_groups WHERE account_id=$1 ORDER BY tile_id,species_id",[id]),
    sql.query("SELECT * FROM game_relations WHERE account_id=$1 ORDER BY relation_order,relation_key",[id]),
    sql.query("SELECT * FROM game_social_events WHERE account_id=$1 ORDER BY seq",[id]),
  ]);
  const world = emptyTerritory(Number(row.seed), row.player_level);
  world.tick = row.tick; world.faith = Number(row.faith); world.faithCarry = row.faith_carry; world.nextId = row.next_id;
  for (const s of species.rows) world.species.set(s.id, { id: s.id, name: s.name, base: Int32Array.from(s.base_stats), sexMode: s.sex_mode,
    look: Int16Array.from(s.look), born: s.born, deaths: Object.fromEntries(DEATH_CAUSES.map((c, i) => [c, s.deaths[i] ?? 0])) as any });
  world.tiles = tiles.rows.map((t) => ({ id: t.id, x: t.x, y: t.y, terrain: t.terrain, capacity: t.capacity, level: t.level,
    res: Object.fromEntries(["CO", "DA", "NUOC", "SANG", "XAC"].map((r, i) => [r, t.resources[i] ?? 0])) as any,
    building: t.building ?? undefined, buildingState: t.building_state, plots: unpackPlots(t.plot_ints, t.plot_codes), edits: t.edits?.length === 100 ? t.edits.map(Number) : undefined, stock: t.food_stock?.length ? t.food_stock.map(Number) : undefined }));
  for (const t of world.tiles) migrateLegacyBuilding(t, BUILDING_SIZE[t.building ?? ""] ?? 4);
  world.individuals = individuals.rows.map((i): Individual => ({ id: i.id, speciesId: i.species_id, tileId: i.tile_id, seed: Number(i.seed),
    name: i.name ?? undefined, lockedGene:i.locked_gene??undefined,lastMigrationTick:i.last_migration_tick, parents:i.parents?.length?i.parents:undefined, nextBreedTick:i.next_breed_tick>0?i.next_breed_tick:undefined, age: i.age, level: i.level, xp: i.xp, hp: i.hp, hunger: i.hunger, store: i.food_store, flags: i.flags,
    genes: parseGeneList(i.genes.join(",")), stats: Int32Array.from(i.stats), counters: Int32Array.from(i.counters), look: Int16Array.from(i.look), equip: i.equipment }));
  world.stash = new Map(items.rows.map((i) => [i.code, Number(i.qty)]));
  world.social={...emptySocial(),policy:row.social_policy,migration:row.social_migration,nextEvent:row.social_seq,
    groups:groups.rows.map((x)=>({tileId:x.tile_id,speciesId:x.species_id,count:x.population,leaderId:x.leader_id,cohesion:x.cohesion,morale:x.morale,hungry:x.hungry,young:x.young,workers:x.workers,guards:x.guards,carers:x.carers,shared:x.shared,workBonus:x.work_bonus,births:x.births,deaths:x.deaths})),
    relations:new Map(relations.rows.map((x)=>[x.relation_key,{tileA:x.tile_a,tileB:x.tile_b,a:x.species_a,b:x.species_b,bond:x.bond,tension:x.tension,meetings:x.meetings,shared:x.shared,trade:x.trade,huntsA:x.hunts_a,huntsB:x.hunts_b,lastTick:x.last_tick}])),
    events:events.rows.map((x)=>({seq:x.seq,tick:x.tick,tileId:x.tile_id,kind:x.kind,a:x.species_a,b:x.species_b,amount:x.amount,unitId:x.unit_id})),
  };
  return { id, username: row.username, name: row.display_name, world, lastTickAt: Number(row.last_tick_at), version: row.version,
    xp: row.xp, pveLevel: row.pve_level, speedUntil: Number(row.speed_until), speedMult: row.speed_mult, speedBudget: Number(row.speed_budget),
    pity: row.pity, defense: row.defense, progress: row.progress ?? [],
    quest: { day: row.quest_day ?? -1, base: row.quest_base ?? [], claimed: row.quest_claimed ?? 0, story: row.story_step ?? 0, checkinDay: row.checkin_day ?? -1, streak: row.checkin_streak ?? 0 }, souls: souls.rows.map((s) => ({ id: s.id, speciesId: s.species_id, seed: Number(s.seed), name: s.name ?? undefined,
      flags: s.flags, lockedGene:s.locked_gene??undefined, genes: parseGeneList(s.genes.join(",")), stats: Int32Array.from(s.stats), look: Int16Array.from(s.look), expiresAt: s.expires_at === null ? null : Number(s.expires_at) })) };
}

async function insertRows(sql: Sql, table: string, columns: string[], rows: unknown[][]): Promise<void> {
  // Tên bảng/cột chỉ do mã nguồn truyền; tất cả giá trị đều dùng tham số SQL.
  for (let start = 0; start < rows.length; start += 250) {
    const chunk = rows.slice(start, start + 250);
    const values: unknown[] = [];
    const groups = chunk.map((row) => "(" + row.map((v) => { values.push(v); return "$" + values.length; }).join(",") + ")");
    await sql.query(`INSERT INTO ${table} (${columns.join(",")}) VALUES ${groups.join(",")}`, values);
  }
}

/** Ghi trong transaction đang khóa người chơi; mảng chỉ số/gene không chuyển thành JSON. */
export async function saveGame(sql: Sql, g: PlayerGame): Promise<void> {
  promotePlayer(g);
  g.version++;
  const t = g.world;
  await sql.query(`INSERT INTO game_worlds(account_id,seed,tick,player_level,faith,faith_carry,next_id,last_tick_at,version,xp,pve_level,speed_until,speed_mult,speed_budget,pity,defense)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    ON CONFLICT(account_id) DO UPDATE SET seed=$2,tick=$3,player_level=$4,faith=$5,faith_carry=$6,next_id=$7,last_tick_at=$8,version=$9,xp=$10,pve_level=$11,speed_until=$12,speed_mult=$13,speed_budget=$14,pity=$15,defense=$16`,
    [g.id,t.seed,t.tick,t.playerLevel,t.faith,t.faithCarry,t.nextId,g.lastTickAt,g.version,g.xp,g.pveLevel,g.speedUntil,g.speedMult,g.speedBudget,g.pity,g.defense]);
  for (const table of ["game_individuals", "game_souls", "game_items", "game_tiles", "game_species"]) await sql.query(`DELETE FROM ${table} WHERE account_id=$1`, [g.id]);
  await insertRows(sql, "game_species", ["account_id","id","name","base_stats","sex_mode","look","born","deaths"], [...t.species.values()].map((s) =>
    [g.id,s.id,s.name,[...s.base],s.sexMode,[...s.look],s.born,DEATH_CAUSES.map((c) => s.deaths[c])]));
  await insertRows(sql, "game_tiles", ["account_id","id","x","y","terrain","capacity","resources","level","building","building_state","plot_ints","plot_codes","edits","food_stock"], t.tiles.map((x) =>
    [g.id,x.id,x.x ?? 0,x.y ?? 0,x.terrain,x.capacity,[x.res.CO,x.res.DA,x.res.NUOC,x.res.SANG,x.res.XAC],x.level ?? 1,null,Array.from(x.buildingState??[],(n)=>n??0),packPlots(x.plots??[]).ints,packPlots(x.plots??[]).codes,x.edits??[],x.stock??[]]));
  await insertRows(sql, "game_individuals", ["account_id","id","species_id","tile_id","seed","name","age","level","xp","hp","hunger","food_store","flags","genes","stats","counters","look","equipment","locked_gene","last_migration_tick","parents","next_breed_tick"], t.individuals.map((i) =>
    [g.id,i.id,i.speciesId,i.tileId ?? t.tiles[0]!.id,i.seed,i.name ?? null,i.age,i.level,i.xp,i.hp,i.hunger,i.store,i.flags,formatGeneList(i.genes).split(",").filter(Boolean),[...i.stats],[...i.counters],[...i.look],i.equip,i.lockedGene??null,i.lastMigrationTick??-1000,i.parents??[],i.nextBreedTick??0]));
  await insertRows(sql, "game_items", ["account_id","code","qty"], [...t.stash].filter(([, n]) => n > 0).map(([code,n]) => [g.id,code,n]));
  await insertRows(sql, "game_souls", ["account_id","id","species_id","seed","name","flags","genes","stats","look","expires_at","locked_gene"], g.souls.map((s) =>
    [g.id,s.id,s.speciesId,s.seed,s.name ?? null,s.flags,formatGeneList(s.genes).split(",").filter(Boolean),[...s.stats],[...s.look],s.expiresAt,s.lockedGene??null]));
  const social=t.social??emptySocial();
  await sql.query("UPDATE game_worlds SET social_policy=$2,social_migration=$3,social_seq=$4 WHERE account_id=$1",[g.id,social.policy,social.migration,social.nextEvent]);
  const q=g.quest;
  await sql.query("UPDATE game_worlds SET progress=$2,quest_day=$3,quest_base=$4,quest_claimed=$5,story_step=$6,checkin_day=$7,checkin_streak=$8 WHERE account_id=$1",[g.id,g.progress??[],q?.day??-1,q?.base??[],q?.claimed??0,q?.story??0,q?.checkinDay??-1,q?.streak??0]);
  for(const table of ["game_social_groups","game_relations","game_social_events"])await sql.query(`DELETE FROM ${table} WHERE account_id=$1`,[g.id]);
  await insertRows(sql,"game_social_groups",["account_id","tile_id","species_id","population","leader_id","cohesion","morale","hungry","young","workers","guards","carers","shared","work_bonus","births","deaths"],social.groups.map((x)=>[g.id,x.tileId,x.speciesId,x.count,x.leaderId,x.cohesion,x.morale,x.hungry,x.young,x.workers,x.guards,x.carers,x.shared,x.workBonus,x.births,x.deaths]));
  await insertRows(sql,"game_relations",["account_id","relation_key","tile_a","tile_b","species_a","species_b","bond","tension","meetings","shared","trade","hunts_a","hunts_b","last_tick","relation_order"],[...social.relations].map(([key,x],order)=>[g.id,key,x.tileA,x.tileB,x.a,x.b,x.bond,x.tension,x.meetings,x.shared,x.trade,x.huntsA,x.huntsB,x.lastTick,order]));
  await insertRows(sql,"game_social_events",["account_id","seq","tick","tile_id","kind","species_a","species_b","amount","unit_id"],social.events.map((x)=>[g.id,x.seq,x.tick,x.tileId,x.kind,x.a,x.b,x.amount,x.unitId]));
}

export function json(value: unknown): string {
  return JSON.stringify(value, (_key, v) => v instanceof Map ? [...v] : ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v);
}

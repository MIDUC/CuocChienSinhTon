/**
 * Mô phỏng lãnh thổ trên terminal, không cần DB (giai đoạn 1).
 * Chạy: pnpm sim [seed] [số năm game]
 * Mặc định: 4 ô (2 đồng cỏ, rừng, hồ), 2 loài ăn cỏ + 1 loài ăn thịt, 14 năm game (~3,5 ngày thật).
 */
import { STAT_INDEX as S, TICKS_PER_YEAR, gene } from "@gameque/shared";
import { config } from "./config.js";
import { DEATH_CAUSES, FLAG, advance, capacityTotal, capacityUsed, makeTerritory, type TickReport } from "./sim/index.js";

const seed = Number(process.argv[2] ?? 1);
const years = Number(process.argv[3] ?? 14);

const t = makeTerritory(config, seed, ["DONG_CO", "DONG_CO", "RUNG", "HO"], [
  { name: "Que Cỏ A", diet: "TA001", count: 12 },
  { name: "Que Cỏ B", diet: "TA001", count: 12 },
  { name: "Que Săn", diet: "TA006", count: 4 },
], 3);

console.log(`Seed ${seed}, ${years} năm game = ${years * TICKS_PER_YEAR} nhịp = ${(years * 6).toFixed(0)} giờ thật\n`);
for (const sp of t.species.values()) {
  const g0 = t.individuals.find((i) => i.speciesId === sp.id)!.genes;
  const pick = (slot: string) => gene(config, g0.find((g) => config.sim.slots.find((s) => s.name === slot)!.codes.includes(g.code))!.code).name;
  console.log(`#${sp.id} ${sp.name} (${sp.sexMode}, ${pick("Dáng cơ thể")}, ${pick("Màu")}, cong lưng ${sp.look[0]}°)`);
}

let year: TickReport[] = [];
const sum = (k: "births" | "hunts" | "huntsOk" | "levelUps" | "heroes") => year.reduce((s, r) => s + r[k], 0);

const header = ["Năm", ...[...t.species.values()].map((s) => `${s.name} (số/cấp TB)`), "Sinh", "Chết: đánh/săn/đói/già/mt", "Săn ok", "Sức chứa", "Cỏ", "Điểm TN"];
console.log("\n" + header.join(" | "));

advance(config, t, years * TICKS_PER_YEAR, (r) => {
  year.push(r);
  if (t.tick % TICKS_PER_YEAR !== 0) return;
  const cols = [...t.species.values()].map((sp) => {
    const inds = t.individuals.filter((i) => i.speciesId === sp.id);
    const lvl = inds.length ? (inds.reduce((s, i) => s + i.level, 0) / inds.length).toFixed(1) : "-";
    return `${inds.length}/${lvl}`.padEnd(8);
  });
  const deaths = DEATH_CAUSES.map((c) => year.reduce((s, r) => s + r.deaths[c], 0)).join("/");
  const co = t.tiles.reduce((s, x) => s + x.res.CO, 0) / 100;
  console.log([
    String(t.tick / TICKS_PER_YEAR).padStart(3), ...cols, sum("births"), deaths, `${sum("huntsOk")}/${sum("hunts")}`,
    `${(capacityUsed(t) / 100).toFixed(0)}/${capacityTotal(t) / 100}`, co.toFixed(0), (t.faith / 100).toFixed(2),
  ].join(" | "));
  const ms = year.flatMap((r) => r.milestones);
  if (ms.length) console.log(`      mốc hành động: ${ms.map((c) => gene(config, c).name).join(", ")}`);
  year = [];
});

console.log("\nKết thúc:");
for (const sp of t.species.values()) {
  const inds = t.individuals.filter((i) => i.speciesId === sp.id);
  const heroes = inds.filter((i) => i.flags & FLAG.HERO).length;
  console.log(`  ${sp.name}: còn ${inds.length}, đã sinh ${sp.born}, anh hùng ${heroes}, chết ${JSON.stringify(sp.deaths)}`);
  const top = [...inds].sort((a, b) => b.level - a.level)[0];
  if (top) {
    console.log(`    mạnh nhất: cấp ${top.level}, tuổi ${(top.age / TICKS_PER_YEAR).toFixed(1)} năm, HP ${top.stats[S.HP]! / 100}, ATK ${top.stats[S.ATK]! / 100}, ${top.genes.length} gene`);
  }
}

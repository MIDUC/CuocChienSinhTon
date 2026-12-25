/**
 * Mô phỏng bộ lạc bản mới bằng người chơi máy (`clan/bot.ts`), không cần DB.
 *   pnpm sim:bo-lac [seed] [ngày thật]          xem một bộ lạc theo ngày
 *   pnpm sim:bo-lac quet [số lượt] [ngày thật]  chạy nhiều seed, in mốc ngày
 * Máy chơi kiểu đều tay: vào 4 lần mỗi ngày thật, không nạp, quay hết vàng, dồn thẻ cho một người.
 */
import { soldiers } from "./clan/army.js";
import { visit } from "./clan/bot.js";
import { REALMS, RICE, STONE, TIER_NAMES, WOOD } from "./clan/catalog.js";
import { COUNTERS, families, newClan, nextTier, stepYear, sumOf } from "./clan/clan.js";
import * as R from "./clan/rules.js";

const quantile = (list: number[], q: number) => [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))]!;
const day = (years: number) => (years / R.YEARS_PER_DAY).toFixed(1);
function main(): void {
  const args = process.argv.slice(2), sweep = args[0] === "quet", runs = sweep ? Number(args[1] ?? 20) : 1, days = Number(args[sweep ? 2 : 1] ?? 60);
  const tiers = TIER_NAMES.map((): number[] => []), realms = REALMS.map((): number[] => []), bosses = Array.from({ length: R.CHAPTERS }, (): number[] => []), ready = TIER_NAMES.map((): number[] => []), pops: number[][] = []; let fights = 0, wins = 0, low = 1e9, raids = 0, hunger = 0;
  for (let s = 0; s < runs; s++) {
    const t = newClan(sweep ? s + 1 : Number(args[0] ?? 1)), row: number[] = [];
    if (!sweep) console.log("Ngày | Cấp | Dân/Nhà/Gia đình | No | Lúa/Gỗ/Đá | Bạc/Vàng | Dân tâm | Ô có công trình | Chờ xây | LK/TC/KĐ/NA/HT | Lượt quay | Ải | Lính | Sách | Đan đã luyện");
    let tier = 0, top = 0, boss = 0, able = 0;
    for (let y = 0; y < days * R.YEARS_PER_DAY; y++) {
      if (y % 3 === 0) visit(t);
      const log = stepYear(t); low = Math.min(low, t.people.length);
      if (log.fed < 100) hunger++; raids += log.events.filter((e) => e.kind === "raid").length;
      while (boss < Math.floor(t.stage / R.STAGES_PER_CHAPTER)) bosses[boss++]!.push(t.year);
      const next = nextTier(t); if (able <= t.tier && next && next.pop >= next.popNeed && next.have >= next.need) { able = t.tier + 1; ready[able]!.push(t.year); }
      while (tier < t.tier) tiers[++tier]!.push(t.year);
      for (const m = Math.max(...t.people.map((p) => p.realm)); top < m;) realms[++top]!.push(t.year);
      if (t.year % R.YEARS_PER_DAY === 0) {
        const d = t.year / R.YEARS_PER_DAY; row[d] = t.people.length;
        if (!sweep) { const n = REALMS.map((_, r) => t.people.filter((p) => p.realm === r).length), u = (g: number) => Math.floor(t.goods[g]! / R.CENT); console.log([d, TIER_NAMES[t.tier], `${t.people.length}/${sumOf(t).homes}/${families(t)}`, log.fed, `${u(RICE)}/${u(WOOD)}/${u(STONE)}`, `${Math.floor(t.silver / R.CENT)}/${t.gold}`, t.morale, `${t.cells.filter(Boolean).length}/${t.cells.length}`, t.queue.length, n.slice(1).join("/"), t.counters[1], t.stage, soldiers(t), t.books.length, t.counters[COUNTERS.indexOf("pills")]].join(" | ")); }
      }
    }
    pops.push(row); fights += t.counters[COUNTERS.indexOf("fights")]!; wins += t.counters[COUNTERS.indexOf("stages")]!;
    if (!sweep) console.log("Còn thiếu để lên cấp:", nextTier(t));
  }
  const line = (list: number[]) => list.length ? `${day(quantile(list, 0))} / ${day(quantile(list, 0.5))} / ${day(quantile(list, 1))} (${list.length}/${runs})` : "chưa có";
  console.log(`${runs} lượt × ${days} ngày. Mốc: sớm nhất / giữa / muộn nhất`);
  tiers.forEach((l, k) => { if (k) console.log(`  ${TIER_NAMES[k]}: ${line(l)}`); }); realms.forEach((l, k) => { if (k) console.log(`  ${REALMS[k]} đầu tiên: ${line(l)}`); });
  bosses.forEach((l, k) => console.log(`  Qua ải thăng cấp chương ${k + 1}: ${line(l)}${k < 4 ? `; đủ dân và người tu: ${line(ready[k + 1]!)}` : ""}`));
  console.log(`  Mỗi lượt ${(fights / runs).toFixed(0)} trận, thắng mới ${(wins / runs).toFixed(0)} ải.`);
  console.log(`  Dân mức giữa: ${[3, 7, 14, 21, 32, 45, 60, 90].filter((d) => d <= days).map((d) => `ngày ${d}: ${quantile(pops.map((r) => r[d]!), 0.5)}`).join(", ")}. Ít nhất từng có: ${low}. Mỗi lượt ${(hunger / runs).toFixed(1)} năm đói, ${(raids / runs).toFixed(1)} lần bị cướp.`);
}
main();

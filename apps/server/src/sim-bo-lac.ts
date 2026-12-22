/**
 * Mô phỏng bộ lạc tu tiên trên terminal, không cần DB.
 *   pnpm sim:bo-lac [seed] [ngày thật]        xem một bộ lạc từng ngày
 *   pnpm sim:bo-lac quet [số lượt] [ngày thật]  chạy nhiều seed, in mốc lên cấp
 */
import { REALMS, TIERS, TRIBE_YEARS_PER_DAY } from "./tribe/rules.js";
import { autoJobs, newTribe, population, realmCounts, stepYear } from "./tribe/tribe.js";

const args = process.argv.slice(2);
const day = (year: number) => (year / TRIBE_YEARS_PER_DAY).toFixed(1);

if (args[0] === "quet") {
  const runs = Number(args[1] ?? 40), days = Number(args[2] ?? 90);
  const reach: number[][] = TIERS.map(() => []), full: number[] = [], lowest: number[] = [], end: number[][] = [];
  let hungryYears = 0, starved = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const t = newTribe(seed);
    let min = population(t), isFull = false;
    for (let y = 1; y <= days * TRIBE_YEARS_PER_DAY; y++) {
      const r = stepYear(t), n = population(t);
      if (r.tierUp) reach[t.tier]!.push(y);
      if (!isFull && n >= 45000) { isFull = true; full.push(y); }
      if (r.fed < 100) hungryYears++;
      starved += r.starved;
      min = Math.min(min, n);
    }
    lowest.push(min);
    end.push([population(t), ...realmCounts(t).slice(1), t.named.length]);
  }
  const mid = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;
  const line = (a: number[]) => a.length ? `${day(Math.min(...a))} / ${day(mid(a))} / ${day(Math.max(...a))}  (${a.length}/${runs} lượt)` : "chưa lượt nào";
  console.log(`${runs} lượt × ${days} ngày thật (${days * TRIBE_YEARS_PER_DAY} năm game). Ngày đạt: sớm nhất / giữa / muộn nhất`);
  TIERS.forEach((x, k) => { if (k) console.log(`  ${x.name}: ${line(reach[k]!)}`); });
  console.log(`  45.000 dân: ${line(full)}`);
  console.log(`Dân thấp nhất từng có: ${Math.min(...lowest)}. Năm thiếu ăn: ${((hungryYears * 100) / (runs * days * TRIBE_YEARS_PER_DAY)).toFixed(1)}%, chết đói ${Math.round(starved / runs)} người mỗi lượt.`);
  console.log(`Cuối kỳ, trung vị: ${["dân", ...REALMS.slice(1), "có tên"].map((name, k) => `${name} ${mid(end.map((e) => e[k]!))}`).join(", ")}`);
} else {
  const seed = Number(args[0] ?? 1), days = Number(args[1] ?? 60);
  const t = newTribe(seed);
  console.log(`Seed ${seed}, ${days} ngày thật\nNgày | Năm | Cấp | Dân/Chỗ ở | No | Lương thực | ${REALMS.slice(1).join("/")} | Ruộng/Khai thác/Xây/Canh`);
  for (let y = 1; y <= days * TRIBE_YEARS_PER_DAY; y++) {
    const r = stepYear(t);
    if (r.tierUp) console.log(`     ★ Năm ${y}: lên ${TIERS[t.tier]!.name}`);
    if (y % TRIBE_YEARS_PER_DAY) continue;
    const j = t.jobs ?? autoJobs(t);
    console.log([y / TRIBE_YEARS_PER_DAY, y, TIERS[t.tier]!.name, `${population(t)}/${t.homes}`, `${r.fed}%`, Math.floor(t.food / 100), realmCounts(t).slice(1).join("/"), `${j.farm}/${j.gather}/${j.build}/${j.guard}`].join(" | "));
  }
}

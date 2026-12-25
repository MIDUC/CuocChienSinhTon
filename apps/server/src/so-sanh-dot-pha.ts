/** So sánh luật đột phá: số năm trung bình lên từng cảnh giới và tỉ lệ chết. npx tsx src/so-sanh-dot-pha.ts [số người] [năm] [tốc độ %] */
import { Rng } from "@gameque/shared";
import { healYear } from "./clan/army.js";
import { REALMS } from "./clan/catalog.js";
import { newClan } from "./clan/clan.js";
import { cultivateOne, realmCap } from "./clan/cultivate.js";
import { newcomer } from "./clan/people.js";
const [N = 2000, YEARS = 600, SPEED = 0] = process.argv.slice(2).map(Number);
const t = newClan(7), rng = new Rng(12345), reach = REALMS.map((): number[] => []); let dead = 0;
for (let k = 0; k < N; k++) {
  let p = newcomer(rng, 100000 + k, t.year - 16, [0, 1, 2, 3, 4, 5], { age: 16, rootPct: 100 }); p.way = p.gift; p.known = 0xffff;
  while (realmCap(p) < 4) { p = newcomer(rng, 100000 + k, t.year - 16, [0, 1, 2, 3, 4, 5], { age: 16, rootPct: 100 }); p.way = p.gift; p.known = 0xffff; }
  t.people = [p]; t.secluded = [];
  for (let y = 1; y <= YEARS; y++) {
    const was = p.realm, r = cultivateOne(t, rng, p, SPEED, 0, []);
    if (r === "death") { dead++; break; }
    if (p.realm > was) reach[p.realm]!.push(y);
    healYear(t);
    if (p.realm >= 5) break;
  }
}
const avg = (l: number[]) => l.length ? (l.reduce((a, b) => a + b, 0) / l.length).toFixed(0) : "-";
const med = (l: number[]) => l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : "-";
console.log(`${N} người đủ linh căn lên Nguyên Anh, tối đa ${YEARS} năm, tốc độ +${SPEED}%`);
for (let r = 2; r <= 4; r++) console.log(`  ${REALMS[r]}: ${reach[r]!.length} người tới (${((reach[r]!.length * 100) / N).toFixed(1)}%), trung bình ${avg(reach[r]!)} năm, giữa ${med(reach[r]!)} năm`);
console.log(`  Chết vì thiên kiếp: ${dead} (${((dead * 100) / N).toFixed(1)}%)`);

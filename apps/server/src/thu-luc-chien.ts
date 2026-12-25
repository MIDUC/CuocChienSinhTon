/** Thử: đội lực chiến cao hơn có thường thắng không. Hai đội 5 người ngẫu nhiên đánh nhau, đếm số trận đội lực chiến cao hơn thắng. */
import { Rng } from "@gameque/shared";
import { ARTS, PATHS } from "./clan/catalog.js";
import { fight } from "./clan/battle.js";
import { makeFighter, power } from "./clan/fighters.js";
const rng = new Rng(7), books = [...ARTS.values()];
const man = () => { const tu = rng.int(3) > 0, realm = tu ? 1 + rng.int(3) : 0; return makeFighter({ name: "x", attrs: Array.from({ length: 7 }, () => rng.range(20, 70)), path: tu ? rng.int(PATHS.length) : -1, realm, layer: tu ? 1 + rng.int(10) : 0, roots: 0, arts: books.filter((a) => a.grade === 0), arm: tu ? 0 : rng.int(6), bone: true }); };
const buckets = new Map<string, [number, number]>();
let agree = 0, n = 0;
for (let i = 0; i < 2000; i++) {
  const a = Array.from({ length: 5 }, man), b = Array.from({ length: 5 }, man), pa = a.reduce((s, f) => s + power(f), 0), pb = b.reduce((s, f) => s + power(f), 0);
  const r = fight({ seed: i, mine: a, foes: b, retreat: 0 }), gap = Math.max(pa, pb) / Math.max(1, Math.min(pa, pb));
  const key = gap < 1.1 ? "chênh dưới 10%" : gap < 1.25 ? "chênh 10–25%" : gap < 1.5 ? "chênh 25–50%" : "chênh trên 50%";
  const ok = (pa >= pb) === r.win, x = buckets.get(key) ?? [0, 0]; x[0] += ok ? 1 : 0; x[1]++; buckets.set(key, x); agree += ok ? 1 : 0; n++;
}
console.log(`Đội lực chiến cao hơn thắng ${Math.round((agree * 100) / n)}% trong ${n} trận.`);
for (const k of ["chênh dưới 10%", "chênh 10–25%", "chênh 25–50%", "chênh trên 50%"]) { const x = buckets.get(k); if (x) console.log(`  ${k}: ${Math.round((x[0] * 100) / x[1])}% (${x[1]} trận)`); }

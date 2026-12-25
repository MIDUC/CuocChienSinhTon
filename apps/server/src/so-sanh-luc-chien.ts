/** So các cách tính lực chiến. MODE=C (đang dùng) | A (K=..) | B. */
import { Rng } from "@gameque/shared";
import { ARTS } from "./clan/catalog.js";
import { fight, type Fighter } from "./clan/battle.js";
import { makeFighter, power, powerParts } from "./clan/fighters.js";
import * as R from "./clan/rules.js";
const MODE = process.env.MODE ?? "C", K = Number(process.env.K ?? 10), N = Number(process.env.N ?? 3000);
const share = (n: number, p: number) => Math.floor((n * p) / 100);
const dps = (f: Fighter) => { const art = f.arts.reduce((n, id, k) => { const a = ARTS.get(id)!; return n + Math.floor(share(a.pct ?? 120, f.skill[k]!) / a.cd!); }, 0); return f.atk * (f.haste / 100) * (1000 / (R.ATTACK_MS[f.path] ?? 1000)) * R.SPLASH[f.realm]! * (1 + art / 100); };
const KA = Number(process.env.KA ?? 10), KD = Number(process.env.KD ?? 10);
const P = (f: Fighter): number => MODE === "D" ? (() => { const p = powerParts(f); return f.hp + f.atk * KA + f.def * KD + p.art; })() : MODE === "A" ? (f.atk * (f.hp + f.def * K)) / 100 : MODE === "B" ? (dps(f) * f.hp * f.def) / 1e5 : power(f);
const DEG = MODE === "A" ? 2 : MODE === "B" ? 3 : 1; // để so "gần bằng" cùng một thước
const rng = new Rng(11), books = [...ARTS.values()];
const groups = [[0, -1, "Người thường"], [1, 2, "Luyện Khí, Kiếm"], [1, 6, "Luyện Khí, Thể"], [2, 0, "Trúc Cơ, Đạo"], [2, 9, "Trúc Cơ, Vu"], [3, 3, "Kim Đan, Ma"]] as const;
const out: string[] = [];
let tc = 0, tn = 0, dc = 0, dn = 0;
for (const [realm, path, name] of groups) {
  let near = 0, cannon = 0, tank = 0, tankN = 0, agree = 0, n = 0;
  for (let i = 0; i < N; i++) {
    const layer = realm ? 1 + rng.int(10) : 0;
    const mk = () => makeFighter({ name: "x", attrs: Array.from({ length: 7 }, () => rng.range(20, 120)), path, realm, layer, roots: 0, arts: books.filter((a) => a.grade === 0), bone: true, arm: realm ? 0 : rng.int(6) });
    const a = mk(), b = mk(), pa = P(a), pb = P(b), w = fight({ seed: i, mine: [a], foes: [b], retreat: 0 }).win;
    n++; if ((pa >= pb) === w) agree++;
    if (Math.abs(Math.log(pa / pb)) / DEG < 0.03) {
      near++; if ((a.atk / a.hp > b.atk / b.hp) === w) cannon++;
      if ((a.atk > b.atk) !== (a.def > b.def)) { tankN++; if ((a.def > b.def) === w) tank++; }
    }
  }
  tc += cannon; tn += near; dc += tank; dn += tankN;
  out.push(`${name}: đoán đúng ${Math.round(agree * 100 / n)}%, công cao thắng ${Math.round(cannon * 100 / Math.max(1, near))}% (${near} cặp), thủ cao gặp công cao: thủ thắng ${Math.round(tank * 100 / Math.max(1, tankN))}%`);
}
// 5 chọi 5, đội cộng lực chiến từng người.
const man = () => { const tu = rng.int(3) > 0, realm = tu ? 1 + rng.int(3) : 0; return makeFighter({ name: "x", attrs: Array.from({ length: 7 }, () => rng.range(20, 70)), path: tu ? rng.int(10) : -1, realm, layer: tu ? 1 + rng.int(10) : 0, roots: 0, arts: books.filter((a) => a.grade === 0), arm: tu ? 0 : rng.int(6), bone: true }); };
let team = 0, close = 0, closeOk = 0;
for (let i = 0; i < 2000; i++) {
  const a = Array.from({ length: 5 }, man), b = Array.from({ length: 5 }, man), pa = a.reduce((s, f) => s + P(f), 0), pb = b.reduce((s, f) => s + P(f), 0), w = fight({ seed: i, mine: a, foes: b, retreat: 0 }).win;
  if ((pa >= pb) === w) team++; if (Math.abs(Math.log(pa / pb)) / DEG < 0.05) { close++; if ((pa >= pb) === w) closeOk++; }
}
const ex = [[0, -1, 0, "Người thường"], [1, 2, 1, "Luyện Khí 1"], [1, 2, 10, "Luyện Khí 10"], [2, 2, 10, "Trúc Cơ 10"], [3, 2, 1, "Kim Đan 1"]] as const;
console.log(`== Cách ${MODE}${MODE === "A" ? ` k=${K}` : MODE === "D" ? ` công×${KA} thủ×${KD}` : ""} ==`); out.forEach((l) => console.log("  " + l));
console.log(`  Tổng: công cao thắng ${Math.round(tc * 100 / tn)}%, thủ cao thắng ${Math.round(dc * 100 / dn)}% khi cùng lực chiến`);
console.log(`  5 chọi 5: đội lực chiến cao hơn thắng ${Math.round(team / 20)}%; hai đội gần bằng: đoán đúng ${Math.round(closeOk * 100 / Math.max(1, close))}% (${close} trận)`);
console.log("  Ví dụ: " + ex.map(([r, p, l, n]) => `${n} ${Math.floor(P(makeFighter({ name: "x", attrs: Array(7).fill(50), path: p, realm: r, layer: l, roots: 0, arts: [], bone: true }))).toLocaleString("vi-VN")}`).join(", "));

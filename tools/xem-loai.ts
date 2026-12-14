/**
 * Xuất trang HTML xem trước các loài ngẫu nhiên (vẽ từ gene) để kiểm tra hình.
 * Chạy: pnpm xem [seed] → design/hinh-anh/xem-truoc.html
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  COLOR_PALETTE, LOOK_KEYS, Rng, composeVisual, effectiveGenes, gene, type VisualDef,
} from "../packages/shared/src/index.js";
import { config } from "../apps/server/src/config.js";
import { addSpecies, emptyTerritory, founder, randomSpeciesTemplate, type Individual } from "../apps/server/src/sim/index.js";
import { stickmanSvg } from "../apps/client/src/render/svg.js";
let idN = 0;
import visualsJson from "../config/visuals.json" with { type: "json" };

const root = join(import.meta.dirname, "..");
const seed = Number(process.argv[2] ?? 7);
const visuals = new Map((visualsJson as VisualDef[]).map((v) => [v.code, v]));
const rng = new Rng(seed);
const t = emptyTerritory(seed);

function draw(ind: Individual, label: string): string {
  const eff = effectiveGenes(config, ind.genes).map((g) => ({ code: g.code, rarity: gene(config, g.code).rarity }));
  const comp = composeVisual(eff, visuals, ind.look);
  const colorGene = eff.find((g) => COLOR_PALETTE[g.code]);
  return stickmanSvg(comp, { palette: { line: COLOR_PALETTE[colorGene?.code ?? "NH001"]! }, size: 200, label, style: "muc", ground: true, id: `c${idN++}` });
}
const plans = ["HT039", "HT038", "HT052", "HT051", "HT055", "CB014", "HT053", "HT054"];
const cards: string[] = [];
for (let s = 0; s < 10; s++) {
  const tpl = randomSpeciesTemplate(config, rng, { bodyPlan: plans[s % plans.length] });
  const sp = addSpecies(t, `Loài ${s + 1}`, tpl);
  const inds = [0, 1, 2].map(() => founder(config, t, sp, tpl, rng));
  const g0 = inds[0]!.genes;
  const plan = gene(config, g0.find((g) => plans.includes(g.code))!.code).name;
  const mau = gene(config, g0.find((g) => COLOR_PALETTE[g.code])!.code).name;
  const drawn = effectiveGenes(config, g0).filter((g) => visuals.has(g.code) && !plans.includes(g.code) && !COLOR_PALETTE[g.code]).map((g) => gene(config, g.code).name);
  cards.push(`<div class="card"><h3>${sp.name}</h3><div class="row">${inds.map((i) => draw(i, `cong lưng ${i.look[0]}°`)).join("")}</div>
<p>${plan} · ${mau}${drawn.length ? " · " + drawn.join(", ") : ""}<br><small>${g0.length} gene, ${g0.filter((g) => visuals.has(g.code)).length} gene đã có hình</small></p></div>`);
}
// hàng trình diễn: gắn thêm các gene mẫu đã có hình
const demo: [string, string, string[]][] = [
  ["Đứng thẳng + cánh màng + sừng", "HT039", ["CB004", "CB020", "NH004"]],
  ["Bò 4 chân + đuôi + sọc vằn", "HT038", ["CB016", "NH016", "NH007"]],
  ["Nhân mã + hào quang", "HT052", ["NH035", "NH012"]],
  ["Bò nhiều chân + sừng + đốm", "HT051", ["CB020", "NH017", "NH003"]],
  ["Không chân + vảy + cánh", "CB014", ["NH018", "CB004", "NH006"]],
  ["Thân cao + thân lửa sống", "HT039", ["HT005", "BD014", "NH001"]],
  ["Lưng gù nặng (cong 38°)", "HT039", ["NH011"]],
  ["Màu cầu vồng + 3 chân", "HT039", ["NH014", "CB011", "CB002"]],
];
const demoCards = demo.map(([name, plan, add], k) => {
  const tpl = randomSpeciesTemplate(config, rng, { bodyPlan: plan });
  const sp = addSpecies(t, name, tpl);
  const ind = founder(config, t, sp, tpl, rng);
  const mauSlot = config.sim.slots.find((s) => s.name === "Màu")!.codes;
  ind.genes = ind.genes.filter((g) => !mauSlot.includes(g.code) || !add.some((a) => mauSlot.includes(a)));
  for (const c of add) if (!ind.genes.some((g) => g.code === c)) ind.genes.push({ code: c, tier: 1, hidden: false });
  ind.look[LOOK_KEYS.indexOf("backCurve")] = k === 6 ? 38 : 4;
  return `<div class="card small">${draw(ind, name)}</div>`;
});

const html = `<!doctype html><meta charset="utf-8"><title>Xem trước loài</title>
<style>body{font-family:sans-serif;background:#f4f1ea;margin:16px}h2{margin:8px 0}.grid{display:flex;flex-wrap:wrap;gap:10px}
.card{background:#fff;border-radius:8px;padding:8px 10px;box-shadow:0 1px 3px #0002;width:600px}.card h3{margin:0 0 4px;font-size:15px}
.row{display:flex;background:#dcd6ca;border-radius:6px}.card p{margin:4px 0 0;font-size:12px;color:#333}.small{width:auto;padding:4px}.small svg{background:#dcd6ca;border-radius:6px}</style>
<h2>Loài ngẫu nhiên (seed ${seed}): mỗi loài 3 cá thể</h2><div class="grid">${cards.join("")}</div>
<h2>Trình diễn các gene đã có hình</h2><div class="grid">${demoCards.join("")}</div>`;
const out = join(root, "design/hinh-anh/xem-truoc.html");
writeFileSync(out, html);
console.log(`Đã ghi ${out}`);

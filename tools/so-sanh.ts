/** So sánh phong cách vẽ trên cùng một bộ cá thể. Chạy: tsx tools/so-sanh.ts → design/hinh-anh/so-sanh.html */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { COLOR_PALETTE, LOOK_KEYS, Rng, composeVisual, effectiveGenes, gene, type VisualDef } from "../packages/shared/src/index.js";
import { config } from "../apps/server/src/config.js";
import { addSpecies, emptyTerritory, founder, randomSpeciesTemplate, type Individual } from "../apps/server/src/sim/index.js";
import { stickmanSvg, type ArtStyle } from "../apps/client/src/render/svg.js";
import visualsJson from "../config/visuals.json" with { type: "json" };

const visuals = new Map((visualsJson as VisualDef[]).map((v) => [v.code, v]));
const rng = new Rng(11);
const t = emptyTerritory(11);
const mauSlot = config.sim.slots.find((s) => s.name === "Màu")!.codes;
const mk = (plan: string, add: string[], curve: number): Individual => {
  const tpl = randomSpeciesTemplate(config, rng, { bodyPlan: plan });
  const sp = addSpecies(t, "x", tpl);
  const ind = founder(config, t, sp, tpl, rng);
  // chỉ giữ gene nền + gene thêm, để so sánh cho rõ
  const slotCodes = new Set(config.sim.slots.flatMap((s) => s.codes));
  ind.genes = ind.genes.filter((g) => slotCodes.has(g.code) && !(mauSlot.includes(g.code) && add.some((a) => mauSlot.includes(a))));
  for (const c of add) ind.genes.push({ code: c, tier: 1, hidden: false });
  ind.look[LOOK_KEYS.indexOf("backCurve")] = curve;
  return ind;
};
const cast: [string, Individual][] = [
  ["Đứng thẳng, cánh màng, sừng, dũng cảm", mk("HT039", ["CB004", "CB020", "NH004", "TK006"], 4)],
  ["Bò 4 chân, đuôi, sọc vằn, hung bạo", mk("HT038", ["CB016", "NH016", "NH007", "TK003"], 6)],
  ["Nhân mã, hào quang, kiêu ngạo", mk("HT052", ["NH035", "NH012", "TK017"], 3)],
  ["Bò nhiều chân, đốm, mắt cú", mk("HT051", ["CB020", "NH017", "NH003", "GQ002"], 5)],
  ["Không chân, vảy, tinh nghịch", mk("CB014", ["NH018", "NH006", "TK019"], 5)],
  ["Thân lửa sống, khát máu", mk("HT039", ["HT005", "BD014", "NH001", "TK004"], 8)],
  ["Lưng gù 32°, bi quan, mắt ti hí", mk("HT039", ["NH011", "TK025", "GQ028"], 32)],
  ["Màu trắng, hiền lành, 3 chân", mk("HT039", ["NH008", "TK001", "CB011", "CB002"], 10)],
];
const comp = (ind: Individual) => {
  const eff = effectiveGenes(config, ind.genes).map((g) => ({ code: g.code, rarity: gene(config, g.code).rarity }));
  const c = composeVisual(eff, visuals, ind.look);
  const col = COLOR_PALETTE[eff.find((g) => COLOR_PALETTE[g.code])?.code ?? "NH001"]!;
  return { c, col };
};
const styles: [ArtStyle, string][] = [["muc", "A. Nét mực thuôn"], ["day", "B. Que đầy đặn"], ["neon", "C. Neon phát sáng"]];
let n = 0;
const rows = styles.map(([s, name]) => {
  const cells = cast.map(([label, ind]) => {
    const { c, col } = comp(ind);
    const svg = stickmanSvg(c, { palette: { line: col }, size: 230, style: s, ground: true, id: `i${n++}` });
    return `<div class="cell ${s}">${svg}<div class="lb">${label}</div></div>`;
  });
  return `<h2>${name}</h2><div class="row">${cells.join("")}</div>`;
});
const close = (["muc", "day", "neon"] as ArtStyle[]).map((s) => {
  const cells = [cast[0]!, cast[1]!, cast[5]!].map(([label, ind]) => {
    const { c, col } = comp(ind);
    return `<div class="cell ${s} big">${stickmanSvg(c, { palette: { line: col }, size: 380, style: s, ground: false, id: `z${n++}` })}<div class="lb">${label}</div></div>`;
  });
  return cells.join("");
});
const html2 = `<h2>Phóng to: A | B | C</h2><div class="row">${close[0]}</div><div class="row" style="margin-top:6px">${close[1]}</div><div class="row" style="margin-top:6px">${close[2]}</div>`;
const html = `<!doctype html><meta charset="utf-8"><style>body{font-family:sans-serif;background:#f4f1ea;margin:14px}h2{margin:10px 0 4px;font-size:18px}
.row{display:flex;gap:6px}.cell{background:#e3ddd0;border-radius:8px;padding:2px;width:198px;text-align:center}.cell.neon{background:#0a0d1a;color:#9ab}
.big{width:auto}.lb{font-size:11px;padding:0 4px 4px;line-height:1.2}</style>${rows.join("")}`;
writeFileSync(join(import.meta.dirname, "../design/hinh-anh/so-sanh-phong-to.html"), html.split("</style>")[0] + "</style>" + html2);
writeFileSync(join(import.meta.dirname, "../design/hinh-anh/so-sanh.html"), html);
console.log("ok");

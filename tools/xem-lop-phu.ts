/** Xem lớp phủ và dáng thân ở kiểu A (nét mực). Chạy: pnpm lop-phu → design/hinh-anh/xem-lop-phu.html */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { COLOR_PALETTE, LOOK_KEYS, Rng, composeVisual, effectiveGenes, gene, type VisualDef } from "../packages/shared/src/index.js";
import { config } from "../apps/server/src/config.js";
import { addSpecies, emptyTerritory, founder, randomSpeciesTemplate, type Individual } from "../apps/server/src/sim/index.js";
import { stickmanSvg } from "../apps/client/src/render/svg.js";
import visualsJson from "../config/visuals.json" with { type: "json" };

const visuals = new Map((visualsJson as VisualDef[]).map((v) => [v.code, v]));
const rng = new Rng(7);
const t = emptyTerritory(7);
const mauSlot = config.sim.slots.find((s) => s.name === "Màu")!.codes;
const slotCodes = new Set(config.sim.slots.flatMap((s) => s.codes));
const mk = (plan: string, add: string[], curve = 4): Individual => {
  const tpl = randomSpeciesTemplate(config, rng, { bodyPlan: plan });
  const sp = addSpecies(t, "x", tpl);
  const ind = founder(config, t, sp, tpl, rng);
  ind.genes = ind.genes.filter((g) => slotCodes.has(g.code) && !(mauSlot.includes(g.code) && add.some((a) => mauSlot.includes(a))));
  for (const c of add) if (!c.startsWith("TB") && c !== "DANH") ind.genes.push({ code: c, tier: 1, hidden: false });
  ind.look[LOOK_KEYS.indexOf("backCurve")] = curve;
  return ind;
};
const name = (c: string) => (c.startsWith("TB") ? config.equipment.get(c)!.name : gene(config, c).name);
const groups: [string, [string, string[]][]][] = [
  ["Trang bị cầm tay", [["HT039", ["NH010", "TB005", "TB023", "TB042"]], ["HT039", ["NH007", "TB004", "TB021", "TB040", "TB061"]], ["HT039", ["NH011", "TB007", "TB022", "TB041"]], ["HT039", ["NH006", "TB008", "TB063", "TB043"]], ["HT052", ["NH012", "TB003", "TB024", "TB044"]], ["HT039", ["NH002", "TB009", "TB025", "TB064"]]]],
  ["Kiếm, rìu, gậy: nhiều kiểu", [["HT039", ["NH010", "TB005"]], ["HT039", ["NH002", "TB100"]], ["HT039", ["NH011", "TB101", "TB022"]], ["HT039", ["NH006", "TB102"]], ["HT039", ["NH007", "TB103", "TB041"]], ["HT039", ["NH003", "TB111"]]]],
  ["Giáo: lúc nghỉ chống cán / cầm xuôi, lúc đánh hai tay cầm chéo", [["HT039", ["NH010", "TB003"]], ["HT039", ["NH010", "TB003", "DANH"]], ["HT039", ["NH002", "TB104", "TB042"]], ["HT039", ["NH002", "TB104", "TB042", "DANH"]], ["HT039", ["NH011", "TB105"]], ["HT039", ["NH006", "TB106", "TB023"]], ["HT052", ["NH012", "TB106"]], ["HT052", ["NH007", "TB104", "DANH"]]]],
  ["Cung, nỏ, búa, trượng: nhiều kiểu", [["HT039", ["NH010", "TB107"]], ["HT039", ["NH002", "TB108"]], ["HT039", ["NH011", "TB113"]], ["HT039", ["NH006", "TB109"]], ["HT039", ["NH007", "TB110", "TB025"]], ["HT039", ["NH003", "TB112"]]]],
  ["Móng gắn chân", [["HT038", ["NH010", "TB010"]], ["HT038", ["NH011", "TB014"]], ["HT038", ["NH015", "TB016"]], ["HT038", ["NH007", "TB114"]], ["HT039", ["NH002", "TB014"]], ["HT052", ["NH006", "TB010"]]]],
  ["Vũ khí gắn ngoài (con không có tay)", [["HT038", ["NH010", "TB010", "TB080"]], ["HT038", ["NH011", "CB020", "TB011", "TB081"]], ["HT038", ["NH007", "CB023", "TB012", "TK003"]], ["HT038", ["NH003", "CB016", "TB013"]], ["HT051", ["NH001", "TB014"]], ["HT038", ["NH015", "TB016", "TB024"]]]],
  ["Loài lai: thân trên người ghép lên thân dưới", [["HT055", ["NH006", "HT056"]], ["HT051", ["NH002", "HT056", "TB003"]], ["CB014", ["NH003", "HT056", "PT005", "TB005"]], ["HT054", ["NH007", "HT056"]], ["HT053", ["NH004", "HT056", "TB008"]], ["HT038", ["NH011", "HT056", "TB004"]]]],
  ["Kiểu đầu: người đầu thú, côn trùng, chim, bò sát", [["HT039", ["NH011", "HT057", "PT007", "TB002"]], ["HT039", ["NH001", "HT058"]], ["HT039", ["NH010", "HT059", "TB004"]], ["HT039", ["NH003", "HT060", "PT005"]], ["HT055", ["NH001", "HT056", "HT058", "TB106"]], ["HT038", ["NH008", "HT057"]]]],
  ["Dáng cơ thể: bò nhiều chân, nhện, không chân", [["HT051", ["NH001"]], ["HT051", ["NH002", "PT005"]], ["HT055", ["NH011"]], ["HT055", ["NH001", "NH037"]], ["CB014", ["NH003"]], ["CB014", ["NH006", "CB043"]]]],
  ["Dáng cơ thể: giọt nhớt, bạch tuộc", [["HT053", ["NH003"]], ["HT053", ["NH004", "PT007"]], ["HT053", ["NH014", "BD015"]], ["HT054", ["NH002"]], ["HT054", ["NH006", "PT005"]], ["HT054", ["NH007", "TK003"]]]],
  ["Lông", [["HT039", ["NH011", "PT007"]], ["HT039", ["NH008", "NH037"]], ["HT038", ["NH007", "PT008", "TK003"]], ["HT038", ["NH010", "TN041"]], ["HT039", ["NH003", "VK035", "HT011"]], ["HT051", ["NH001", "CB043", "PT029"]]]],
  ["Vảy, gai, giáp", [["CB014", ["NH003", "PT005"]], ["HT038", ["NH002", "PT006", "CB043"]], ["HT039", ["NH010", "TA002", "PT011", "HT011"]], ["HT038", ["NH005", "HT032"]], ["HT038", ["NH011", "TA002", "PT010"]], ["HT052", ["NH006", "CB044"]]]],
  ["Thân đặc biệt", [["HT039", ["BD015"]], ["HT039", ["BD012", "NH004"]], ["HT039", ["BD013", "NH008"]], ["HT039", ["BD017"]], ["HT039", ["BD036"]], ["HT039", ["BD016", "HT011"]]]],
  ["Dáng thân (không chỉ là que)", [["HT039", ["HT009", "NH004"]], ["HT039", ["HT011", "NH002"]], ["HT039", ["HT030", "NH009"]], ["HT039", ["HT014", "HT002", "NH011"]], ["HT039", ["HT013", "HT017", "NH010"]], ["HT038", ["HT015", "HT009", "NH005"]]]],
];
let n = 0;
const html = groups.map(([g, cast]) => `<h2>${g}</h2><div class="row">${cast.map(([plan, add]) => {
  const ind = mk(plan, add);
  const eff = effectiveGenes(config, ind.genes).map((x) => ({ code: x.code, rarity: gene(config, x.code).rarity }));
  const c = composeVisual(eff, visuals, ind.look, add.filter((a) => a.startsWith("TB")));
  const col = COLOR_PALETTE[eff.find((x) => COLOR_PALETTE[x.code])?.code ?? "NH001"]!;
  const label = [plan, ...add.filter((a) => !mauSlot.includes(a) && a !== "DANH")].map(name).join(", ") + (add.includes("DANH") ? " (đánh)" : "");
  return `<div class="cell">${stickmanSvg(c, { palette: { line: col }, size: 300, style: "muc", ground: true, action: add.includes("DANH") ? "fight" : "rest", id: `p${n++}` })}<div class="lb">${label}</div></div>`;
}).join("")}</div>`).join("");
writeFileSync(join(import.meta.dirname, "../design/hinh-anh/xem-lop-phu.html"),
  `<!doctype html><meta charset="utf-8"><style>body{font-family:sans-serif;background:#f4f1ea;margin:14px}h2{margin:10px 0 4px;font-size:18px}
.row{display:flex;flex-wrap:wrap;gap:6px}.cell{background:#e3ddd0;border-radius:8px;padding:2px;width:258px;text-align:center}.lb{font-size:12px;padding:0 4px 4px}</style>${html}`);
console.log("ok");

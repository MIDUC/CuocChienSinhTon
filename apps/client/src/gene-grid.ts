import { COLOR_PALETTE, type VisualDef } from "@gameque/shared";
import genes from "../../../config/genes.json";
import visuals from "../../../config/visuals.json";
import { itemArt } from "./item-art.js";

const defs = new Map(genes.map(g => [g.code, g]));
const parts = new Map((visuals as VisualDef[]).map(v => [v.code, v.parts?.[0]]));
const esc = (s: string) => s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export interface UnitGene {
  code: string;
  active: boolean;
  hidden: boolean;
  tier: number;
  name: string;
  rarity: string;
  description: string;
}

// Tách hình cánh từ khớp lưng và căn giữa trong khung biểu tượng.
function wing(code: string) {
  const part = parts.get(code);
  if (part?.anchor !== "wingBase") return;
  const shapes = part.shapes.flatMap(s => {
    if (s.t === "poly" || s.t === "line") return [{p:s.p, path:`M${s.p.join(" ")}${s.t === "poly" && s.closed ? "Z" : ""}`}];
    if (s.t === "curve") return [{p:s.p, path:`M${s.p[0]} ${s.p[1]}Q${s.p.slice(2).join(" ")}`}];
    return [];
  });
  if (!shapes.some(s => s.path.endsWith("Z"))) return;
  const points = shapes.flatMap(s => s.p);
  const xs = points.filter((_,i) => !(i%2)), ys = points.filter((_,i) => i%2);
  const x = Math.min(...xs), y = Math.min(...ys);
  const color = code === "CB006" ? "#59ba88" : code === "CB005" ? "#ffe1a0" : "#b699ee";
  return `<svg aria-hidden="true" width="64" height="64" viewBox="${x-5} ${y-5} ${Math.max(...xs)-x+10} ${Math.max(...ys)-y+10}" stroke="#372949" stroke-linejoin="round" stroke-width="1.6">${shapes.map(s => `<path fill="${s.path.endsWith("Z") ? color : "none"}" d="${s.path}"/>`).join("")}</svg>`;
}

// Gene không tạo bộ phận dùng hình gợi chức năng sinh học.
const groups = new Map(Object.entries({
  HT:"body", CB:"arm", DC:"foot", GQ:"eye", TC:"kiem", PT:"giap", VK:"VL007", TA:"FOOD",
  SS:"egg", MD:"health", TN:"REVIVE", TT:"brain", XH:"herd", TK:"heart", PP:"truong",
  NH:"VL002", LD:"riu", BD:"DNA", GL:"VL008", HY:"VL021",
}));
const special = new Map(Object.entries({
  XH001:"solo", HT039:"solo", TC001:"arm", HT053:"VL019", HT054:"tentacle", HT055:"spider", CB001:"arm", CB002:"foot", CB003:"eye",
  SS001:"male", SS002:"female", SS003:"DNA", SS004:"egg", TA001:"REVIVE", TA002:"STONE", TA003:"VL012",
}));
const traits: [RegExp,string][] = [
  [/mắt|nhìn|thị giác/i,"eye"], [/chân|chạy|nhảy/i,"foot"], [/tay/i,"arm"], [/sừng/i,"VL006"],
  [/nanh|vuốt|răng/i,"VL007"], [/nọc độc|độc tố|tuyến độc|nhiễm độc|phun độc/i,"VL008"], [/vảy/i,"VL004"], [/mai|giáp/i,"VL011"],
  [/lông vũ|cánh lông/i,"VL002"], [/lông/i,"VL001"], [/lửa|nhiệt/i,"VL015"], [/băng|lạnh/i,"VL016"],
  [/tơ nhện/i,"VL009"], [/gai/i,"VL017"], [/xương/i,"VL005"], [/điện/i,"SPEED2"], [/xúc tu|đuôi/i,"tentacle"],
  [/nước|nhớt/i,"VL019"], [/nấm/i,"VL018"], [/cánh|bay/i,"VL020"], [/tinh thể/i,"VL013"],
];
export function geneArt(code: string) {
  const tint = COLOR_PALETTE[code];
  if (Object.hasOwn(COLOR_PALETTE, code)) {
    return `<svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64">
      <path fill="${tint}" stroke="#372949" stroke-width="2.7" d="M32 5Q52 29 52 38A20 20 0 0 1 12 38Q12 29 32 5Z"/>
      <path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" d="M21 39Q21 34 26 28"/>
    </svg>`;
  }
  const name = defs.get(code)?.name ?? "";
  return wing(code) ?? itemArt(special.get(code) ?? traits.find(([test]) => test.test(name))?.[1] ?? groups.get(code.slice(0,2)) ?? "DNA");
}

export function geneInfo(code: string, gene?: UnitGene) {
  const def = defs.get(code);
  if (!def) return "";
  return `<div class="bag-detail">${geneArt(code)}<b>${esc(code)} · ${esc(def.group)}</b>
    <strong>${esc(def.rarity)} · Bậc ${gene?.tier ?? def.tier}</strong>
    ${gene ? `<span>${statusOf(gene)}</span>` : ""}
    <p>${esc(gene?.description ?? def.desc)}</p></div>`;
}

function statusOf(g: UnitGene) {
  return g.hidden ? "Ẩn" : g.active ? "Biểu hiện" : "Chưa hiệu lực";
}

function face(code: string, label: string) {
  return `<span class="gene-art">${geneArt(code)}</span><b>${esc(defs.get(code)?.name ?? code)}</b><small>${esc(label)}</small>`;
}

export function geneList(genes: UnitGene[], locked?: string) {
  return `<div class="gene-grid">${genes.map((g,i) =>
    `<button type="button" class="gene-cell" data-gene="${i}" aria-haspopup="dialog" data-state="${g.hidden ? "hidden" : g.active ? "active" : "off"}">
      ${face(g.code, g.code === locked ? "Đã khóa · " + statusOf(g) : statusOf(g))}</button>`).join("")}</div>`;
}

export function genePicker(name: "code" | "gene", choices: {code:string; qty?:number}[]) {
  if (!choices.length) return "<p>Không có gene phù hợp.</p>";
  return `<div class="gene-grid">${choices.map(({code,qty}) => {
    const id = code.replace(/^GENE:/,"");
    return `<label class="gene-cell"><input type="radio" required name="${name}" value="${esc(code)}">${face(id,qty ? "×"+qty.toLocaleString("vi-VN") : id)}</label>`;
  }).join("")}</div><div class="gene-hint" aria-live="polite"></div>`;
}

export function explainChoice(host: HTMLElement) {
  host.addEventListener("change", e => {
    if (!(e.target instanceof HTMLInputElement) || e.target.type !== "radio") return;
    const code = e.target.value.replace(/^GENE:/,"");
    const def = defs.get(code);
    const hint = host.querySelector(".gene-hint");
    if (hint && def) hint.textContent = `${def.name} · ${code} · ${def.rarity} — ${def.desc}`;
  });
}

/**
 * `pnpm parts` — kiểm tra danh mục mảnh ghép (T34) và xuất config/parts.json.
 *
 * Nguồn: design/hinh-anh/manh-ghep-danh-sach.csv (một dòng một mảnh). Cột "Gene kích hoạt": các cách cách nhau bằng " | ",
 * mỗi cách là "MÃ Tên" nối bằng " + " khi cần đủ nhiều gene; "@tudia" = chỉ Thú Tử Địa.
 * Ảnh (khi đã vẽ): design/hinh-anh/manh/<slot>/<mã mảnh>/{line,tint,fixed}.png + part.json (mục 5 của T34).
 * Báo lỗi (thoát mã 1) nếu: mã gene sai hoặc tên không khớp mã, họ khung/khung sai, thiếu mảnh mặc định cho khung,
 * part.json có pivot nằm ngoài ảnh hoặc thiếu bản theo họ khung mà CSV ghi là có.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import genesJson from "../config/genes.json" with { type: "json" };
import chassisJson from "../config/chassis.json" with { type: "json" };
import {
  CHASSIS_IDS, PART_FAMILIES, PART_SLOTS, type ChassisId, type PartDef, type PartFamily, type PartLayer, type PartSlot,
} from "../packages/shared/src/parts.js";

const root = join(import.meta.dirname, "..");
const SRC = join(root, "design/hinh-anh/manh-ghep-danh-sach.csv");
const ART = join(root, "design/hinh-anh/manh");
const SLOT: Record<string, PartSlot> = {
  "Thân": "torso", "Đầu": "head", "Phụ kiện đầu": "headExtra", "Cổ": "neck", "Chi trước": "fore", "Chi sau": "hind", "Lưng": "back", "Đuôi": "tail",
};
const LAYER: Record<string, PartLayer> = {
  "Vỏ": "shell", "Cánh": "wing", "Đỉnh đầu": "top", "Tai": "ear", "Miệng": "mouth", "Trán": "brow", "Bờm": "mane", "Đốt": "segment",
};
const NEED_LAYER: Partial<Record<PartSlot, PartLayer[]>> = { back: ["shell", "wing"], headExtra: ["top", "ear", "mouth", "brow"], neck: ["mane", "segment"] };

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

const errors: string[] = [];
const warn: string[] = [];
const genes = new Map((genesJson as { code: string; name: string }[]).map((g) => [g.code, g.name]));
const [head, ...body] = parseCsv(readFileSync(SRC, "utf8"));
const col = (name: string) => {
  const i = head!.indexOf(name);
  if (i < 0) throw new Error(`CSV thiếu cột "${name}"`);
  return i;
};
const C = {
  id: col("Mã mảnh"), slot: col("Slot"), layer: col("Lớp"), name: col("Tên"), genes: col("Gene kích hoạt"),
  def: col("Mặc định khung"), only: col("Chỉ khung"), excl: col("Không đi với"), fam: col("Họ khung"),
  seg: col("Số đoạn"), far: col("Hiện trên bản đồ (far)"), stage: col("Giai đoạn"), note: col("Ghi chú"),
};
const chassisList = (s: string, where: string): ChassisId[] => s.split(/[\s,]+/).filter(Boolean).map((k) => {
  if (!(CHASSIS_IDS as readonly string[]).includes(k)) errors.push(`${where}: khung không có "${k}"`);
  return k as ChassisId;
});

const parts: PartDef[] = [];
for (const r of body) {
  const id = r[C.id]!.trim();
  const where = id || "(dòng trống mã)";
  if (!/^[a-z][a-z0-9_]*$/.test(id)) errors.push(`${where}: mã mảnh chỉ gồm chữ thường, số, _`);
  if (parts.some((p) => p.id === id)) errors.push(`${where}: trùng mã mảnh`);
  const slot = SLOT[r[C.slot]!.trim()];
  if (!slot) { errors.push(`${where}: slot "${r[C.slot]}" không hợp lệ`); continue; }
  const layerText = r[C.layer]!.trim();
  const layer = layerText ? LAYER[layerText] ?? null : null;
  if (layerText && !layer) errors.push(`${where}: lớp "${layerText}" không hợp lệ`);
  if (NEED_LAYER[slot] && (!layer || !NEED_LAYER[slot]!.includes(layer))) errors.push(`${where}: slot ${r[C.slot]} cần cột Lớp (${NEED_LAYER[slot]!.join(", ")})`);
  const triggers: string[][] = [];
  const gText = r[C.genes]!.trim();
  if (gText) for (const alt of gText.split("|")) {
    const codes: string[] = [];
    for (const tok of alt.split("+").map((x) => x.trim()).filter(Boolean)) {
      if (tok === "@tudia") { codes.push(tok); continue; }
      const m = /^([A-Z]{2}\d{3})(?:\s+(.+))?$/.exec(tok);
      if (!m) { errors.push(`${where}: không đọc được gene "${tok}" (cần "MÃ Tên")`); continue; }
      const name = genes.get(m[1]!);
      if (!name) errors.push(`${where}: không có gene ${m[1]}`);
      else if (m[2] && m[2] !== name) errors.push(`${where}: ${m[1]} là "${name}", CSV ghi "${m[2]}"`);
      codes.push(m[1]!);
    }
    if (codes.length) triggers.push(codes);
  }
  const famText = r[C.fam]!.trim();
  const families = famText === "all" ? "all" as const : famText.split(",").map((f) => f.trim() as PartFamily);
  if (families !== "all") for (const f of families) if (!(PART_FAMILIES as readonly string[]).includes(f)) errors.push(`${where}: họ khung "${f}" không có`);
  const p: PartDef = {
    id, slot, layer, name: r[C.name]!.trim(), triggers,
    defaultFor: chassisList(r[C.def]!, where), only: chassisList(r[C.only]!, where),
    excludes: r[C.excl]!.split(/[\s,]+/).filter(Boolean),
    families, segments: Number(r[C.seg]), far: r[C.far]!.trim() === "1", stage: Number(r[C.stage]), note: r[C.note]!.trim(),
  };
  if (!triggers.length && !p.defaultFor.length && slot !== "neck") errors.push(`${where}: không có gene kích hoạt cũng không là mặc định khung`);
  if (!(p.segments >= 1 && p.segments <= 6)) errors.push(`${where}: số đoạn phải 1–6`);
  if (![1, 2, 3].includes(p.stage)) errors.push(`${where}: giai đoạn phải 1, 2 hoặc 3`);
  parts.push(p);
}
const ids = new Set(parts.map((p) => p.id));
for (const p of parts) for (const x of p.excludes) if (!ids.has(x)) errors.push(`${p.id}: "Không đi với" trỏ tới mảnh không có: ${x}`);

// mỗi khung phải có mảnh mặc định cho Thân, Đầu (và chi khi khung có chi; K4 trườn chỉ có chi trước khi có gene: xúc tu ở cổ)
for (const plan of chassisJson.plans) {
  const k = plan.chassis as ChassisId;
  const need: PartSlot[] = ["torso", "head", ...(plan.fore && plan.fore !== "serp" ? ["fore" as const] : []), ...(plan.hind ? ["hind" as const] : [])];
  for (const s of need) if (!parts.some((p) => p.slot === s && p.defaultFor.includes(k))) errors.push(`Khung ${k}: thiếu mảnh mặc định cho ${s}`);
}
for (const s of PART_SLOTS) if (!parts.some((p) => p.slot === s)) errors.push(`Slot ${s} không có mảnh nào`);

// ảnh đã vẽ (nếu có): kiểm tra part.json
function pngSize(file: string): [number, number] | null {
  const b = readFileSync(file);
  if (b.length < 24 || b.toString("ascii", 1, 4) !== "PNG") return null;
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
let drawn = 0;
if (existsSync(ART)) {
  for (const slotDir of readdirSync(ART)) {
    const dir = join(ART, slotDir);
    for (const id of readdirSync(dir)) {
      const p = parts.find((x) => x.id === id);
      if (!p) { errors.push(`manh/${slotDir}/${id}: không có trong CSV`); continue; }
      const pj = join(dir, id, "part.json");
      if (!existsSync(pj)) { errors.push(`manh/${slotDir}/${id}: thiếu part.json`); continue; }
      drawn++;
      const meta = JSON.parse(readFileSync(pj, "utf8")) as { family?: string; segments?: { name: string; file: string; pivot: [number, number] }[] }[] | { family?: string; segments?: { name: string; file: string; pivot: [number, number] }[] };
      const variants = Array.isArray(meta) ? meta : [meta];
      const fams = p.families === "all" ? [undefined] : p.families;
      for (const f of fams) if (!variants.some((v) => v.family === f || (f === undefined && !v.family))) errors.push(`${id}: thiếu bản cho họ ${f}`);
      for (const v of variants) for (const sg of v.segments ?? []) {
        for (const layer of ["line", "tint"]) {
          const file = join(dir, id, `${sg.file}-${layer}.png`);
          if (!existsSync(file)) { errors.push(`${id}/${sg.file}: thiếu ${sg.file}-${layer}.png`); continue; }
          const size = pngSize(file);
          if (!size) errors.push(`${id}/${sg.file}-${layer}.png: không phải PNG`);
          else if (sg.pivot[0] < 0 || sg.pivot[1] < 0 || sg.pivot[0] > size[0] || sg.pivot[1] > size[1]) errors.push(`${id}/${sg.name}: pivot nằm ngoài ảnh ${size.join("×")}`);
        }
      }
    }
  }
}

const byStage = [1, 2, 3].map((s) => parts.filter((p) => p.stage === s).length);
console.log(`Mảnh: ${parts.length} (GĐ1 ${byStage[0]}, GĐ2 ${byStage[1]}, GĐ3 ${byStage[2]}); đã vẽ: ${drawn}.`);
for (const w of warn) console.log("  ! " + w);
if (errors.length) {
  for (const e of errors) console.error("  ✗ " + e);
  console.error(`${errors.length} lỗi.`);
  process.exit(1);
}
writeFileSync(join(root, "config/parts.json"), JSON.stringify(parts, null, 1) + "\n");
console.log("Đã xuất config/parts.json.");

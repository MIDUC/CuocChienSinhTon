/**
 * Kiểm tra hình gene do ChatGPT (hoặc người) viết ở design/hinh-anh/gene/*.json,
 * báo lỗi + gene còn thiếu, rồi xuất config/visuals.json.
 * Chạy: pnpm hinh
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateVisual, type GeneDef, type VisualDef } from "../packages/shared/src/index.js";

const root = join(import.meta.dirname, "..");
const genes: GeneDef[] = JSON.parse(readFileSync(join(root, "config/genes.json"), "utf8"));
// Tay que, Chân que, Mắt que đã có sẵn trong bộ xương chuẩn
const BUILT_IN = new Set(["CB001", "CB002", "CB003"]);
const need = genes.filter((g) => g.kind !== "Vô hình" && !BUILT_IN.has(g.code));
const codes = new Set(genes.map((g) => g.code));
const dir = join(root, "design/hinh-anh/gene");

const all = new Map<string, VisualDef>();
let errors = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  let arr: VisualDef[];
  try {
    arr = JSON.parse(readFileSync(join(dir, f), "utf8"));
  } catch (e) {
    console.log(`✗ ${f}: JSON hỏng: ${(e as Error).message}`);
    errors++;
    continue;
  }
  if (!Array.isArray(arr)) {
    console.log(`✗ ${f}: phải là một mảng`);
    errors++;
    continue;
  }
  for (const v of arr) {
    const errs = validateVisual(v, codes);
    const g = genes.find((x) => x.code === v.code);
    if (g && g.kind === "Vô hình") errs.push(`${v.code}: gene Vô hình, không cần hình`);
    if (all.has(v.code)) errs.push(`${v.code}: trùng (đã có ở file khác), lấy bản sau`);
    for (const e of errs) console.log(`✗ ${f}: ${e}`);
    errors += errs.length;
    if (errs.length === 0 || all.has(v.code)) all.set(v.code, v);
  }
}

// hình trang bị (mã TB…): cùng định dạng, vẽ đè lên sau mọi gene
const equipItems: { code: string }[] = JSON.parse(readFileSync(join(root, "config/equipment.json"), "utf8")).items;
const equipCodes = new Set(equipItems.map((e) => e.code));
const eqFile = join(root, "design/hinh-anh/trang-bi.json");
for (const v of JSON.parse(readFileSync(eqFile, "utf8")) as VisualDef[]) {
  const errs = validateVisual(v, equipCodes);
  for (const e of errs) console.log(`✗ trang-bi.json: ${e}`);
  errors += errs.length;
  if (errs.length === 0) all.set(v.code, v);
}
const eqMissing = equipItems.filter((e) => !all.has(e.code)).map((e) => e.code);
console.log(`Trang bị có hình: ${equipItems.length - eqMissing.length}/${equipItems.length}${eqMissing.length ? ` (thiếu ${eqMissing.join(", ")})` : ""}.`);

const missing = need.filter((g) => !all.has(g.code));
const byGroup = new Map<string, string[]>();
for (const g of missing) byGroup.set(g.code.slice(0, 2), [...(byGroup.get(g.code.slice(0, 2)) ?? []), g.code]);
console.log(`\nĐã có ${need.length - missing.length}/${need.length} gene có hình. Lỗi: ${errors}.`);
for (const [grp, list] of byGroup) console.log(`  còn thiếu ${grp}: ${list.length} (${list.slice(0, 8).join(", ")}${list.length > 8 ? ", …" : ""})`);

// danh sách gene còn thiếu hình, để dán cho ChatGPT
const byCode = new Map(genes.map((g) => [g.code, g]));
const lines = new Map<string, GeneDef[]>();
for (const g of genes) lines.set(g.line, [...(lines.get(g.line) ?? []), g]);
const q = (v: string) => `"${v.replaceAll('"', '""')}"`;
const csv = [["Mã", "Tên", "Loại", "Nhóm", "Độ hiếm", "Dòng (bậc 1)", "Bậc", "Các bậc trong dòng", "Cần gene", "Xung đột", "Mô tả"].join(",")];
for (const g of missing) {
  const ln = (lines.get(g.line) ?? []).sort((a, b) => a.tier - b.tier);
  csv.push([
    g.code, g.name, g.kind, g.group, g.rarity, byCode.get(g.line)!.name, String(g.tier),
    ln.length > 1 ? ln.map((x) => `${x.code} ${x.name}`).join(" → ") : "",
    g.requires.map((grp) => grp.map((c) => byCode.get(c)!.name).join(" hoặc ")).join("; "),
    g.conflicts.map((c) => byCode.get(c)!.name).join(", "),
    g.desc,
  ].map(q).join(","));
}
writeFileSync(join(root, "design/hinh-anh/danh-sach-gene-hinh.csv"), "\uFEFF" + csv.join("\n") + "\n");
console.log(`Đã ghi design/hinh-anh/danh-sach-gene-hinh.csv (${missing.length} gene còn thiếu hình).`);

const out = [...all.values()].sort((a, b) => a.code.localeCompare(b.code));
writeFileSync(join(root, "config/visuals.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`\nĐã xuất config/visuals.json (${out.length} gene).`);
process.exitCode = errors > 0 ? 1 : 0;

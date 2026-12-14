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
const need = genes.filter((g) => g.kind !== "Vô hình" && g.role !== "Nền"); // gene nền đã có sẵn trong bộ xương chuẩn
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

const missing = need.filter((g) => !all.has(g.code));
const byGroup = new Map<string, string[]>();
for (const g of missing) byGroup.set(g.code.slice(0, 2), [...(byGroup.get(g.code.slice(0, 2)) ?? []), g.code]);
console.log(`\nĐã có ${all.size}/${need.length} gene có hình. Lỗi: ${errors}.`);
for (const [grp, list] of byGroup) console.log(`  còn thiếu ${grp}: ${list.length} (${list.slice(0, 8).join(", ")}${list.length > 8 ? ", …" : ""})`);

const out = [...all.values()].sort((a, b) => a.code.localeCompare(b.code));
writeFileSync(join(root, "config/visuals.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`\nĐã xuất config/visuals.json (${out.length} gene).`);
process.exitCode = errors > 0 ? 1 : 0;

/**
 * Kiểm tra danh sách công trình bộ lạc rồi xuất `config/tribe-buildings.json`.
 *   pnpm cong-trinh            đọc design/bo-lac/cong-trinh.csv
 * Thêm công trình mới chỉ cần thêm một dòng CSV rồi chạy lại lệnh này.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EFFECTS, PATHS, RESOURCES, type BuildingRow } from "../apps/server/src/tribe/catalog.js";

const at = (p: string) => fileURLToPath(new URL("../" + p, import.meta.url));
const source = process.argv[2] ?? at("design/bo-lac/cong-trinh.csv"), target = at("config/tribe-buildings.json");

/** CSV chuẩn: ô trong ngoặc kép được chứa dấu phẩy, xuống dòng và "" . */
function parse(text: string): string[][] {
  const rows: string[][] = [[]]; let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") { rows.at(-1)!.push(cell.trim()); cell = ""; if (c === "\n") rows.push([]); }
    else if (c !== "\r") cell += c;
  }
  rows.at(-1)!.push(cell.trim());
  return rows.filter((r) => r.some(Boolean));
}

const [head, ...lines] = parse(readFileSync(source, "utf8").replace(/^\uFEFF/, ""));
const errors: string[] = [], ids = new Map<number, string>(), names = new Map<string, string>();
const col = (name: string) => { const i = head!.indexOf(name); if (i < 0) throw new Error(`Thiếu cột ${name}`); return i; };
const [ma, ten, nganh, heTu, capMo, tacDung, taiNguyen, congDung] = ["ma", "ten", "nganh", "he_tu", "cap_mo", "tac_dung", "tai_nguyen", "cong_dung"].map(col) as [number, number, number, number, number, number, number, number];
const rows = lines.map((r, n): BuildingRow => {
  const code = r[ma] ?? "", id = Number(/^BL(\d{4})$/.exec(code)?.[1] ?? 0), effect = r[tacDung] ?? "", res = r[taiNguyen] ?? "", path = r[heTu] ?? "", tier = Number(r[capMo]);
  const bad = (why: string) => errors.push(`Dòng ${n + 2} (${code || "?"}): ${why}`);
  if (!id) bad("mã phải có dạng BL0001");
  if (ids.has(id)) bad("trùng mã"); ids.set(id, code);
  const key = (r[ten] ?? "").toLowerCase(); if (!key) bad("thiếu tên"); if (names.has(key)) bad(`trùng tên với ${names.get(key)}`); names.set(key, code);
  if (!r[nganh]) bad("thiếu ngành");
  if (!r[capMo] || !Number.isInteger(tier) || tier < 0 || tier > 4) bad("cap_mo phải từ 0 đến 4");
  if (path && !(path in PATHS)) bad(`hệ tu lạ: ${path}`);
  const def = EFFECTS[effect as keyof typeof EFFECTS];
  if (!def) bad(`tác dụng lạ: ${effect}`);
  else if (res && !("res" in def && res in RESOURCES)) bad("res" in def ? `tài nguyên lạ: ${res}` : "tác dụng này không có tài nguyên");
  return { id, name: r[ten]!, group: r[nganh]!, ...(path && { path }), tier, effect, ...(res && { res }), note: r[congDung] ?? "" } as BuildingRow;
});
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
rows.sort((a, b) => a.id - b.id);
writeFileSync(target, "[\n" + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n");
console.log(`${rows.length} công trình, mở ngay ở Thôn trại: ${rows.filter((r) => r.tier === 0).length}. Đã ghi config/tribe-buildings.json`);

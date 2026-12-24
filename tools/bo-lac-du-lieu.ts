/**
 * Đọc danh sách công trình đã lọc và thể chất (chép từ Sheet của Duc), kiểm tra rồi xuất dữ liệu cho game.
 *   pnpm bo-lac
 * Vào: design/bo-lac/cong-trinh-chon.csv, design/bo-lac/the-chat.csv
 * Ra:  config/clan-buildings.json, config/clan-traits.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EFFECTS, GOODS, PATHS, TIER_NAMES, type BuildingRow, type EffectKey, type TraitFx, type TraitRow } from "../apps/server/src/clan/catalog.js";

const at = (p: string) => fileURLToPath(new URL("../" + p, import.meta.url));
const errors: string[] = [];

/** CSV chuẩn: ô trong ngoặc kép được chứa dấu phẩy, xuống dòng và "" . */
function table(path: string): Record<string, string>[] {
  const text = readFileSync(at(path), "utf8"), rows: string[][] = [[]]; let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += c; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") { rows.at(-1)!.push(cell.trim()); cell = ""; if (c === "\n") rows.push([]); }
    else if (c !== "\r") cell += c;
  }
  const [head, ...lines] = rows.filter((r) => r.some(Boolean));
  return lines.map((r) => Object.fromEntries(head!.map((h, i) => [h, r[i] ?? ""])));
}
const save = (path: string, rows: object[]) => writeFileSync(at(path), "[\n" + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n]\n");

// ── Công trình ──
const effectOf = new Map(Object.entries(EFFECTS).map(([key, label]) => [label, key as EffectKey]));
const SITES = { "Mọi nơi": 0, "Đồng bằng": 1, "Trên nước": 2, "Núi": 3 } as Record<string, 0 | 1 | 2 | 3>;
/** Kế hoạch cho chung cư mở từ Đại bộ lạc, Sheet ghi Tông tộc. Theo kế hoạch, vì phép tính đủ nhà cho 5.000 dân dựa vào đó. */
const TIER_FIX: Record<number, number> = { 29: 2 };
const seen = new Set<number>(), first = new Set<string>();
const buildings = table("design/bo-lac/cong-trinh-chon.csv").map((r): BuildingRow => {
  const code = r["Mã"]!, id = Number(/^BL(\d{4})$/.exec(code)?.[1] ?? 0), bad = (why: string) => errors.push(`${code || r["Tên"]}: ${why}`);
  if (!id || seen.has(id)) bad("mã sai hoặc trùng"); seen.add(id);
  const effect = effectOf.get(r["Tác dụng chính"]!), site = SITES[r["Xây ở"]!]; let tier = TIER_FIX[id] ?? TIER_NAMES.indexOf(r["Cấp mở"] as never);
  if (!effect) bad(`tác dụng lạ: ${r["Tác dụng chính"]}`);
  if (site === undefined) bad(`địa hình lạ: ${r["Xây ở"]}`);
  if (tier < 0) bad(`cấp lạ: ${r["Cấp mở"]}`);
  const path = r["Hệ tu"] === "Mọi hệ" ? "all" : r["Hệ tu"]!.split(", ").filter(Boolean).map((x) => { const i = PATHS.indexOf(x as never); if (i < 0) bad(`hệ tu lạ: ${x}`); return i; });
  const good = (name: string) => { const i = GOODS.findIndex((g) => g.name === name); if (i < 0) bad(`hàng lạ: ${name}`); return i; };
  const needs = [r["Nguyên liệu 1"]!, r["Nguyên liệu 2"]!].filter(Boolean).map(good), out = r["Làm ra"]!;
  // Chỗ tu đầu tiên của mỗi hệ mở ngay từ Thôn trại, để hệ nào cũng chọn được từ đầu.
  if (effect === "cho_tu" && path !== "all" && path.length === 1 && !first.has(r["Hệ tu"]!)) { first.add(r["Hệ tu"]!); tier = 0; }
  return { id, name: r["Tên"]!, group: r["Nhóm ngành"]!, tier, effect: effect!, ...(path.length && { path }), ...(needs.length && { needs }),
    ...(out && out !== "Bạc" && { makes: good(out) }), ...(r["Ra bạc và ít vàng"] === "Có" && { silver: true }), ...(site && { site }), note: r["Chức năng"]! };
});
if (first.size !== PATHS.length) errors.push(`Chỉ có ${first.size}/${PATHS.length} hệ có chỗ tu`);

// ── Thể chất ──
/** Tác dụng không đọc được bằng mẫu câu chung. Phần chỉ có nghĩa trong trận đánh thì chưa ghi. */
const SPECIAL: Record<string, TraitFx> = {
  TC44: { life: 100 }, TC45: { stone: -50 }, TC47: { late: true }, TC50: { apt: 10, anyPath: true }, TC92: { exp: 15 }, TC94: { exp: 10 }, TC95: { noRest: true }, TC97: { noBurn: true }, TC61: { noMarry: true }, TC49: { noMarry: true },
  TC111: { maxKids: 5 }, TC112: { spouseExp: 10 }, TC113: { inherit: 100 }, TC115: { rebirth: true }, TC117: { exp: 25, stone: 100 }, TC119: { expLow: -20, expHigh: 30 }, TC120: { expLow: 50, expHigh: -15 },
  TC127: { exp: 10 }, TC130: { wrongOk: true, exp: -10 }, TC132: { leak: 5 }, TC134: { expHigh: -25 }, TC138: { breakHigh: -15 }, TC148: { stone: 50 }, TC149: { maxKids: 1 }, TC150: { spouseExp: -5 }, TC126: { inherit: 10 },
};
const num = (text: string, re: RegExp) => { const m = re.exec(text); return m ? Number(m[1]) : undefined; };
const traits = table("design/bo-lac/the-chat.csv").map((r): TraitRow => {
  const code = r["Mã"]!, id = Number(code.slice(2)), path = PATHS.indexOf(r["Thuộc hệ"] as never), text = r["Tác dụng"]!, bad = (why: string) => errors.push(`${code}: ${why}`);
  if (path < 0 && r["Thuộc hệ"] !== "Chung") bad(`hệ lạ ${r["Thuộc hệ"]}`);
  const kind = ["Tốt", "Được và mất", "Xấu"].indexOf(r["Tốt hay xấu"]!), weight = Math.round(Number(r["Tỉ lệ mỗi lần ra một thể chất"]!.replace("%", "").replace(",", ".")) * 100);
  if (kind < 0) bad("cột tốt hay xấu lạ"); if (!(weight > 0)) bad("thiếu tỉ lệ");
  let fx = SPECIAL[code];
  if (!fx) {
    fx = {};
    const apt = num(text, /Mức tư chất ([+-]\d+)/), exp = num(text, /[Kk]inh nghiệm(?: tu [^+-]+)? ([+-]\d+)%/), brk = num(text, /[Đđ]ột phá ([+-]\d+)%/), life = num(text, /[Tt]uổi thọ ([+-]\d+)%/);
    if (apt) fx.apt = apt; if (exp) fx.exp = exp; if (brk) fx.break = brk; if (life) fx.life = life;
  }
  return { id, name: r["Thể chất"]!, path, kind: kind as 0 | 1 | 2, ...(r["Loại"] === "Thánh thể" && { holy: true }), weight, fx, note: text, sign: r["Dấu hiệu lúc nhỏ để người chơi đoán"]! };
});
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
save("config/clan-buildings.json", buildings.sort((a, b) => a.id - b.id));
save("config/clan-traits.json", traits.sort((a, b) => a.id - b.id));
console.log(`${buildings.length} công trình, ${traits.length} thể chất (${traits.filter((t) => Object.keys(t.fx).length).length} loại có tác dụng ngoài trận).`);

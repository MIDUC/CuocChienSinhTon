/**
 * Đọc danh sách công trình đã lọc, thể chất và công pháp (chép từ Sheet của Duc), kiểm tra rồi xuất dữ liệu cho game.
 *   pnpm bo-lac
 * Vào: design/bo-lac/cong-trinh-chon.csv, design/bo-lac/the-chat.csv, design/bo-lac/cong-phap.csv
 * Ra:  config/clan-buildings.json, config/clan-traits.json, config/clan-arts.json
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ART_GRADES, ART_KINDS, EFFECTS, GOODS, PATHS, ROOTS, TIER_NAMES, type ArtFx, type ArtRow, type BuildingRow, type EffectKey, type TraitFx, type TraitRow } from "../apps/server/src/clan/catalog.js";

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
  const good = (name: string) => { const i = GOODS.findIndex((g) => g.name === name || g.name === `${name} thường`); if (i < 0) bad(`hàng lạ: ${name}`); return i; };
  const needs = [r["Nguyên liệu 1"]!, r["Nguyên liệu 2"]!].filter(Boolean).map(good), out = r["Làm ra"]!;
  // Chỗ tu đầu tiên của mỗi hệ mở ngay từ Thôn trại, để hệ nào cũng chọn được từ đầu.
  if (effect === "cho_tu" && path !== "all" && path.length === 1 && !first.has(r["Hệ tu"]!)) { first.add(r["Hệ tu"]!); tier = 0; }
  return { id, name: r["Tên"]!, group: r["Nhóm ngành"]!, tier, effect: effect!, ...(path.length && { path }), ...(needs.length && { needs }),
    ...(out && out !== "Bạc" && { makes: good(out) }), ...(r["Ra bạc và ít vàng"] === "Có" && { silver: true }), ...(site && { site }), note: r["Chức năng"]! };
});
if (first.size !== PATHS.length) errors.push(`Chỉ có ${first.size}/${PATHS.length} hệ có chỗ tu`);

// ── Thể chất ──
/** Tác dụng ngoài trận không đọc được bằng mẫu câu chung. */
const SPECIAL: Record<string, TraitFx> = {
  TC44: { life: 100 }, TC45: { stone: -50 }, TC47: { late: true }, TC50: { apt: 10, anyPath: true }, TC92: { exp: 15 }, TC94: { exp: 10 }, TC95: { noRest: true }, TC97: { noBurn: true }, TC61: { noMarry: true }, TC49: { noMarry: true },
  TC111: { maxKids: 5 }, TC112: { spouseExp: 10 }, TC113: { inherit: 100 }, TC115: { rebirth: true }, TC117: { exp: 25, stone: 100 }, TC119: { expLow: -20, expHigh: 30 }, TC120: { expLow: 50, expHigh: -15 },
  TC127: { exp: 10 }, TC130: { wrongOk: true, exp: -10 }, TC132: { leak: 5 }, TC134: { expHigh: -25 }, TC138: { breakHigh: -15 }, TC148: { stone: 50 }, TC149: { maxKids: 1 }, TC150: { spouseExp: -5 }, TC126: { inherit: 10 },
  // Chỉ có lúc trong trận: tính theo mức trung bình cả trận.
  TC26: { dmg: 15 }, TC63: { dmg: 12 }, TC73: { dmg: 10 },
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
  // Phần trong trận. Thể chất của thú và loại chỉ xảy ra một lần mỗi trận thì chưa có tác dụng.
  if (!/^(Thú có|Người và thú|Đi một mình)/.test(text)) {
    const war = { dmg: num(text, /(?:[Ss]át thương|[Pp]hép sấm|Nguyền rủa)(?: (?:phép|kiếm|đánh xa|độc|tay không))? (?:thì )?([+-]\d+)%/), hp: num(text, /[Mm]áu(?: và giáp)? ([+-]\d+)%/), def: num(text, /[Gg]iáp ([+-]\d+)%/), eva: num(text, /Né tăng (\d+)%/), haste: num(text, /(?:Đánh|Ra chiêu) nhanh hơn (\d+)%/) ?? -(num(text, /[Đđ]ánh chậm hơn (\d+)%/) ?? 0) };
    fx = { ...fx }; for (const [k, n] of Object.entries(war)) if (n) fx[k as keyof typeof war] = n;
  }
  return { id, name: r["Thể chất"]!, path, kind: kind as 0 | 1 | 2, ...(r["Loại"] === "Thánh thể" && { holy: true }), weight, fx, note: text, sign: r["Dấu hiệu lúc nhỏ để người chơi đoán"]! };
});
// ── Công pháp ──
/** Câu tả đặc biệt, không đọc được bằng mẫu chung. */
const ART_SPECIAL: Record<string, ArtFx> = {
  CP026: { shield: 10 }, CP029: { cleanse: true, all: true }, CP033: { shield: 10 }, CP037: { eva: 8 }, CP038: { shield: 15, all: true }, CP040: { guard: 40, ms: 8000, all: true }, CP066: { raise: 1 }, CP067: { def: 40, ms: 8000, all: true }, CP068: { raise: 1 }, CP071: { summon: 1, ms: 30000 }, CP078: { raise: 8 },
  CP087: { pierce: 15, ms: 8000, all: true }, CP094: { shield: 20 }, CP095: { atk: 15, ms: 8000, all: true }, CP111: { summon: 1, ms: 6000 }, CP114: { summon: 1, ms: 6000 }, CP118: { summon: 5, ms: 12000 }, CP128: { healHp: 12, self: true }, CP169: { summon: 1, ms: 5000 }, CP171: { guard: 50, ms: 8000, self: true }, CP174: { summon: 1, ms: 6000 },
  CP179: { summon: 2, ms: 15000 }, CP180: { guard: 35, ms: 12000, all: true }, CP191: { summon: 1, ms: 10000 }, CP093: { stun: 3000 }, CP106: { slow: 50, slowMs: 3000 }, CP186: { weak: 20, weakMs: 8000 }, CP127: { crack: 25, crackMs: 6000 }, CP187: { crack: 20, crackMs: 6000, burn: 6000 }, CP119: { slow: 40, slowMs: 6000, all: true }, CP159: { slow: 60, slowMs: 4000, all: true }, CP031: { def: 50, ms: 6000, self: true, taunt: true }, CP133: { def: 40, ms: 6000, self: true }, CP185: { burn: 6000 }, CP129: { slow: 15, slowMs: 4000 }, CP130: { boost: 40 }, CP126: { boost: 20 },
};
function artFx(text: string, passive: boolean): ArtFx {
  const fx: ArtFx = {}, n = (re: RegExp) => num(text, re), ms = (re: RegExp) => { const m = re.exec(text); return m ? Math.round(Number(m[1]!.replace(",", ".")) * 1000) : undefined; }, set = (o: ArtFx) => { for (const [k, v] of Object.entries(o)) if (v) Object.assign(fx, { [k]: v }); };
  if (passive) {
    const pet = /Thú (?:máu và )?công/.test(text), power = /[Bb]uff mạnh|Độc (?:và nguyền rủa )?mạnh/.test(text);
    set(pet ? { pet: n(/Thú (?:máu và )?công \+(\d+)%/) } : { atk: n(/[Cc]ông \+(\d+)%/) ?? (power ? n(/mạnh thêm (\d+)%/) : undefined), hp: n(/[Mm]áu \+(\d+)%/) });
    set({ def: n(/thủ \+(\d+)%/), acc: n(/[Cc]hính xác \+(\d+)%/), eva: n(/Né \+(\d+)%/), haste: n(/ra chiêu nhanh hơn (\d+)%/), pierce: n(/bỏ qua (\d+)% thủ/), leech: n(/đánh hồi (\d+)% máu/), exp: n(/Kinh nghiệm \+(\d+)%/) });
    return fx;
  }
  const span = ms(/trong (\d+(?:,\d+)?) giây/), all = /cả đội|cả sân|khắp sân|phủ sân|Mọi địch|mọi địch|Mọi độc|cả hàng|hàng trước|đầy|tràn qua sân/i.test(text);
  if (all) fx.all = true;
  set({ pierce: /bỏ qua (toàn bộ )?thủ/.test(text) ? 100 : n(/bỏ qua (\d+)% thủ/), leech: /[Hh]út toàn bộ/.test(text) ? 100 : /nửa (số )?sát thương/.test(text) || /[Hh]út máu cả/.test(text) || /mất máu dần/.test(text) ? 50 : n(/Hồi cho mình (\d+)%/), evil: /gấp đôi với Ma|xác mạnh gấp đôi/.test(text) ? 100 : n(/xác mạnh thêm (\d+)%/), boost: /máu càng thấp|dưới 30% máu thì mạnh/.test(text) ? 20 : undefined });
  const stun = ms(/(?:choáng|đóng băng|Đóng băng|trói|ngủ|ngã|đứng yên)(?: \D{1,30}?)? (\d+(?:,\d+)?) giây/) ?? (/choáng/.test(text) ? 1000 : undefined); if (stun) set({ stun, stunPct: n(/(\d+)% làm choáng/) });
  const slow = n(/chậm(?: thêm)? (\d+)%/); if (slow) set({ slow, slowMs: span ?? 5000 });
  const burn = ms(/(?:cháy thêm|dính độc|mất máu) (\d+) giây/) ?? (/độc|cháy|nguyền/i.test(text) ? span ?? 5000 : undefined); if (burn) fx.burn = burn;
  set({ atk: n(/công(?: và thủ)? \+(\d+)%/), def: n(/thủ \+(\d+)%/), acc: n(/chính xác \+(\d+)%/), haste: n(/đánh nhanh hơn (\d+)%/), healPct: /[Hh]ồi máu/.test(text) ? n(/(\d+)% công/) : undefined, healHp: n(/[Hh]ồi (\d+)% máu/) });
  if (fx.atk || fx.def || fx.acc || fx.haste) fx.ms = span ?? 6000;
  if (/[Xx]óa (mọi|một) hiệu ứng/.test(text)) fx.cleanse = true;
  if (/đánh mình/.test(text)) fx.taunt = true;
  return fx;
}
const TYPES: Record<string, ArtRow["type"]> = { "Đánh một người": "one", "Đánh nhiều người": "many", "Khống chế": "control", "Tăng sức đồng đội": "buff", "Cứu người": "heal", "Gọi ra": "summon" };
const arts = table("design/bo-lac/cong-phap.csv").map((r): ArtRow => {
  const code = r["Mã"]!, id = Number(code.slice(2)), path = PATHS.indexOf(r["Hệ"] as never), kind = ART_KINDS.indexOf(r["Loại"] as never), grade = ART_GRADES.indexOf(r["Phẩm"] as never), passive = kind === 0 || kind === 2, type = TYPES[r["Kiểu"]!], bad = (why: string) => errors.push(`${code}: ${why}`);
  const roots = r["Linh căn cần có"] === "Không cần" ? 0 : r["Linh căn cần có"]!.split(" hoặc ").reduce((n, x) => { const i = ROOTS.indexOf(x as never); if (i < 0) bad(`linh căn lạ ${x}`); return n | (1 << i); }, 0);
  if (path < 0 || kind < 0 || grade < 0 || (!passive && !type)) bad("hệ, loại, phẩm hoặc kiểu lạ");
  const pct = num(r["Sức mạnh (% công)"]!, /(\d+)%/), cd = Number(r["Hồi chiêu (giây)"]) || 0, fx = ART_SPECIAL[code] ?? artFx(r["Công dụng"]!, passive);
  if (!passive && !cd) bad("thiếu hồi chiêu"); if ((passive || !pct) && !Object.keys(fx).length) bad(`không đọc được tác dụng: ${r["Công dụng"]}`);
  return { id, name: r["Công pháp"]!, path, kind, grade, ...(roots && { roots }), ...(!passive && { type }), ...(pct && { pct }), ...(cd && { cd }), fx, note: r["Công dụng"]! };
});
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
save("config/clan-buildings.json", buildings.sort((a, b) => a.id - b.id));
save("config/clan-traits.json", traits.sort((a, b) => a.id - b.id));
save("config/clan-arts.json", arts.sort((a, b) => a.id - b.id));
console.log(`${arts.length} công pháp, ${buildings.length} công trình, ${traits.length} thể chất (${traits.filter((t) => Object.keys(t.fx).length).length} loại đã có tác dụng).`);

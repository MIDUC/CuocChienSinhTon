import {extra,spirit,spiritIcon} from "./spirit.js";
import { monsterArt } from "./monsterArt.js";
import { Texture } from "pixi.js";
import type { BuildingRow, ArtRow } from "../../../server/src/clan/catalog.js";

const sheets = {
  skills: [new URL("./atlas/skills.webp", import.meta.url),[313,627,941],[313,627,941]],
  adventure: [new URL("./atlas/adventure.webp", import.meta.url),[318,627,926],[302,615,931]],
  gear: [new URL("./atlas/gear.webp", import.meta.url), [250,501,751,1002], [251,502,752,999]],
  v2: [new URL("./atlas/v2.webp", import.meta.url), [204,414,619,831,1041], [206,408,621,832,1030]],
  villageback: [new URL("./atlas/villageback.webp", import.meta.url), [244,492,743,995], [245,471,719,970]],
  v2back: [new URL("./atlas/v2back.webp", import.meta.url), [204,412,621,830,1037], [204,407,622,833,1032]],
  village: [new URL("./atlas/village.webp", import.meta.url), [243,491,743,995], [244,471,719,970]],
  scenery: [new URL("./atlas/scenery.webp", import.meta.url), [304,617,929], [303,599,899]],
  goods: [new URL("./atlas/goods.webp", import.meta.url), [205,407,617,828,1043], [206,416,622,827,1033]],
  symbols: [new URL("./atlas/symbols.webp", import.meta.url), [208,414,626,827,1038], [205,412,622,822,1029]],
} as const;
type Sheet = keyof typeof sheets;
const urls = new Map<string, string>();
const skills: HTMLCanvasElement[] = [], beasts: HTMLCanvasElement[] = [];
const textures = new Map<string, Texture>();

/** Tách theo khe trống thực tế giữa các hình, chỉ làm một lần cho cả làng. */
async function unpack(sheet: Sheet) {
  const [url, cols, rows] = sheets[sheet], image = new Image();
  image.src = url.href; await image.decode();
  const xs = [0, ...cols, image.width], ys = [0, ...rows, image.height];
  const src = document.createElement("canvas");
  src.width = image.width; src.height = image.height;
  const ctx = src.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const tasks: Promise<void>[] = [];
  for (let row = 0; row < ys.length - 1; row++) for (let col = 0; col < xs.length - 1; col++) {
    const w = xs[col+1]! - xs[col]!, h = ys[row+1]! - ys[row]!;
    const pixels = ctx.getImageData(xs[col]!, ys[row]!, w, h), d = pixels.data;
    let left = w, right = 0, top = h, bottom = 0;
    if (sheet === "skills" || sheet === "adventure") { left = top = 0; right = w-1; bottom = h-1; }
    else for (let i = 0; i < d.length; i += 4) {
      const spill = Math.min(d[i]!, d[i+2]!) - d[i+1]!;
      if (spill > 150 && d[i]! > 195 && d[i+2]! > 180) { d[i+3] = 0; continue; }
      if ((spill > 32 && sheet !== "symbols" && sheet !== "goods") || (spill > 60 && d[i]! > 205 && d[i+2]! > 180)) {
        d[i+3] = 255 - spill; d[i] = d[i]! - spill / 2; d[i+2] = d[i+2]! - spill / 2;
      }
      const x = (i / 4) % w, y = Math.floor(i / 4 / w);
      left = Math.min(left,x); right = Math.max(right,x); top = Math.min(top,y); bottom = Math.max(bottom,y);
    }
    const tile = document.createElement("canvas"), key = sheet + (row * (xs.length - 1) + col);
    tile.width = right - left + 1; tile.height = bottom - top + 1;
    tile.getContext("2d")!.putImageData(pixels,-left,-top);
    if (sheet === "skills" || sheet === "adventure") {
      const thumb = document.createElement("canvas");
      thumb.width = thumb.height = 128;
      thumb.getContext("2d")!.drawImage(tile,0,0,128,128);
      (sheet === "skills" ? skills : beasts)[row*4+col] = thumb;
      urls.set(key, thumb.toDataURL("image/webp",.91));
      continue;
    }
    if (sheet !== "goods" && sheet !== "symbols" && sheet !== "gear") {
      const texture = Texture.from(tile);
      texture.source.autoGenerateMipmaps = true;
      texture.source.mipmapFilter = "linear";
      textures.set(key, texture);
    }
    if (sheet !== "scenery") tasks.push(new Promise<void>(resolve => tile.toBlob(blob => {
      if (blob) urls.set(key, URL.createObjectURL(blob));
      resolve();
    })));
  }
  await Promise.all(tasks);
}
let pending: Promise<void> | undefined;
export function loadIllustrations() {
  return pending ??= Promise.all((Object.keys(sheets) as Sheet[]).map(async sheet => {
    try { await unpack(sheet); }
    catch (error) { console.warn("Không tải được bảng hình", sheet, error); }
  })).then(() => {});
}
export const hasLandscape = () => textures.has("scenery15");
export const scene = (i: number) => textures.get("scenery" + i)!;
function keyOf(i: number, facing: number) {
  return (i < 25 ? "village" : "v2") + (facing >= 2 ? "back" : "") + (i < 25 ? i : i - 25);
}
export const house = (i: number, facing = 0) => textures.get(keyOf(i, facing)) ?? textures.get(keyOf(i, 0));
export const houseUrl = (i: number, facing = 0) => urls.get(keyOf(i, facing)) ?? urls.get(keyOf(i, 0));

// Mã công trình theo thứ tự từng hàng trong hai bảng v2, cùng thứ tự ở cả hai góc nhìn.
const distinct = new Map([
  109, 146, 147, 183, 327, 362,
  398, 469, 471, 505, 506, 507,
  577, 613, 649, 685, 687, 721,
  757, 793, 829, 865, 901, 919,
  937, 955, 973, 991, 1027, 370,
  52, 53, 79, 81, 83, 190,
].map((id, i) => [id, 25 + i]));
export const icon = (index: number, sheet: Sheet = "symbols") => urls.has(sheet + index) ? `<img class="painted" alt="" src="${urls.get(sheet + index)}">` : "";
export const good = (index: number) => icon(index, "goods");
function effect(a: ArtRow) {
  const fx = { one: a.path===3 ? 6 : a.path===1 ? 9 : 0, many: a.path===2 ? 10 : a.path===9 ? 7 : 1, heal: 2, control: 3, buff: 4, summon: a.path===8 ? 15 : 5 };
  return a.type ? fx[a.type] : [8,9,10,11,12,13,4,14,15,7][a.path] ?? 8;
}
export const spell = (a: ArtRow) => (extra(a.id)?spirit(a.id):undefined) ?? skills[effect(a)];
export function beast(name:string) {
  const kinds: Record<string,number> = {"Sói xám":0,"Lợn rừng":1,"Vượn núi":2,"Gấu đen":3,"Hổ vằn":4,"Hổ Vương":5,"Xà tinh":6,"Báo ma":7,"Thanh xà":6,"Lang yêu":0,"Yêu Vương":7};
  return monsterArt(name) ?? beasts[kinds[name] ?? 7];
}
export function manual(a: ArtRow) {
  const main = effect(a);
  return `<i class="manual g${a.grade}">${(extra(a.id)?spiritIcon(a.id):"")||icon(main,"skills")}${icon(6 + a.path)}</i>`;
}

/** Mỗi loại dùng chung hình nền theo công dụng, ưu tiên ảnh riêng theo mã nếu có. */
export function buildingArt(b: BuildingRow): number {
  const own = distinct.get(b.id);
  if (own !== undefined) return own;
  const n = b.name.toLowerCase();
  if (b.group === "Nhà ở") return b.site === 3 ? 1 : b.site === 2 ? 2 : /tầng/.test(n) ? 4 : b.tier ? 3 : 0;
  if (/luyện đan|lò .*đan|đan phòng|đan các/.test(n)) return 23;
  if (/linh thạch|tế đàn|trận pháp|triệu linh|tụ linh|thức tỉnh|linh trận/.test(n)) return 24;
  if (/kiếm|huấn luyện|binh|võ đài/.test(n) && !b.needs) return 22;
  if (b.path) return /tháp|các/.test(n) ? 4 : 21;
  if (/kho|ủ phân/.test(n)) return 19;
  if (/bậc thang|chè/.test(n)) return 7;
  if (/sen|linh dịch/.test(n)) return 9;
  if (/đào viên|vườn ươm|vườn cây/.test(n)) return 8;
  if (b.group === "Trồng trọt") return /lúa|mễ/.test(n) ? 5 : 6;
  if (b.group === "Chăn nuôi") return /lợn/.test(n) ? 11 : /gà|ong/.test(n) ? 10 : 12;
  if (b.site === 2 || /bến cá|thuyền/.test(n)) return 13;
  if (/đốn|củi|rừng tre|thợ săn/.test(n)) return 14;
  if (b.group === "Khai đá và mỏ" || b.site === 3) return 15;
  if (/lò |rèn|đúc|luyện thép/.test(n)) return 16;
  if (/dệt|tơ|lụa|vải|may/.test(n)) return 18;
  if (/chợ|cửa hàng|quán|tiệm/.test(n) || b.silver) return 20;
  if (/xưởng/.test(n) || b.needs) return 17;
  return b.tier >= 2 ? 21 : 0;
}

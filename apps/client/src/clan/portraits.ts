import { Rectangle, Texture } from "pixi.js";
import { WORK_FROM, WORK_TO } from "../../../server/src/clan/rules.js";

const sheets = [
  new URL("../../../../design/nguoi/01-nguoi-lon.png", import.meta.url).href,
  new URL("../../../../design/nguoi/01b-nguoi-lon.png", import.meta.url).href,
];
const frames = new Map<number, Texture>();
let sheet: HTMLCanvasElement | undefined;
const width = 128, height = 256;

/** Mỗi bảng có hai hàng nam, nữ. Cột cuối mỗi hàng là người cao tuổi. */
export function model(id: number, male: boolean, elder: boolean): number {
  const n = Math.imul(id, 0x9e3779b1) >>> 0;
  return (n >>> 31) * 10 + (male ? 0 : 5) + (elder ? 4 : (n >>> 29) & 3);
}

/** Ảnh một mẫu người cho canvas 2D (màn đánh nhau): bảng ảnh đã khử nền và vị trí khung. Chưa tải xong thì undefined. */
export function figure(seed: number): { image: HTMLCanvasElement; sx: number; sy: number; w: number; h: number } | undefined {
  if (!sheet) return undefined;
  const n = Math.imul(seed, 0x85ebca6b) >>> 0, i = model(seed, (n >>> 31) === 1, false);
  return { image: sheet, sx: (i % 5) * width, sy: Math.floor(i / 5) * height, w: width, h: height };
}

/** Bản đồ chỉ có dân đại diện, không cần tải danh sách từng nhà. */
export function walkerTexture(seed: number, elder: boolean): Texture | undefined {
  return frames.get(model(seed, (seed & 1) !== 0, elder));
}

export function portrait(p: { id: number; sex: number; age: number }): string {
  if (p.age < WORK_FROM) return "";
  const i = model(p.id, !!p.sex, p.age >= WORK_TO);
  if (!frames.has(i)) return "";
  return `<i class="villager" aria-hidden="true" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 100 / 3}%"></i>`;
}

/** Khử nền hồng một lần khi vào làng. Pixi và các bảng dùng chung bố cục ảnh. */
async function prepare() {
  const atlas = document.createElement("canvas");
  atlas.width = width * 5; atlas.height = height * 4;
  const ctx = atlas.getContext("2d")!;
  const source = document.createElement("canvas");
  source.width = 1536; source.height = 1024;
  const brush = source.getContext("2d", { willReadFrequently: true })!;
  for (const [sheet, url] of sheets.entries()) {
    const image = new Image(); image.src = url; await image.decode();
    brush.drawImage(image, 0, 0);
    const pixels = brush.getImageData(0, 0, source.width, source.height), d = pixels.data;
    for (let i = 0; i < d.length; i += 4) {
      const spill = Math.min(d[i]!, d[i + 2]!) - d[i + 1]!;
      if (spill > 100) d[i + 3] = 0;
      else if (spill > 0) { d[i] = d[i]! - spill; d[i + 2] = d[i + 2]! - spill; }
    }
    brush.putImageData(pixels, 0, 0);
    // Tâm từng cột và đường chân đo trên bản vẽ, giữ chênh lệch chiều cao.
    for (const [col, x] of [220, 496, 772, 1040, 1310].entries()) {
      for (const [row, y] of [0, 512].entries()) {
        ctx.drawImage(source, x - 128, y, 256, row ? 512 : 488, col * width, (sheet * 2 + row) * height + (row ? 0 : 12), width, row ? 256 : 244);
      }
    }
  }
  sheet = atlas;
  const texture = Texture.from(atlas);
  document.documentElement.style.setProperty("--villagers", `url("${atlas.toDataURL()}")`);
  for (let i = 0; i < 20; i++) {
    const frame = new Rectangle(i % 5 * width, Math.floor(i / 5) * height, width, height);
    frames.set(i, new Texture({ source: texture.source, frame }));
  }
}

let ready: Promise<void> | undefined;
export function loadPortraits() {
  return ready ??= prepare().catch(() => { ready = undefined; });
}

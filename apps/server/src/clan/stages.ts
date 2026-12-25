/** Năm chương ải, mỗi chương 10 ải, ải thứ 10 là ải thăng cấp. Danh sách sinh từ vài mốc sức mạnh nên chỉnh độ khó ở bảng CHAPTERS. */
import { specialize } from "./monsters.js";
import { Rng } from "@gameque/shared";
import { ARTS, ATTRS, PATHS, type ArtRow } from "./catalog.js";
import type { Fighter } from "./battle.js";
import { makeFighter, power } from "./fighters.js";
import * as R from "./rules.js";

/** Bậc: 0 là chưa tu, 1–10 Luyện Khí, 11–20 Trúc Cơ, 21–30 Kim Đan, 31–40 Nguyên Anh. */
const realmOf = (level: number): [realm: number, layer: number] => level < 1 ? [0, 0] : [Math.floor((level - 1) / R.LAYERS) + 1, ((level - 1) % R.LAYERS) + 1];
type Kind = { name: string; path?: string; arm?: number; evil?: true; beast?: true };
interface Chapter {
  name: string; text: string; mobs: Kind[]; heads: Kind[]; boss: Kind;
  /** Từ ải 1 tới ải 10: số lính quèn, thuộc tính gốc, bậc của lính, bậc của đầu lĩnh. */
  count: [number, number]; attr: [number, number]; mob: [number, number]; head: [number, number];
}
/** ĐỀ XUẤT, đã cho máy đánh thử để người chơi đều tay qua ải 10 vừa lúc đủ các điều kiện lên cấp khác. */
export const CHAPTERS: readonly Chapter[] = [
  { name: "Rừng hoang", text: "Thú rừng quấy phá quanh thôn.", mobs: [{ name: "Sói xám", beast: true }, { name: "Lợn rừng", beast: true }, { name: "Vượn núi", beast: true }, { name: "Thanh xà", beast: true }], heads: [{ name: "Gấu đen", beast: true }, { name: "Hổ vằn", beast: true }], boss: { name: "Hổ Vương", path: "Thể", beast: true }, count: [2, 3], attr: [20, 38], mob: [0, 0], head: [0, 1] },
  { name: "Bộ lạc Hắc Phong", text: "Bộ lạc bên kia núi muốn chiếm đất.", mobs: [{ name: "Đao thủ", arm: 1 }, { name: "Lính giáo", arm: 2 }, { name: "Cung thủ", arm: 4 }, { name: "Khiên binh", arm: 3 }], heads: [{ name: "Đầu mục", path: "Kiếm" }, { name: "Thầy cúng", path: "Vu" }], boss: { name: "Tù trưởng Hắc Phong", path: "Thể" }, count: [3, 6], attr: [38, 50], mob: [0, 0], head: [1, 9] },
  { name: "Yêu Lâm", text: "Yêu thú tu luyện lâu năm chiếm cứ rừng sâu.", mobs: [{ name: "Báo ma", path: "Đạo", evil: true, beast: true }, { name: "Xà tinh", path: "Vu", evil: true, beast: true }, { name: "Lang yêu", path: "Kiếm", evil: true, beast: true }], heads: [{ name: "Hổ vằn", path: "Thể", evil: true, beast: true }, { name: "Báo ma", path: "Ma", evil: true, beast: true }, { name: "Tri Thù tinh", path: "Âm Luật", evil: true }], boss: { name: "Yêu Vương", path: "Ma", evil: true }, count: [4, 8], attr: [45, 55], mob: [1, 6], head: [6, 13] },
  { name: "Ma Tông", text: "Ma tu dựng tông môn, bắt người luyện công.", mobs: [{ name: "Ma đồ", path: "Ma", evil: true }, { name: "Độc sư", path: "Vu", evil: true }, { name: "Huyết kiếm", path: "Kiếm", evil: true }], heads: [{ name: "Hộ pháp", path: "Thể", evil: true }, { name: "Ma Cầm nữ", path: "Âm Luật", evil: true }], boss: { name: "Ma Tôn", path: "Ma", evil: true }, count: [6, 9], attr: [48, 60], mob: [3, 9], head: [11, 18] },
  { name: "Thiên Môn", text: "Thiên binh canh giữ đường lên trời.", mobs: [{ name: "Thiên binh", path: "Kiếm" }, { name: "Lôi binh", path: "Đạo" }, { name: "Kim giáp", path: "Phật" }], heads: [{ name: "Thiên tướng", path: "Thể" }, { name: "Họa tiên", path: "Họa" }], boss: { name: "Trấn Môn Thiên Vương", path: "Phật" }, count: [7, 13], attr: [55, 75], mob: [8, 22], head: [17, 34] },
];
export const STAGES = R.CHAPTERS * R.STAGES_PER_CHAPTER;
export const chapterOf = (stage: number): number => Math.floor(stage / R.STAGES_PER_CHAPTER);
export const isBoss = (stage: number): boolean => stage % R.STAGES_PER_CHAPTER === R.STAGES_PER_CHAPTER - 1;
export const stageName = (stage: number): string => `${CHAPTERS[chapterOf(stage)]!.name} ${(stage % R.STAGES_PER_CHAPTER) + 1}`;

const ALL_ARTS: readonly ArtRow[] = [...ARTS.values()], known = new Map<number, readonly Fighter[]>();
const between = ([a, b]: readonly [number, number], k: number) => a + Math.floor(((b - a) * k) / (R.STAGES_PER_CHAPTER - 1));
/** Địch của ải, luôn như nhau với mọi người chơi. */
export function foesOf(stage: number): readonly Fighter[] {
  const old = known.get(stage); if (old) return old;
  const c = CHAPTERS[chapterOf(stage)]!, k = stage % R.STAGES_PER_CHAPTER, rng = new Rng(0x7a11 + stage), attr = between(c.attr, k), out: Fighter[] = [];
  const add = (kind: Kind, level: number, bonus: number) => {
    const [realm, layer] = realmOf(level), path = kind.path && realm ? PATHS.indexOf(kind.path as never) : -1;
    out.push(makeFighter({ name: kind.name, attrs: ATTRS.map(() => attr + bonus + rng.range(-5, 5)), path, realm: path < 0 ? 0 : realm, layer: path < 0 ? 0 : layer, roots: 0, arts: ALL_ARTS, arm: kind.arm, evil: kind.evil, beast: kind.beast }));
  };
  const heads = isBoss(stage) ? 1 : k >= 6 ? 2 : k >= 2 ? 1 : 0;
  for (let i = 0; i < heads; i++) add(c.heads[(k + i) % c.heads.length]!, between(c.head, k) - (isBoss(stage) ? 2 : i), 8);
  if (isBoss(stage)) add(c.boss, c.head[1], 15);
  for (let i = between(c.count, k); i > 0; i--) add(c.mobs[(i + k) % c.mobs.length]!, between(c.mob, k), 0);
  for (let i=0; i<2; i++) specialize(out[heads + Number(isBoss(stage)) + i]!,stage*2+i);
  known.set(stage, out); return out;
}
export const foePower = (stage: number): number => foesOf(stage).reduce((n, f) => n + power(f), 0);

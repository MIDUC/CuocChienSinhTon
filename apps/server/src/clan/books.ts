/** Công pháp: sách trong túi, truyền cho từng người, tâm pháp đang vận, độ thuần thục, và cao thủ viết sách. */
import { GameError } from "../game/model.js";
import { ARTS, B, type ArtRow } from "./catalog.js";
import { stream, type Clan, type YearLog } from "./clan.js";
import { activeArt, canLearn, grown } from "./fighters.js";
import { cellId } from "./land.js";
import type { Person } from "./people.js";
import * as R from "./rules.js";
import { isClosed } from "./hall.js";
import { isAway } from "./trip.js";

const fail = (why: string): never => { throw new GameError(why); };
const running = (t: Clan, id: number): boolean => t.cells.some((c, at) => c && cellId(c) === id && t.runs[at]! > 0);
/** Sách phẩm Phàm ai theo hệ cũng có sẵn; cuốn khác phải được truyền từ túi (Duc chốt 28/12). */
export const known = (p: Person): ArtRow[] => [...ARTS.values()].filter((a) => a.grade === 0 || p.arts.includes(a.id));
/** Cuốn đã có và đủ cảnh giới để tu. */
export const learned = (p: Person, books: readonly ArtRow[] = known(p)): ArtRow[] => p.way < 0 || !p.realm ? [] : books.filter((a) => canLearn(a, p.way, p.roots, p.realm, p.layer));
/** Tâm pháp đang vận giúp tu nhanh thêm bấy nhiêu %. */
export const heartExp = (p: Person): number => activeArt(learned(p), 0, p.heart)?.fx.exp ?? 0;
export function chooseArt(t: Clan, p: Person, kind: number, art: number): void {
  if (art && !learned(p).some((a) => a.id === art && a.kind === kind)) fail("Người này chưa học được cuốn đó.");
  if (kind === 0) p.heart = art; else p.feet = art;
}
/** Người này nhận được cuốn đó không: đúng hệ đang tu, hợp linh căn, chưa có. Chưa đủ cảnh giới vẫn nhận, tới cảnh giới thì tự tu. */
export function cannotTeach(p: Person, a: ArtRow): string | undefined {
  if (!p.roots) return "Người này không có linh căn.";
  if (p.way < 0) return "Người này chưa chọn hệ tu.";
  if (a.path !== p.way) return "Cuốn này thuộc hệ khác.";
  if (a.roots && !(a.roots & p.roots)) return "Linh căn không hợp cuốn này.";
  if (p.arts.includes(a.id)) return "Người này đã có cuốn này rồi.";
}
/** Truyền một cuốn trong túi cho người này, túi bớt một cuốn. */
export function teach(t: Clan, p: Person, art: number): void {
  const a = ARTS.get(art), at = t.books.indexOf(art);
  if (!a || !a.grade) fail("Không có cuốn này.");
  if (at < 0) fail("Trong túi không còn cuốn này.");
  const why = cannotTeach(p, a!); if (why) fail(why);
  t.books = t.books.filter((_, k) => k !== at); p.arts = [...p.arts, art];
}
/** Sau trận, chiêu nào đã tung thì thuần thục thêm. Ngộ tính cao lên nhanh hơn. */
export function practise(t: Clan, p: Person, used: readonly number[]): void {
  if (!used.length) return;
  const wit = grown(p.attrs, p.way, p.realm, p.layer)[4]!, n = Math.floor((Math.min(R.SKILL_MAX, R.SKILL_GAIN + Math.floor(wit / R.SKILL_WIT)) * (running(t, B.library) ? 100 + R.LIBRARY_SKILL_PCT : 100)) / 100), top = R.SKILL_POINTS.at(-1)!;
  const next = [...p.skills];
  for (const id of used) { const at = next.findIndex((x, k) => k % 2 === 0 && x === id); if (at < 0) next.push(id, n); else next[at + 1] = Math.min(top, next[at + 1]! + n); }
  p.skills = next;
}

// ── Viết sách ──
export const writing = (t: Clan, id: number): boolean => t.writings.some((x) => x.id === id);
export const canWrite = (p: Person): boolean => p.realm >= R.WRITE_REALM && p.way >= 0;
/** Sách một hệ, một phẩm có thể viết ra. Viết trùng cuốn đã có cũng được: thêm một cuốn vào túi để truyền cho người khác. */
export const writable = (way: number, grade: number): ArtRow[] => [...ARTS.values()].filter((a) => a.path === way && a.grade === grade);
/** Cho người này viết sách phẩm `grade`, 0 là dừng. Trong lúc viết thì không tu, không đánh, không quản lý. */
export function setWriting(t: Clan, p: Person, grade: number): void {
  if (!grade) { t.writings = t.writings.filter((x) => x.id !== p.id); return; }
  if (!canWrite(p)) fail("Phải từ Trúc Cơ mới viết sách được.");
  if (grade > p.realm) fail("Phẩm này cần cảnh giới cao hơn mới viết được.");
  if (isClosed(t, p.id)) fail("Người này đang bế quan.");
  if (isAway(t, p.id)) fail("Người này đang đi xa.");
  if (writing(t, p.id)) fail("Người này đang viết sách rồi.");
  if (t.writings.length >= R.WRITERS[t.tier]!) fail(`Cấp này chỉ có ${R.WRITERS[t.tier]} người viết sách cùng lúc.`);
  if (!writable(p.way, grade).length) fail("Hệ này chưa có sách phẩm đó.");
  t.writings = [...t.writings, { id: p.id, grade, left: R.WRITE_YEARS[grade]! }]; t.keepers = t.keepers.map((id) => id === p.id ? 0 : id);
}
/** Số năm viết xong thật sự: Xưởng Ngọc Giản đang chạy thì nhanh gấp đôi. */
export const writeSpeed = (t: Clan): number => running(t, B.jade) ? 2 : 1;
export function writeYear(t: Clan, log: YearLog): void {
  if (!t.writings.length) return;
  const rng = stream(t, 0x1f83d9ab), speed = writeSpeed(t), done = new Set<number>();
  t.writings = t.writings.map((x) => ({ ...x, left: x.left - speed }));
  for (const x of t.writings) if (x.left <= 0) {
    done.add(x.id); const p = t.people.find((q) => q.id === x.id)!; let list: ArtRow[] = [];
    for (let g = x.grade; g > 0 && !list.length; g--) list = writable(p.way, g);
    if (!list.length) continue;
    const a = rng.pick(list); t.books = [...t.books, a.id]; log.events.push({ kind: "book", who: p, n: a.id });
  }
  t.writings = t.writings.filter((x) => !done.has(x.id));
}

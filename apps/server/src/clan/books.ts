/** Công pháp: sách của bộ lạc, tâm pháp đang vận, độ thuần thục, và cao thủ viết sách. */
import { GameError } from "../game/model.js";
import { ARTS, B, type ArtRow } from "./catalog.js";
import { stream, type Clan, type YearLog } from "./clan.js";
import { activeArt, canLearn, grown } from "./fighters.js";
import { cellId } from "./land.js";
import type { Person } from "./people.js";
import * as R from "./rules.js";

const fail = (why: string): never => { throw new GameError(why); };
const running = (t: Clan, id: number): boolean => t.cells.some((c, at) => c && cellId(c) === id && t.runs[at]! > 0);
/** Sách phẩm Phàm có sẵn khi theo hệ; sách khác lấy từ ải hoặc do cao thủ viết. */
export const library = (t: Clan): ArtRow[] => [...ARTS.values()].filter((a) => (a.grade === 0 && t.paths.includes(a.path)) || t.books.includes(a.id));
export const learned = (p: Person, books: readonly ArtRow[]): ArtRow[] => p.way < 0 || !p.realm ? [] : books.filter((a) => canLearn(a, p.way, p.roots, p.realm, p.layer));
/** Tâm pháp đang vận giúp tu nhanh thêm bấy nhiêu %. */
export const heartExp = (p: Person, books: readonly ArtRow[]): number => activeArt(learned(p, books), 0, p.heart)?.fx.exp ?? 0;
export function chooseArt(t: Clan, p: Person, kind: number, art: number): void {
  if (art && !learned(p, library(t)).some((a) => a.id === art && a.kind === kind)) fail("Người này chưa học được cuốn đó.");
  if (kind === 0) p.heart = art; else p.feet = art;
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
/** Sách một hệ, một phẩm mà bộ lạc chưa có. */
export const missing = (t: Clan, way: number, grade: number): ArtRow[] => [...ARTS.values()].filter((a) => a.path === way && a.grade === grade && !t.books.includes(a.id));
/** Cho người này viết sách phẩm `grade`, 0 là dừng. Trong lúc viết thì không tu, không đánh, không quản lý. */
export function setWriting(t: Clan, p: Person, grade: number): void {
  if (!grade) { t.writings = t.writings.filter((x) => x.id !== p.id); return; }
  if (!canWrite(p)) fail("Phải từ Trúc Cơ mới viết sách được.");
  if (grade > p.realm) fail("Phẩm này cần cảnh giới cao hơn mới viết được.");
  if (t.secluded.includes(p.id)) fail("Người này đang bế quan.");
  if (writing(t, p.id)) fail("Người này đang viết sách rồi.");
  if (t.writings.length >= R.WRITERS[t.tier]!) fail(`Cấp này chỉ có ${R.WRITERS[t.tier]} người viết sách cùng lúc.`);
  if (!missing(t, p.way, grade).length) fail("Bộ lạc đã có hết sách phẩm này của hệ đó.");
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
    // Cuốn cuối của phẩm này có thể vừa lấy được từ ải: khi đó viết phẩm thấp hơn.
    for (let g = x.grade; g > 0 && !list.length; g--) list = missing(t, p.way, g);
    if (!list.length) continue;
    const a = rng.pick(list); t.books = [...t.books, a.id]; log.events.push({ kind: "book", who: p, n: a.id });
  }
  t.writings = t.writings.filter((x) => !done.has(x.id));
}

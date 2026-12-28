import { describe, expect, it } from "vitest";
import { act, type ClanAction } from "../src/clan/actions.js";
import { heartExp, practise, writable, writeYear } from "../src/clan/books.js";
import { fight, type Fighter } from "../src/clan/battle.js";
import { ARTS, B } from "../src/clan/catalog.js";
import { newClan, stepYear, type Clan, type YearLog } from "../src/clan/clan.js";
import { decode, encode } from "../src/clan/codec.js";
import { makeFighter, skillLevel, skillOf } from "../src/clan/fighters.js";
import { pack } from "../src/clan/land.js";
import { personView } from "../src/clan/play.js";
import { startReport } from "../src/clan/report.js";
import * as R from "../src/clan/rules.js";

const log = (): YearLog => ({ births: 0, deaths: 0, starved: 0, settlers: 0, weddings: 0, built: 0, fed: 100, pills: 0, burst: 0, events: [] });
const go = (t: Clan, a: ClanAction) => act(t, a, log());
function sage(realm = 3) { const t = newClan(6), p = t.people[0]!; t.tier = 2; t.paths = [0]; p.roots = 31; p.way = 0; p.realm = realm; p.layer = 1; return { t, p }; }
const make = (skills: number[]): Fighter => makeFighter({ name: "A", attrs: Array(7).fill(50), path: 2, realm: 3, layer: 5, roots: 31, arts: [...ARTS.values()], skills });

describe("công pháp", () => {
  it("tự vận cuốn phẩm cao nhất, chọn được cuốn khác, và tâm pháp giúp tu nhanh hơn", () => {
    const { t, p } = sage(); expect(heartExp(p)).toBe(3); p.arts = [2, 3]; expect(heartExp(p)).toBe(8);
    go(t, { type: "art", id: p.id, kind: 0, art: 2 }); expect(heartExp(p)).toBe(5); expect(personView(t, p.id).arts.filter((a) => a.on).map((a) => a.id)).toContain(2);
    expect(() => go(t, { type: "art", id: p.id, kind: 0, art: 4 })).toThrow("chưa học được"); expect(() => go(t, { type: "art", id: p.id, kind: 2, art: 2 })).toThrow(); go(t, { type: "art", id: p.id, kind: 0, art: 0 }); expect(heartExp(p)).toBe(8);
  });
  it("dùng chiêu nhiều thì thuần thục, có trần, và chiêu mạnh lên", () => {
    const { t, p } = sage(); expect([0, 99, 100, 500, 1500].map(skillLevel)).toEqual([0, 0, 1, 2, 3]);
    practise(t, p, [5, 6]); const one = skillOf(p.skills, 5); expect(one).toBeGreaterThanOrEqual(R.SKILL_GAIN); expect(one).toBeLessThanOrEqual(R.SKILL_MAX); for (let k = 0; k < 300; k++) practise(t, p, [5]); expect(skillOf(p.skills, 5)).toBe(1500); expect(skillOf(p.skills, 6)).toBe(one);
    const raw = make([]), old = make(raw.arts.flatMap((id) => [id, 1500])); expect(raw.skill.every((n) => n === 100)).toBe(true); expect(old.skill.every((n) => n === 150)).toBe(true);
    let win = 0; for (let seed = 1; seed <= 40; seed++) if (fight({ seed, retreat: 0, mine: [old, old, old], foes: [raw, raw, raw] }).win) win++; expect(win).toBeGreaterThan(26);
  });
  it("trận nào tung chiêu nào thì báo đúng chiêu đó", () => { const a = make([]), r = fight({ seed: 3, retreat: 0, mine: [a, a], foes: [a, a] }); expect(r.used).toHaveLength(2); expect(r.used.flat().length).toBeGreaterThan(0); expect(r.used.flat().every((id) => a.arts.includes(id))).toBe(true); });
  it("viết sách: đủ năm ra một cuốn đúng hệ đúng phẩm, trong lúc viết không tu và không đánh", () => {
    const { t, p } = sage(); go(t, { type: "write", id: p.id, grade: 2 }); expect(() => go(t, { type: "seclude", id: p.id, on: true })).toThrow("viết sách"); expect(() => go(t, { type: "fight", stage: 0, team: [{ id: p.id, row: 0 }], retreat: 0 })).toThrow("viết sách");
    for (let k = 0; k < R.WRITE_YEARS[2]!; k++) writeYear(t, log()); expect(t.writings).toEqual([]); expect(t.books).toHaveLength(1); expect(ARTS.get(t.books[0]!)).toMatchObject({ path: 0, grade: 2 });
    expect(writable(0, 1).length).toBeGreaterThan(0); expect(() => go(t, { type: "write", id: p.id, grade: 4 })).toThrow("cảnh giới"); p.realm = 1; expect(() => go(t, { type: "write", id: p.id, grade: 1 })).toThrow("Trúc Cơ");
  });
  it("truyền công pháp: sách vào túi, cộng dồn, truyền cho người đúng hệ thì túi bớt một (Duc chốt 28/12)", () => {
    const { t, p } = sage(), q = t.people[1]!, r = t.people[2]!; Object.assign(q, { roots: 31, way: 0, realm: 1, layer: 1 }); Object.assign(r, { roots: 31, way: 1, realm: 3, layer: 1 });
    const a = [...ARTS.values()].find((x) => x.path === 0 && x.grade === 3 && !x.roots)!;
    t.books = [a.id, a.id];
    expect(personView(t, p.id).teachable).toEqual([a.id]); expect(personView(t, r.id).teachable).toEqual([]);
    go(t, { type: "teach", id: p.id, art: a.id }); expect(t.books).toEqual([a.id]); expect(p.arts).toEqual([a.id]); expect(personView(t, p.id).arts.map((x) => x.id)).toContain(a.id);
    expect(() => go(t, { type: "teach", id: p.id, art: a.id })).toThrow("đã có"); expect(() => go(t, { type: "teach", id: r.id, art: a.id })).toThrow("hệ khác");
    // Chưa đủ cảnh giới vẫn nhận được, tới Nguyên Anh mới tu.
    go(t, { type: "teach", id: q.id, art: a.id }); expect(t.books).toEqual([]); expect(personView(t, q.id).waiting).toEqual([a.id]); expect(personView(t, q.id).arts.map((x) => x.id)).not.toContain(a.id);
    expect(() => go(t, { type: "teach", id: q.id, art: a.id })).toThrow("không còn");
    expect(decode(encode(t, startReport(t))).clan).toEqual(t);
  });
  it("Xưởng Ngọc Giản làm viết nhanh gấp đôi; người viết mất thì bỏ dở; lưu lại đủ", () => {
    const { t, p } = sage(), at = t.cells.findIndex((c) => !c); t.cells = t.cells.slice(); t.cells[at] = pack(B.jade, 0, 1); t.runs[at] = 100; go(t, { type: "write", id: p.id, grade: 3 }); writeYear(t, log()); expect(t.writings[0]!.left).toBe(46);
    p.skills = [5, 120]; p.heart = 1; expect(decode(encode(t, startReport(t))).clan).toEqual(t); p.born = -5000; stepYear(t); expect(t.writings).toEqual([]);
  });
});

it("40 chiêu mới chia đều cho mười hệ, truyền được và giữ nguyên khi nạp lại",()=>{
  const batch=[...ARTS.values()].filter(a=>a.id>=201&&a.id<=240);
  expect(new Set(batch.map(a=>a.name)).size).toBe(40);
  for(let path=0;path<10;path++){
    const {t,p}=sage(4);p.way=path;
    const arts=batch.filter(a=>a.path===path);
    expect(arts.map(a=>a.grade)).toEqual([1,2,3,4]);
    t.books=arts.map(a=>a.id);
    for(const a of arts){
      expect(a.cd).toBeGreaterThan(0);
      expect(Object.keys(a.fx).length).toBeGreaterThan(0);
      go(t,{type:"teach",id:p.id,art:a.id});
    }
    const saved=decode(encode(t,startReport(t))).clan.people.find(x=>x.id===p.id)!;
    expect(saved.arts).toEqual(arts.map(a=>a.id));
    expect(makeFighter({name:"A",attrs:Array(7).fill(50),path,realm:p.realm,layer:1,roots:31,arts}).arts).toEqual(saved.arts);
  }
});

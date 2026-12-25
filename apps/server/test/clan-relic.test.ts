import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { newClan, remove, byId } from "../src/clan/clan.js";
import { perform } from "../src/clan/play.js";
import { fighterOf, muster } from "../src/clan/army.js";
import { encode, decode } from "../src/clan/codec.js";
import { startReport } from "../src/clan/report.js";
import { blessing, initialRelics, type RelicAction } from "../src/clan/relic.js";

function village() {
  const t = newClan(7), adults = t.people.filter(x => t.year - x.born >= 15), p = adults[0]!, q = adults[1]!;
  const s = { name: "Thử", clan: t, report: startReport(t), version: 1, lastYearAt: 0 };
  const use = (op: RelicAction["op"], code = 0, id = p.id, level = t.relics[code]!) =>
    perform(s, { type: "relic", id, op, code, level, owner: t.owners[code]! });
  return { t, p, q, use };
}

test("Bảo vật chỉ có một chủ, chuyển đi mất thưởng, tháo hoặc rời làng trả về kho", () => {
  const { t,p,q,use } = village(), before = fighterOf(t,p,muster(t));
  use("bind");
  expect(fighterOf(t,p,muster(t)).def).toBeGreaterThan(before.def);
  use("bind",0,q.id);
  expect(fighterOf(t,p,muster(t))).toEqual(before);
  expect(() => use("release")).toThrow();
  expect(t.owners[0]).toBe(q.id);
  use("release",0,q.id);
  expect(t.owners[0]).toBe(0);
  use("bind");
  remove(t,new Set([p.id]),byId(t));
  expect(t.owners[0]).toBe(0);
  expect(t.relics[0]).toBe(1);
});

test("Mở và đổi món tự cất món cũ, lưu cả cấp sao, linh phách và chủ", () => {
  const { t,p,use } = village(), silver = t.silver;
  use("bind");
  t.essence = 13;
  use("upgrade",2); use("bind",2); use("upgrade",2);
  expect(t.silver).toBe(silver - 15000);
  const copy = decode(encode(t,startReport(t))).clan;
  expect(copy.essence).toBe(1);
  expect(copy.owners.slice(0,3)).toEqual([0,0,p.id]);
  expect(copy.relics[2]).toBe(2);
  expect(blessing(2,2,{realm:1,way:2}).atk).toBe(blessing(2,2,{realm:1,way:3}).atk+4);
});

test("Không trừ tài nguyên khi thiếu, lệnh cũ hoặc đã đủ năm sao", () => {
  const { t,p,use } = village(), silver = t.silver;
  expect(() => use("upgrade")).toThrow();
  expect(() => use("bind",1)).toThrow();
  expect(t.silver).toBe(silver);
  t.silver = 100000; t.essence = 100;
  for(let i = 1; i < 5; i++) use("upgrade");
  expect(() => use("upgrade")).toThrow();
  expect(() => use("upgrade",0,p.id,4)).toThrow();
  expect([t.silver,t.essence]).toEqual([30000,44]);
  p.born = t.year - 8;
  expect(() => use("bind")).toThrow();
});

test("Làng cũ mở sẵn Thái Cực Ngọc", () => {
  const raw = readFileSync(new URL("./fixtures/bo-lac-ban-1.b64", import.meta.url), "utf8");
  const t = decode(Buffer.from(raw,"base64")).clan;
  expect(t.relics).toEqual(initialRelics());
  expect(t.owners.every(id => !id)).toBe(true);
});

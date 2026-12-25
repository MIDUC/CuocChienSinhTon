import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { newClan, remove, byId } from "../src/clan/clan.js";
import { perform } from "../src/clan/play.js";
import { fighterOf, muster } from "../src/clan/army.js";
import { encode, decode } from "../src/clan/codec.js";
import { startReport } from "../src/clan/report.js";
import { starter, type GearAction } from "../src/clan/gear.js";

function village() {
  const t = newClan(7), p = t.people.find(x => t.year - x.born >= 15)!;
  const s = { name: "Thử", clan: t, report: startReport(t), version: 1, lastYearAt: 0 };
  const use = (op: GearAction["op"], code: number) => perform(s, { type: "gear", id: p.id, op, code });
  return { t, p, use };
}

test("Đổi phẩm trả đồ cũ, trừ đúng bạc và không nhân đôi đồ khi tải lại", () => {
  const { t, p, use } = village(), silver = t.silver;
  use("equip", 1);
  use("forge", 1); use("forge", 1); use("forge", 2); use("equip", 2);
  expect(t.silver).toBe(silver - 18000);
  expect(t.gear.slice(0,2)).toEqual([1,0]);
  const copy = decode(encode(t,startReport(t))).clan;
  expect(copy.worn.get(p.id)?.[0]).toBe(2);
  expect(copy.gear).toEqual(t.gear);
  use("remove",2);
  expect(t.worn.size).toBe(0);
  expect(t.gear.slice(0,2)).toEqual([1,1]);
});

test("Cộng chỉ số vào chiến binh và thu hồi khi rời làng", () => {
  const { t, p, use } = village(), before = fighterOf(t,p,muster(t));
  for (const code of [1,3,5]) use("equip",code);
  const after = fighterOf(t,p,muster(t));
  for (const stat of ["atk","def","hp"] as const) expect(after[stat]).toBeGreaterThan(before[stat]);
  remove(t,new Set([p.id]),byId(t));
  expect(t.worn.size).toBe(0);
  expect(t.gear).toEqual(starter());
});

test("Không mất bạc hoặc đồ khi thao tác sai", () => {
  const { t, p, use } = village(), silver = t.silver;
  expect(() => use("forge",2)).toThrow();
  expect(() => use("equip",19)).toThrow();
  expect(() => use("equip",2)).toThrow();
  expect(() => use("remove",1)).toThrow();
  p.born = t.year - 8;
  expect(() => use("equip",1)).toThrow();
  expect(t.silver).toBe(silver);
  expect(t.gear).toEqual(starter());
});

test("Làng cũ có đồ khởi đầu", () => {
  const raw = readFileSync(new URL("./fixtures/bo-lac-ban-1.b64", import.meta.url), "utf8");
  const t = decode(Buffer.from(raw,"base64")).clan;
  expect(t.gear).toEqual(starter());
  expect(t.worn.size).toBe(0);
});

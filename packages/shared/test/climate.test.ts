import { expect, it } from "vitest";
import { tileFit } from "../src/index.js";
import sim from "../../../config/sim.json";

const fit = (code: string, genes: string[] = [], season = 0, cold = 0) =>
  tileFit({ heat: 0, cold, tox: 0, adapt: new Set(genes), swim: false }, sim.terrains.find(t => t.code === code)!, season);

it("cùng đầu vào cho cùng độ hợp, mùa hạ nóng thêm một bậc", () => {
  expect(fit("SA_MAC")).toEqual({hpLoss:400, needPct:100});
  expect(fit("SA_MAC")).toEqual(fit("SA_MAC"));
  expect(fit("SA_MAC", ["TN002","TN043"], 1)).toEqual({hpLoss:300, needPct:90});
  expect(fit("BANG_GIA", [], 3).hpLoss).toBe(1000);
});
it("tách phạt riêng khỏi nhiệt, bỏ phạt đúng gene", () => {
  expect(fit("BIEN_SAU", [], 0, 200).hpLoss).toBe(300);
  expect(fit("BIEN_SAU", ["TN007"], 0, 200).hpLoss).toBe(0);
  expect(fit("NUI_CAO", ["TN038"]).hpLoss).toBe(400);
  expect(fit("NUI_CAO").hpLoss).toBe(450);
  expect(fit("DAT_DOC").hpLoss).toBe(300);
  expect(fit("DAT_DOC", ["TN017"]).hpLoss).toBe(100);
  expect(fit("NUI_LUA").hpLoss).toBe(700);
  expect(fit("NUI_LUA", ["BD014"]).hpLoss).toBe(600);
});

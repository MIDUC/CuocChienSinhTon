import { expect, it } from "vitest";
import { inventory } from "../src/forge.js";
import { itemArt } from "../src/item-art.js";
import type { Snapshot } from "../src/api.js";
import crafting from "../../../config/crafting.json";

it("mỗi loại vật liệu sinh học có một hình riêng", () => {
  const images = crafting.materials.map(m => itemArt(m.code));
  expect(new Set(images).size).toBe(images.length);
  expect(images).not.toContain(itemArt("UNKNOWN"));
  expect(itemArt("constructor")).toBe(itemArt("UNKNOWN"));
});

it("mỗi chồng có một ô, tên an toàn và số lượng đầy đủ", () => {
  const html = inventory({ inventory: [
    {code: "FOOD", name: "Khẩu phần", qty: 12500},
    {code: "GENE:HT001", name: "<mẫu>", qty: 1},
  ], materialsPerYear: {} } as Snapshot);
  expect(html.match(/class="bag-cell"/g)).toHaveLength(2);
  expect(html.match(/<svg/g)).toHaveLength(2);
  expect(html).toContain("×12.500");
  expect(html).toContain("&lt;mẫu&gt;");
  expect(html).toContain("Dùng ngay · 1");
  expect(html).toContain("Mẫu gene · 1");
});

/** In ví dụ chỉ số và lực chiến: người thường so với người tu, căn cốt khác nhau. Chạy: npx tsx src/vi-du-luc-chien.ts */
import { makeFighter, power } from "./clan/fighters.js";
import { PATHS } from "./clan/catalog.js";
const kiem = PATHS.indexOf("Kiếm");
const rows: [string, number, number, number, number][] = [["Người thường", 50, -1, 0, 0], ["Luyện Khí 1", 50, kiem, 1, 1], ["Luyện Khí 5", 50, kiem, 1, 5], ["Luyện Khí 10", 50, kiem, 1, 10], ["Trúc Cơ 1", 50, kiem, 2, 1], ["Trúc Cơ 10", 50, kiem, 2, 10], ["Kim Đan 1", 50, kiem, 3, 1], ["LK10 căn cốt 30", 30, kiem, 1, 10], ["LK10 căn cốt 70", 70, kiem, 1, 10], ["TC10 căn cốt 30", 30, kiem, 2, 10], ["TC10 căn cốt 70", 70, kiem, 2, 10]];
console.log("Ai | Máu | Công | Thủ | Né | Chính xác | Tốc độ | Lực chiến");
for (const [name, bone, path, realm, layer] of rows) {
  const f = makeFighter({ name, attrs: [bone, 50, 50, 50, 50, 50, 50], path, realm, layer, roots: 0, arts: [], bone: true });
  console.log([name, f.hp, f.atk, f.def, f.eva, f.acc, f.haste, power(f)].join(" | "));
}

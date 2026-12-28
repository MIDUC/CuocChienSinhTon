/**
 * `pnpm xem-manh` — xuất design/hinh-anh/xem-manh.html: trang xem mảnh ghép (T34) chạy thẳng bằng trình duyệt, không cần máy chủ.
 * Chọn khung + gene (hoặc ép từng slot), xem con ghép bằng hình tạm, bật hoạt ảnh idle/đi/đánh/trúng đòn,
 * ghép 100 tổ hợp ngẫu nhiên, và kéo pivot trên ảnh mảnh thật để lấy dòng part.json.
 * Bộ chọn hình là đúng resolveParts của packages/shared (dịch TS → JS khi xuất), nên trang và game luôn khớp.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { COLOR_PALETTE } from "../packages/shared/src/visual.js";

const root = join(import.meta.dirname, "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const lib = ts.transpileModule(read("packages/shared/src/parts.ts"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const genes = (JSON.parse(read("config/genes.json")) as { code: string; name: string; rarity: string; tier: number; line: string; role: string }[])
  .map(({ code, name, rarity, tier, line, role }) => ({ code, name, rarity, tier, line, role }));
const data = {
  parts: JSON.parse(read("config/parts.json")),
  chassis: JSON.parse(read("config/chassis.json")),
  elements: JSON.parse(read("config/elements.json")),
  genes,
  palette: COLOR_PALETTE,
};
const json = JSON.stringify(data).replaceAll("<", "\\u003c");
const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><title>Xem mảnh ghép — quái lắp ghép (T34)</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{font:14px system-ui,sans-serif;margin:0;background:#f4f1ea;color:#222}
header{padding:10px 16px;background:#2f4f4f;color:#fff}header small{opacity:.8}
main{display:grid;grid-template-columns:320px 1fr 380px;gap:12px;padding:12px}
section{background:#fff;border-radius:8px;padding:10px;box-shadow:0 1px 3px #0002}
select,input[type=text],input[type=number]{width:100%;box-sizing:border-box;margin:2px 0 8px}
#genes{max-height:52vh;overflow:auto;border:1px solid #ddd;padding:4px}
.g{display:block;padding:1px 2px}.g.on{background:#fff3c4}.g small{color:#888}
#manual label{display:block;font-size:12px}
#stage{display:flex;justify-content:center;background:linear-gradient(#e9f2f7,#f4f1ea);border-radius:8px}
button{margin:2px;padding:4px 10px}
table{border-collapse:collapse;width:100%}th{text-align:left;vertical-align:top;width:90px;color:#555;font-weight:600}td,th{padding:3px;border-bottom:1px solid #eee}
.el{color:#fff;padding:0 4px;border-radius:3px;font-weight:600;text-shadow:0 0 2px #000}
.key{font:11px monospace;color:#777;word-break:break-all}
#grid{display:flex;flex-wrap:wrap;gap:6px}#grid>p{width:100%}.card{background:#fff;border-radius:6px;text-align:center;width:150px}.card small{display:block;font-size:10px;color:#666}
#pv{max-width:100%;border:1px dashed #aaa;background:repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/16px 16px;touch-action:none}
textarea{width:100%;height:60px;font:11px monospace}
</style></head><body>
<header><b>Xem mảnh ghép</b> · 1 khung + 6 slot + màu, chọn bằng resolveParts <small>(hình tạm bằng SVG cho tới khi có ảnh mảnh thật trong design/hinh-anh/manh/)</small></header>
<main>
<section>
<label>Dáng cơ thể (khung)<select id="plan"></select></label>
<label>Màu chính<select id="color"></select></label>
<label><input type="checkbox" id="undead"> Thú Tử Địa (mở mảnh xương, đầu sọ)</label>
<label>Gene (lọc)<input type="text" id="filter" placeholder="vd: cánh, sừng, đuôi, phun"></label>
<div id="genes"></div>
<button id="clear">Bỏ hết gene</button>
<details><summary>Ép từng slot (bỏ qua gene)</summary><div id="manual"></div></details>
</section>
<section>
<div id="stage"></div>
<div><button data-anim="idle">Đứng yên</button><button data-anim="walk">Đi</button><button data-anim="attack">Đánh</button><button data-anim="hurt">Trúng đòn</button></div>
<h3>Ghép 100 tổ hợp</h3>
<label>Seed <input type="number" id="seed" value="34" style="width:90px"></label> <button id="gridbtn">Ghép 100 con ngẫu nhiên</button>
<div id="grid"></div>
</section>
<section>
<div id="info"></div>
<h3>Kéo pivot (ảnh mảnh thật)</h3>
<p><small>Nạp một đoạn PNG (vd upper-line.png), kéo chấm đỏ = tâm xoay, chấm xanh = chỗ gắn đoạn con, chép dòng dưới vào part.json.</small></p>
<label>Tên đoạn <input type="text" id="pvname" value="upper"></label>
<input type="file" id="pvfile" accept="image/png">
<canvas id="pv" width="300" height="120"></canvas>
<textarea id="pvout" readonly></textarea>
</section>
</main>
<script>window.DATA=${json};</script>
<script>window.PartsLib=(function(){var exports={};${lib}\nreturn exports;})();</script>
<script>${read("tools/xem-manh-app.js")}</script>
</body></html>
`;
writeFileSync(join(root, "design/hinh-anh/xem-manh.html"), html);
console.log(`Đã xuất design/hinh-anh/xem-manh.html (${Math.round(html.length / 1024)} KB).`);

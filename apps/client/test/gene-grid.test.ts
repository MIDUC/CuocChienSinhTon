import { expect, it } from "vitest";
import genes from "../../../config/genes.json";
import { geneArt, geneList, genePicker } from "../src/gene-grid.js";

it("mọi gene có hình và dùng đúng màu, đúng nhóm", () => {
  for (const {code} of genes) {
    const icon = geneArt(code);
    expect(icon).toContain("<svg");
    expect(icon).not.toMatch(/NaN|undefined|<image|<filter/);
  }
  expect(geneArt("NH002")).not.toBe(geneArt("NH003"));
  expect(geneArt("CB005")).not.toBe(geneArt("CB006"));
  expect(new Set(["HT001","CB001","CB002","CB003","TA001"].map(geneArt)).size).toBe(5);
});

it("giữ trạng thái ẩn, phong ấn và hiệu lực trên ô", () => {
  const html = geneList(["CB001","CB002","CB003"].map((code,i) => ({
    code, active: i === 0, hidden: i === 1, name: code, rarity: "Thường", tier: 1, description: "",
  })), "CB001");
  expect(html).toContain("Đã khóa · Biểu hiện");
  expect(html).toContain("Ẩn");
  expect(html).toContain("Chưa hiệu lực");
});

it("chọn mẫu tiêm giữ tiền tố trong kho, công trình chỉ nhận mã gene", () => {
  const sample = genePicker("code", [{code:"GENE:CB003",qty:5}]);
  const building = genePicker("gene", [{code:"CB003"}]);
  expect(sample).toContain('name="code" value="GENE:CB003"');
  expect(sample).toContain("×5");
  expect(building).toContain('name="gene" value="CB003"');
  for (const html of [sample, building]) expect(html).toContain(geneArt("CB003"));
});

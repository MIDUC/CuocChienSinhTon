import { describe, expect, it } from "vitest";
import { composeVisual, effectiveGenes, gene, validateVisual, type VisualDef } from "@gameque/shared";
import visualsJson from "../../../config/visuals.json";
import { config } from "../../server/src/config.js";
import { buildRig } from "../src/render/rig.js";
import { stickmanSvg } from "../src/render/svg.js";
import { SPECIMENS } from "../src/specimens.js";
import { anatomicalWidths } from "../src/render/anatomy.js";

const visuals = new Map((visualsJson as VisualDef[]).map((v) => [v.code, v]));
const composed = (codes: string[], curve = 0) => composeVisual(effectiveGenes(config, codes.map((code) => ({ code, tier: 1, hidden: false })))
  .map((g) => ({ code: g.code, rarity: gene(config, g.code).rarity })), visuals, [curve, 100, 100, 0]);

describe("giải phẫu của loài lai", () => {
  it("cỡ toàn thân kéo đồng bộ đầu, xương và nét, không chỉ kéo các phụ kiện",()=>{
    const base=buildRig(composed(["HT039"]),"#666666"),tall=buildRig(composed(["HT039","HT005"]),"#666666");
    expect(tall.j.head[1]/base.j.head[1]).toBeCloseTo(tall.scale);
    expect(tall.headR/base.headR).toBeCloseTo(tall.scale);
    expect(tall.width/base.width).toBeCloseTo(tall.scale);
    const asymmetric=buildRig(composed(["HT039","NH047"]),"#666666");
    const length=(a:number[],b:number[])=>Math.hypot(a[0]!-b[0]!,a[1]!-b[1]!);
    expect(length(asymmetric.j.handL,asymmetric.j.shoulderL)).toBeGreaterThan(length(asymmetric.j.handR,asymmetric.j.shoulderR)*1.3);
  });
  it("mọi gene hiển thị có mẫu hợp lệ và không để sinh ra SVG lỗi",()=>{
    for(const g of config.genes.values()){
      if(g.kind==="Vô hình"||["CB001","CB002","CB003"].includes(g.code))continue;
      expect(visuals.has(g.code),g.code).toBe(true);expect(validateVisual(visuals.get(g.code)!)).toEqual([]);
      const v=composeVisual([{code:g.code,rarity:g.rarity}],visuals);
      const svg=stickmanSvg(v,{palette:{line:"#6d866b"},style:"phac"});
      expect(svg,g.code).not.toMatch(/NaN|Infinity|undefined/);
    }
  });
  it("mỗi dạng cánh chỉ có một đôi, gene nâng cấp thay đôi gốc", () => {
    for (const [codes, kind] of [
      [["CB004"], "bat"], [["CB005"], "feather"], [["CB006"], "dragon"], [["CB007"], "insect"], [["CB005", "HY010"], "fallen"], [["CB006", "HY004"], "dragon"],
    ] as const) {
      const v = composed(["HT039", ...codes]);
      expect(v.wingKind).toBe(kind);
      expect(new Set(v.parts.filter((p) => p.anchor === "wingBase").map((p) => p.gene)).size).toBe(1);
      const svg = stickmanSvg(v, { palette: { line: "#719468" }, style: "phac" });
      expect(svg.match(/data-wing-kind=/g)).toHaveLength(2);
      expect(svg).toContain('data-wing-side="far"');
      expect(svg).toContain('data-wing-side="near"');
    }
  });
  it("cánh côn trùng và nhện bám ngực giữa hai cặp chân trước, tách khỏi bụng", () => {
    for (const body of ["HT051","HT055"]) for (const wing of ["CB004","CB005","CB006","CB007"]) {
      for (const action of ["rest","fight"] as const) for (const size of [[],["HT005"]]) {
        const v=composed([body,"HT058",wing,...size]);
        const {j,legs,scale}=buildRig(v,"#537758",action);
        const [front,middle]=legs;
        expect(j.wingBase[0]).toBeCloseTo((front![0]![0]+middle![0]![0])/2);
        expect(j.wingBase[1]).toBeCloseTo(front![0]![1]-4*scale);
        expect(j.wingBase[0]).toBeGreaterThan(j.back[0]);
      }
    }
    const hybrid=buildRig(composed(["HT055","HT056","CB007"]),"#537758");
    expect(hybrid.j.wingBase[1]).toBeLessThan(hybrid.legs[0]![0]![1]);
  });
  it("26 tổ hợp mẫu đều dùng gene có hiệu lực và dựng được trong ngân sách hình", () => {
    expect(SPECIMENS.length).toBe(26);
    for (const specimen of SPECIMENS) {
      const codes = ["HT001", "CB001", "CB002", "CB003", ...specimen.codes];
      const active = effectiveGenes(config, codes.map((code) => ({ code, tier: 1, hidden: false }))).map((g) => g.code);
      expect(active, specimen.name).toEqual(expect.arrayContaining(specimen.codes));
      const svg = stickmanSvg(composed(codes), { palette: { line: "#6d866b" }, portrait: true, style: "phac" });
      expect(svg, specimen.name).not.toMatch(/NaN|Infinity|undefined/);
      expect((svg.match(/<path /g) ?? []).length, specimen.name).toBeLessThan(800);
      const box = svg.match(/viewBox="([^"]+)"/)![1]!.split(" ").map(Number);
      expect(box[2]).toBeGreaterThan(0); expect(box[3]).toBeGreaterThan(0);
    }
  });
  it("thân quái có khối riêng; đá, pha lê và gỗ nối vật liệu từ thân lên đầu", () => {
    const human = composed(["HT039"]), beast = composed(["HT038", "HT057"]);
    const a = buildRig(human, "#6d866b"), b = buildRig(beast, "#6d866b");
    expect(Math.max(...anatomicalWidths(beast, b, [b.j.pelvis, b.j.back, b.j.chest], 3))).toBeGreaterThan(Math.max(...anatomicalWidths(human, a, [a.j.pelvis, a.j.back, a.j.chest], 3)));
    for (const [code, material] of [["BD011", "rock"], ["BD015", "crystal"], ["BD016", "metal"], ["BD017", "wood"]]) {
      const v = composed(["HT039", code!]);
      const svg = stickmanSvg(v, { palette: { line: "#6d866b" }, style: "phac" });
      expect(svg).toContain(`data-material-head="${material}"`);
      expect(svg).toContain(`data-material="${material}"`);
    }
  });
  it("cánh nằm sau ngực thân người, kể cả nhân mã và mọi dáng ghép", () => {
    for (const body of ["HT039", "HT052", "HT038", "HT051", "HT055", "HT053", "HT054", "CB014"]) {
      for (const curve of [0, 25]) {
        const v = composed([body, "CB001", "HT056", "CB004"], curve);
        const rig = buildRig(v, "#716a52");
        expect(v.parts.find((p) => p.gene === "CB004")!.anchor).toBe("wingBase");
        expect(Math.hypot(rig.j.wingBase[0] - rig.j.chest[0], rig.j.wingBase[1] - rig.j.chest[1])).toBeLessThan(9);
        expect(rig.j.wingBase[1]).toBeLessThan(rig.j.pelvis[1]);
      }
    }
  });
  it("bốn chân có cánh ở vai trên lưng, không ở hông sau", () => {
    const rig = buildRig(composed(["HT038", "CB004"]), "#716a52");
    expect(rig.j.wingBase[0]).toBeGreaterThan(rig.j.pelvis[0]);
    expect(rig.j.wingBase[1]).toBeLessThan(rig.j.chest[1]);
  });
  it("đầu chim chỉ có một bộ mỏ; nanh đặt ở đầu mõm thú, không ở má", () => {
    const bird = composed(["HT039", "HT059", "CB028"]);
    expect(bird.parts.some((p) => p.gene === "CB028")).toBe(false);
    expect(bird.face.mouth).toBe("none");
    const beast = buildRig(composed(["HT039", "HT057", "CB023"]), "#716a52");
    expect(beast.j.mouth[0] - beast.j.head[0]).toBeGreaterThan(beast.headR);
  });
  it("mỗi kiểu đầu sở hữu miệng riêng, hàm khỏe không tự sinh nanh hoặc miệng thứ hai", () => {
    for (const head of ["HT057", "HT058", "HT059", "HT060"]) {
      const v = composed(["HT039", head, "CB026"]);
      expect(v.face.mouth).toBe("none");
      expect(v.parts.some((p) => p.gene === "CB026")).toBe(false);
    }
  });
  it("ngân sách bộ phận giữ gene ưu tiên cao khi tổ hợp quá nhiều chi tiết", () => {
    const input = Array.from({ length: 12 }, (_, n) => ({ code: `ZZ${String(n).padStart(3, "0")}`, rarity: n === 11 ? "Huyền thoại" : "Thường" }));
    const definitions = new Map(input.map((g) => [g.code, { code: g.code, parts: [{
      id: "chi_tiet", anchor: "head" as const, layer: "head" as const,
      shapes: Array.from({ length: 12 }, () => ({ t: "circle" as const, c: [0, 0] as [number, number], r: 1 })),
    }] }]));
    const v = composeVisual(input, definitions);
    expect(v.parts.reduce((n, p) => n + p.shapes.length, 0)).toBeLessThanOrEqual(80);
    expect(v.parts.some((p) => p.gene === "ZZ011")).toBe(true);
  });
  it("mọi gene bộ phận đã có mẫu hình hợp lệ hoặc thuộc bộ xương chuẩn", () => {
    const builtIn = new Set(["CB001", "CB002", "CB003"]);
    for (const g of config.genes.values()) {
      if (g.kind !== "Bộ phận" || builtIn.has(g.code)) continue;
      expect(visuals.has(g.code), g.code).toBe(true);
      expect(validateVisual(visuals.get(g.code)!)).toEqual([]);
    }
  });
  it("nét phác không dùng mặt bóng, cùng bộ gene cho cùng hình", () => {
    const v = composed(["HT052", "CB004", "CB001"]);
    const options = { palette: { line: "#716a52" }, style: "phac" as const, size: 250 };
    const svg = stickmanSvg(v, options);
    expect(svg).toBe(stickmanSvg(v, options));
    expect(svg).not.toContain('fill="url(#s-head)"');
    expect(svg).not.toMatch(/NaN|Infinity/);
  });
  it("rồng thay toàn bộ đường bao sọ-mõm-hàm, không dùng đầu tròn ghép mỏ", () => {
    const dragon = composed(["HT038", "HT060", "CB006", "CB016"]);
    expect(dragon.headKind).toBe("dragon");
    const svg = stickmanSvg(dragon, { palette: { line: "#4e7055" }, style: "phac" });
    expect(svg.match(/data-head-silhouette="dragon"/g)).toHaveLength(1);
    expect(svg).toContain('data-head-kind="dragon"');
    const reptile = composed(["HT038", "HT060"]);
    expect(reptile.headKind).toBe("reptile");
    const rig = buildRig(dragon, "#4e7055");
    expect(rig.j.head[0]).toBeGreaterThan(rig.j.neck[0]);
    expect(rig.thick.body).toBeGreaterThan(1);
  });
});

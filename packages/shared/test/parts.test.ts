import { describe, expect, it } from "vitest";
import stats from "../../../config/stats.json";
import genes from "../../../config/genes.json";
import sim from "../../../config/sim.json";
import parts from "../../../config/parts.json";
import chassis from "../../../config/chassis.json";
import elements from "../../../config/elements.json";
import {
  Rng, buildConfig, effectiveGenes, makePartsContext, partsKey, resolveParts,
  type ChassisConfig, type ElementConfig, type GeneDef, type GeneRef, type PartDef, type ResolvedParts, type SimConfig, type StatDef,
} from "../src/index.js";

const cfg = buildConfig(stats as StatDef[], genes as unknown as GeneDef[], sim as SimConfig);
const ctx = makePartsContext(parts as unknown as PartDef[], chassis as unknown as ChassisConfig, elements as unknown as ElementConfig, cfg.genes.values());
const BASE = ["HT001", "CB001", "CB002", "CB003", "DC001", "TC001", "PT001", "TA001", "SS003", "MD001", "TT001", "PP001", "LD001"];
const code = (name: string) => [...cfg.genes.values()].find((g) => g.name === name)!.code;
const R = (names: string[], plan = "HT039", color = "NH003", opts = {}) =>
  resolveParts([...BASE, plan, color, ...names.map(code)], ctx, opts);
const def = (id: string) => ctx.byId.get(id)!;
const famOf = (r: ResolvedParts, slot: "fore" | "hind") => {
  const p = (chassis as unknown as ChassisConfig).plans.find((x) => x.plan === r.plan)!;
  return slot === "fore" && r.upperHuman ? "bi" : p[slot];
};

/** Mọi mảnh trong kết quả phải đúng slot, đúng họ khung và không thuộc cặp cấm. */
function checkValid(r: ResolvedParts) {
  const main = { K1: "bi", K2: "quad", K2N: "quad", K3: "arth", K4: "serp", K5: "amor" }[r.chassis];
  const ok = (id: string, slot: string, fam: string | null) => {
    const p = def(id);
    expect(p, id).toBeDefined();
    expect(p.slot, id).toBe(slot);
    expect(p.families === "all" || p.families.includes(fam as never), `${id} trên ${r.chassis}`).toBe(true);
    if (p.only.length) expect(p.only).toContain(r.chassis);
  };
  ok(r.torso.id, "torso", main);
  for (const h of r.heads) {
    ok(h.id, "head", main);
    const groups = h.extras.map((x) => def(x.id).layer);
    expect(new Set(groups).size, "mỗi nhóm phụ kiện 1 cái").toBe(groups.length);
    expect(h.extras.length).toBeLessThanOrEqual(4);
    for (const x of h.extras) expect(def(x.id).excludes).not.toContain(h.id);
  }
  if (r.fore) ok(r.fore.id, "fore", famOf(r, "fore"));
  if (r.hind) ok(r.hind.id, "hind", famOf(r, "hind"));
  if (r.tail) ok(r.tail.id, "tail", main);
  if (r.back.shell) expect(def(r.back.shell.id).layer).toBe("shell");
  if (r.back.wings) expect(def(r.back.wings.id).layer).toBe("wing");
  if (r.fore?.id === "fore_wingarm") expect(r.back.wings).toBeNull();
  if (r.chassis === "K5") { expect(r.back.shell?.id).not.toBe("back_shell"); expect(r.tail).toBeNull(); }
  if (r.variant === "blob") expect(r.back.wings).toBeNull();
  expect(r.elements.length).toBeLessThanOrEqual(3);
}

describe("resolveParts — chọn hình lắp ghép (T34)", () => {
  it("con mặc định: K1, da trơn, đầu người, tay chân trơn, không đuôi", () => {
    const r = R([]);
    expect(r.chassis).toBe("K1");
    expect(r.torso.id).toBe("torso_skin");
    expect(r.heads.map((h) => h.id)).toEqual(["head_humanoid"]);
    expect(r.fore?.id).toBe("fore_plain");
    expect(r.hind?.id).toBe("hind_plain");
    expect(r.tail).toBeNull();
    expect(r.limbs).toEqual({ fore: 2, hind: 2 });
    expect(r.size).toBe("M");
  });

  it("mặc định theo khung: K2 đầu thú + đuôi ngắn, K3 kitin + chân đốt + bụng, K4 đầu rắn + chóp đuôi, K5 nhớt + xúc tu", () => {
    const k2 = R([], "HT038");
    expect([k2.chassis, k2.heads[0]!.id, k2.tail?.id, k2.hind?.id]).toEqual(["K2", "head_beast", "tail_short", "hind_plain"]);
    const k3 = R([], "HT051");
    expect([k3.chassis, k3.torso.id, k3.heads[0]!.id, k3.hind?.id, k3.tail?.id, k3.limbs.hind]).toEqual(["K3", "torso_chitin", "head_insect", "hind_arth", "tail_abdomen", 6]);
    expect(R([], "HT055").limbs.hind).toBe(8);
    const k4 = R([], "CB014");
    expect([k4.chassis, k4.heads[0]!.id, k4.tail?.id, k4.hind]).toEqual(["K4", "head_snake", "tail_snake", null]);
    const k5 = R([], "HT054");
    expect([k5.chassis, k5.variant, k5.torso.id, k5.fore?.id, k5.limbs.fore, k5.neck]).toEqual(["K5", "octopus", "torso_slime", "fore_tentacle", 8, null]);
  });

  it("gene hiếm hơn thắng slot, gene thua vẫn được ghi là không hiện", () => {
    const r = R(["Lông dày", "Vảy rồng"]);
    expect(r.torso.id).toBe("torso_scale");
    expect(r.torso.gene).toBe(code("Vảy rồng"));
    expect(r.unshown).toContain(code("Lông dày"));
  });

  it("mảnh 2 gene ưu tiên hơn mảnh 1 gene cùng slot (Tay đá = Da đá + Thân vạm vỡ)", () => {
    const r = R(["Da đá", "Thân vạm vỡ", "Vuốt liềm"]);
    expect(r.fore?.id).toBe("fore_golem");
    expect(r.scaleX).toBeCloseTo(1.15);
  });

  it("chi phải đúng họ khung: Vuốt liềm là vuốt trên K1, lưỡi hái trên K3; Móng guốc ẩn trên K3", () => {
    expect(R(["Vuốt liềm"]).fore?.id).toBe("fore_claw");
    expect(R(["Vuốt liềm"], "HT051").fore?.id).toBe("fore_mantis");
    const k3 = R(["Móng guốc"], "HT051");
    expect(k3.hind?.id).toBe("hind_arth");
    expect(k3.unshown).toContain(code("Móng guốc"));
  });

  it("cánh liền tay để trống lớp Lưng-cánh nhưng vẫn giữ lớp vỏ", () => {
    const r = R(["Cánh màng", "Lượn bằng màng da", "Mai rùa"]);
    expect(r.fore?.id).toBe("fore_wingarm");
    expect(r.back.wings).toBeNull();
    expect(r.back.shell?.id).toBe("back_shell");
  });

  it("Lưng tách 2 lớp: mai và cánh vẽ cùng lúc", () => {
    const r = R(["Mai rùa", "Cánh côn trùng", "Gai lưng"]);
    expect(r.back.wings?.id).toBe("back_wing_insect");
    expect(["back_shell", "back_spikes"]).toContain(r.back.shell?.id);
  });

  it("cấm ghép: mai trên K5, cánh trên giọt nhớt; cánh được trên bạch tuộc", () => {
    const blob = R(["Mai rùa", "Cánh lông"], "HT053");
    expect(blob.back.shell).toBeNull();
    expect(blob.back.wings).toBeNull();
    expect(R(["Cánh lông"], "HT054").back.wings?.id).toBe("back_wing_feather");
  });

  it("mảnh Tử Địa chỉ mở cho Thú Tử Địa", () => {
    expect(R([]).torso.id).toBe("torso_skin");
    const u = R([], "HT039", "NH010", { undead: true });
    expect([u.torso.id, u.heads[0]!.id, u.fore?.id]).toEqual(["torso_bone", "head_skull", "fore_bone"]);
  });

  it("phụ kiện đầu: mỗi nhóm 1 cái, gene hiếm hơn thắng trong nhóm; Mũ nấm không đi với Đầu nấm", () => {
    const r = R(["Sừng xoắn", "Gạc nai", "Tai dơi", "Nanh kiếm", "Mắt thứ ba"]);
    const ex = r.heads[0]!.extras.map((x) => x.id);
    expect(ex).toEqual(["hx_horn", "hx_ear", "hx_fang", "hx_eye3"]);
    expect(r.heads[0]!.extras[0]!.tier).toBe(3);
    const m = R(["Bào tử nấm"]);
    expect(m.heads[0]!.id).toBe("head_mushroom");
    expect(m.heads[0]!.extras.map((x) => x.id)).not.toContain("hx_mushcap");
  });

  it("con ví dụ mục 11.6: nhân mã 2 đầu lửa + nước, tai nhọn, sừng, nanh, bờm, mai + cánh, đuôi dài", () => {
    const r = R(["Thân hai đầu", "Phun lửa", "Phun nước áp lực", "Tai lớn", "Sừng nhỏ", "Nanh nhọn", "Bờm", "Mai rùa", "Cánh màng", "Đuôi dài"], "HT052");
    expect(r.chassis).toBe("K2N");
    expect(r.heads.length).toBe(2);
    expect(r.heads[0]!).toMatchObject({ id: "head_reptile", element: "fire", scalePct: 100 });
    expect(r.heads[1]!).toMatchObject({ id: "head_humanoid", element: "water", scalePct: 95 });
    for (const h of r.heads) expect(h.extras.map((x) => x.id)).toEqual(["hx_horn", "hx_ear", "hx_fang"]);
    expect(r.neck?.mane?.id).toBe("hx_mane");
    expect(r.back.shell?.id).toBe("back_shell");
    expect(r.back.wings?.id).toBe("back_wing_membrane");
    expect(r.tail?.id).toBe("tail_long");
    expect(r.fore?.id).toBe("fore_plain"); // tay người trên thân trên
    expect(r.elements).toEqual(["fire", "water"]);
    checkValid(r);
  });

  it("số đầu theo dòng gene, giới hạn theo khung; đầu phụ ít phụ kiện hơn khi nhiều đầu", () => {
    expect(R(["Ba đầu"]).heads.length).toBe(3);
    expect(R(["Năm đầu"]).heads.length).toBe(5);
    expect(R(["Năm đầu"], "HT051").heads.length).toBe(2); // K3 tối đa 2
    const nine = R(["Chín đầu", "Sừng nhỏ", "Tai lớn", "Nanh nhọn"], "HT038");
    expect(nine.heads.length).toBe(9);
    expect(nine.heads[0]!.extras.length).toBe(3);
    expect(nine.heads[1]!.extras.map((x) => x.id)).toEqual(["hx_horn"]);
    expect(nine.heads[1]!.scalePct).toBe(65);
    const five = R(["Năm đầu", "Sừng nhỏ", "Tai dơi", "Nanh kiếm"]);
    expect(five.heads[2]!.extras.length).toBe(2);
  });

  it("độ dài cổ: gene cổ cộng đốt, nhiều đầu cộng thêm, tối đa 6; K4 chỉ ngóc cao hơn", () => {
    expect(R([]).neck?.count).toBe(1);
    expect(R(["Cổ dài"]).neck?.count).toBe(2);
    expect(R(["Cổ hươu"]).neck?.count).toBe(4);
    expect(R(["Năm đầu", "Cổ hươu"]).neck?.count).toBe(6);
    const k4 = R(["Cổ hươu"], "CB014");
    expect(k4.neck).toMatchObject({ count: 1, lift: 3 });
    expect(R(["Lông dày"]).neck?.segment).toBe("neck_fur");
  });

  it("nguyên tố theo bộ phận nhà, dự phòng khi thiếu bộ phận, tối đa 3 nguyên tố", () => {
    const r = R(["Nọc độc", "Đuôi dài", "Hơi thở băng", "Gai độc", "Mai rùa"]);
    expect(r.tail?.element).toBe("poison");
    expect(r.heads[0]!.element).toBe("ice");
    expect(r.back.shell?.element).toBe("poison");
    // không có đuôi (K1) → Phóng điện dự phòng sang lưng-vỏ → thân
    const noTail = R(["Phóng điện"]);
    expect(noTail.tail).toBeNull();
    expect(noTail.torso.element).toBe("lightning");
    const many = R(["Phun lửa", "Thân pha lê", "Nọc độc", "Đuôi dài", "Phóng điện", "Bìu tích điện", "Mai rùa", "Gai lưng"]);
    expect(many.elements.length).toBe(3);
  });

  it("Lửa không chung hoặc kề Nước/Băng: thân lửa thì đầu nước không đổi màu", () => {
    const r = R(["Thân lửa sống", "Phun nước áp lực"]);
    expect(r.torso.element).toBe("fire");
    expect(r.heads[0]!.element).toBe("fire"); // không có màu riêng → nhuốm 40% thân toàn thân
    expect(r.heads[0]!.elementWeight).toBe(0.4);
    expect(r.elements).toEqual(["fire"]);
    // Lửa ở đầu, Băng ở cánh (không kề) thì được
    const ok = R(["Phun lửa", "Băng tiễn", "Cánh lông"]);
    expect(ok.heads[0]!.element).toBe("fire");
    expect(ok.back.wings?.element).toBe("ice");
  });

  it("thân toàn thân nhuốm 40% mọi bộ phận chưa có nguyên tố, bộ phận kề nhuốm mép 15%", () => {
    const r = R(["Thân băng", "Đuôi dài"]);
    expect(r.tail).toMatchObject({ element: "ice", elementWeight: 0.4 });
    const e = R(["Phun lửa"]);
    expect(e.torso.edge).toEqual({ element: "fire", weight: 0.15 });
  });

  it("boss ghi thẳng danh sách đầu và nguyên tố, không giới hạn 3", () => {
    const els = ["fire", "water", "ice", "lightning", "poison", "acid", "sound", "light", "dark"];
    const r = R(["Chín đầu"], "HT038", "NH015", { boss: { heads: els.map((e) => ({ type: "head_reptile", element: e })) } });
    expect(r.heads.map((h) => h.element)).toEqual(els);
    expect(r.elements.length).toBe(9);
  });

  it("cỡ thân và đột biến hình", () => {
    expect(R(["Thân khổng lồ"])).toMatchObject({ size: "L", sizeScale: 1.5 });
    expect(R(["Thân khổng lồ"]).hind?.id).toBe("hind_pillar");
    expect(R(["Thân tí hon"])).toMatchObject({ size: "S", sizeScale: 0.7 });
    expect(R(["Bạch tạng", "Ánh kim"]).mutations).toEqual(["albino", "metallic"]);
    expect(R(["Sọc vằn"]).pattern).toBe("NH016");
  });

  it("cùng gene cùng kết quả (không phụ thuộc thứ tự gene) và ≥ 100 tổ hợp ngẫu nhiên đều hợp lệ", () => {
    const rng = new Rng(34);
    const pool = [...cfg.genes.values()].filter((g) => g.role === "Đặc trưng");
    const plans = (chassis as unknown as ChassisConfig).plans.map((p) => p.plan);
    const keys = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const refs: GeneRef[] = [...BASE, plans[rng.int(plans.length)]!, `NH0${String(1 + rng.int(15)).padStart(2, "0")}`]
        .map((c) => ({ code: c, tier: 1, hidden: false }));
      const n = 10 + rng.int(21);
      for (let k = 0; k < n; k++) refs.push({ code: pool[rng.int(pool.length)]!.code, tier: 1, hidden: false });
      const eff = effectiveGenes(cfg, refs).map((g) => g.code);
      const a = resolveParts(eff, ctx);
      const b = resolveParts([...eff].reverse(), ctx);
      expect(partsKey(b)).toBe(partsKey(a));
      expect(b).toEqual(a);
      checkValid(a);
      keys.add(partsKey(a));
    }
    expect(keys.size).toBeGreaterThanOrEqual(100);
  });
});

describe("gene T34 trong cấu hình", () => {
  it("gene lặn khớp cột Di truyền được", async () => {
    const { RECESSIVE } = await import("../../../apps/server/src/sim/rules.js");
    const lan = [...cfg.genes.values()].filter((g) => g.heritable === "Có (gene lặn)").map((g) => g.code).sort();
    expect([...RECESSIVE].sort()).toEqual(lan);
  });
  it("dòng Thân hai đầu → Ba đầu → Năm đầu; Chín đầu chỉ boss, không di truyền", () => {
    expect(cfg.lines.get("HT027")!.map((c) => cfg.genes.get(c)!.name)).toEqual(["Thân hai đầu", "Ba đầu", "Năm đầu"]);
    const nine = cfg.genes.get(code("Chín đầu"))!;
    expect([nine.role, nine.heritable]).toEqual(["Chỉ boss", "Không"]);
    expect(nine.conflicts).toContain("HT027");
  });
});

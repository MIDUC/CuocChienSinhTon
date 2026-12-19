import { describe, expect, it } from "vitest";
import stats from "../../../config/stats.json";
import genes from "../../../config/genes.json";
import sim from "../../../config/sim.json";
import equipment from "../../../config/equipment.json";
import {
  Rng, STAT_KEYS, STAT_INDEX as S, startingX, buildConfig, calcStats, emptyStats, formatGeneList, getStat, parseGeneList,
  simulateBattle, buildFighter, effectiveGenes, canEquip, dropEquipment, type Fighter, type GeneDef, type SimConfig, type StatDef, type EquipConfig,
} from "../src/index.js";

const cfg = buildConfig(stats as StatDef[], genes as unknown as GeneDef[], sim as SimConfig, equipment as unknown as EquipConfig);

describe("cấu hình", () => {
  it("xuất xung đột hai chiều cho mọi gene tăng sinh sản và mọi gene phép",()=>{
    for(const code of ["SS027","PP042"]){
      const source=genes.find(g=>g.code===code)!;
      expect(source.conflicts).not.toContain(code);
      for(const g of genes){
        const boosts=(stats:Record<string,number|undefined>)=>(stats.FER??0)>0;
        if(g.code===code || !(code==="PP042" ? g.group===source.group : boosts(g.base)||boosts(g.perLevel)))continue;
        expect(source.conflicts).toContain(g.code);
        expect(g.conflicts).toContain(code);
      }
    }
  });
  it("thứ tự chỉ số trong JSON khớp STAT_KEYS", () => {
    expect(cfg.stats.map((s) => s.key)).toEqual([...STAT_KEYS]);
  });
  it("mọi mã gene đúng định dạng và không trùng", () => {
    expect(cfg.genes.size).toBe((genes as unknown[]).length); // không trùng mã
    for (const code of cfg.genes.keys()) expect(code).toMatch(/^[A-Z]{2}\d{3}$/);
  });
});

describe("mã gene", () => {
  it("đọc/ghi chuỗi mã:bậc", () => {
    const s = "HT001:1,TA015:2,!BD007:1";
    const list = parseGeneList(s);
    expect(list[2]).toEqual({ code: "BD007", tier: 1, hidden: true });
    expect(formatGeneList(list)).toBe(s);
  });
  it("báo lỗi mã sai", () => {
    expect(() => parseGeneList("H001:1")).toThrow();
  });
});

describe("rng", () => {
  it("cùng seed cùng dãy", () => {
    const a = new Rng(42), b = new Rng(42);
    for (let i = 0; i < 100; i++) expect(a.nextU32()).toBe(b.nextU32());
  });
});

describe("chỉ số", () => {
  it("Thân chuẩn cộng vào gốc loài, gene ẩn không tính", () => {
    const s = calcStats(cfg, emptyStats(), parseGeneList("HT001:1,!HT002:1"), 1);
    expect(getStat(s, "HP")).toBe(10);
    expect(getStat(s, "LIF")).toBe(30);
  });
  it("tăng theo cấp", () => {
    const s = calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), 3);
    expect(getStat(s, "HP")).toBe(14); // 10 + 2×2
  });
});

describe("đánh nhau", () => {
  const mk = (id: string, side: 0 | 1, lvl: number) => ({ id, side, stats: calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), lvl) });
  it("cùng seed cho cùng kết quả", () => {
    const f = [mk("a", 0, 1), mk("b", 1, 1)];
    expect(simulateBattle(7, f)).toEqual(simulateBattle(7, f));
  });
  it("con cấp cao thường thắng", () => {
    let wins = 0;
    for (let seed = 0; seed < 200; seed++) if (simulateBattle(seed, [mk("a", 0, 10), mk("b", 1, 1)]).winner === 0) wins++;
    expect(wins).toBeGreaterThan(150);
  });
  const fx = (id: string, side: 0 | 1, plan: string, g: string, lvl = 3) => {
    const genes = parseGeneList(["HT001:1,CB001:1,CB002:1", g].filter(Boolean).join(","));
    return buildFighter(cfg, id, side, effectiveGenes(cfg, genes).map((x) => x.code), calcStats(cfg, emptyStats(), genes, lvl), plan);
  };
  const winRate = (a: () => Fighter[], n = 200) => {
    let w = 0;
    for (let seed = 0; seed < n; seed++) if (simulateBattle(seed, a()).winner === 0) w++;
    return w / n;
  };
  it("gene mở đòn; dáng không tay thì không cầm vũ khí, không cưỡi", () => {
    const ids = (f: Fighter) => f.attacks!.map((a) => a.id);
    expect(ids(fx("a", 0, "HT039", "CB036:1,TC013:1"))).toEqual(["DANH", "VUOT", "NEMLAO"]);
    expect(ids(fx("a", 0, "HT038", "TT011:1,TC013:1"))).toEqual(["DANH"]); // bò 4 chân: tay thành chân
    expect(fx("a", 0, "HT039", "CB004:1").fly).toBe(1); // có cánh là lượn được
    expect(fx("a", 0, "HT039", "CB004:1,DC008:1").fly).toBe(2);
    expect(fx("a", 0, "HT038", "TT028:1,TT051:1").rider).toBe(false);
    expect(fx("a", 0, "HT039", "TT028:1,TT051:1").rider).toBe(true);
  });
  it("một con nhiều đòn: ném lao khi còn xa, áp sát thì đấm", () => {
    const r = simulateBattle(3, [fx("a", 0, "HT039", "TC013:1"), fx("b", 1, "HT039", "CB036:1")]);
    const mine = r.events.filter((e) => e.attacker === "a" && (e.kind === "hit" || e.kind === "crit" || e.kind === "miss"));
    expect(mine[0]!.attack).toBe("NEMLAO");
    expect(mine[0]!.gap).toBeGreaterThan(1);
    expect(mine.some((e) => e.attack === "DANH" && e.gap === 1)).toBe(true);
  });
  it("đánh xa đứng sau, thắng cận chiến chậm thường xuyên hơn với cùng 100 seed",()=>{
    const team=Array.from({length:3},(_,i)=>[
      fx("a"+i,0,"HT039","TC013:1"),fx("b"+i,1,"HT039","CB036:1"),
    ]).flat();
    for(const f of team)if(f.side)f.stats[S.SPD]=100;
    expect(startingX(team[0]!)).toBeLessThan(startingX(fx("c",0,"HT039","CB036:1")));
    const wins=(tactical:boolean)=>Array.from({length:100},(_,seed)=>
      simulateBattle(seed,team,tactical).winner).filter(w=>w===0).length;
    expect(wins(true)).toBeGreaterThan(wins(false));
  });
  it("ưu tiên địch lộ diện và rút lui khi máu xuống một phần tư",()=>{
    const archer=fx("a",0,"HT039","TC013:1"),hidden=fx("h",1,"HT039","CB036:1"),front=fx("b",1,"HT039","CB036:1");
    hidden.stats[S.STL]=1000;
    front.stats[S.HP]=480;
    front.stats[S.SPD]=100;
    const log=simulateBattle(3,[archer,hidden,front]).events;
    expect(log.find(e=>e.attacker==="a" && e.damage>0)?.target).toBe("b");
    expect(log.some(e=>e.attacker==="b" && e.turn===1 && e.x!>startingX(front))).toBe(true);
  });
  it("nọc độc gây mất máu theo lượt; cưỡi thú", () => {
    const r = simulateBattle(1, [fx("a", 0, "HT051", "CB045:1,VK001:1"), fx("b", 1, "HT039", "")]);
    expect(r.events.some((e) => e.kind === "dot" && e.effect === "doc")).toBe(true);
    const m = simulateBattle(1, [fx("r", 0, "HT039", "TT011:1,TT028:1,TT051:1"), fx("m", 0, "HT038", "CB023:1"), fx("b", 1, "HT039", "")]);
    expect(m.events[0]).toMatchObject({ kind: "mount", attacker: "r", target: "m" });
  });
  it("khắc chế: bay thắng đánh gần, xa thắng bay (cùng cấp)", () => {
    const gan = (s: 0 | 1, i: number) => fx("g" + i, s, "HT039", "CB036:1");
    const xa = (s: 0 | 1, i: number) => fx("x" + i, s, "HT039", "TC013:1");
    const bay = (s: 0 | 1, i: number) => fx("b" + i, s, "HT039", "CB004:1,DC008:1");
    expect(winRate(() => [0, 1, 2].flatMap((i) => [bay(0, i), gan(1, i)]))).toBeGreaterThan(0.6);
    expect(winRate(() => [0, 1, 2].flatMap((i) => [xa(0, i), bay(1, i)]))).toBeGreaterThan(0.6);
    const f = [0, 1].flatMap((i) => [xa(0, i), bay(1, i), gan(1, i + 5)]);
    expect(simulateBattle(42, f)).toEqual(simulateBattle(42, f)); // cùng seed cùng kết quả
  });
});

describe("gene hiệu lực", () => {
  const codes = (s: string) => effectiveGenes(cfg, parseGeneList(s)).map((g) => g.code);
  it("cùng dòng chỉ giữ bậc cao nhất", () => {
    expect(codes("HT002:1,HT004:1")).toEqual(["HT004"]); // Thân lùn + Thân hạt bụi
  });
  it("xung đột: gene sau thắng", () => {
    expect(codes("HT002:1,HT005:1")).toEqual(["HT005"]); // Thân lùn vs Thân cao
  });
  it("thiếu điều kiện tiên quyết thì không hiệu lực", () => {
    expect(codes("DC008:1")).toEqual([]); // Bay cần cánh
    expect(codes("CB004:1,DC008:1")).toEqual(["CB004", "DC008"]);
  });
  it("bậc cao thỏa điều kiện của bậc thấp trong cùng dòng", () => {
    expect(codes("CB027:1,TA002:1")).toEqual(["CB027", "TA002"]); // Hàm nghiền vẫn ăn đá được
  });
  it("gene không đủ điều kiện không chặn gene hợp lệ khác", () => {
    expect(codes("HT032:1,DC008:1")).toEqual(["HT032"]); // Không có cánh thì gene Bay nằm im, mai vẫn có hiệu lực
  });
  it("gene trùng mã không được cộng chỉ số hai lần", () => {
    expect(codes("HT001:1,HT001:1")).toEqual(["HT001"]);
  });
  it("thân trên người không xóa dáng đứng thẳng hay nhân mã", () => {
    for (const body of ["HT039", "HT052"]) expect(codes(`${body}:1,CB001:1,HT056:1`)).toContain(body);
  });
  it("biến động ±10% theo seed cá thể", () => {
    const a = calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), 1, 123);
    expect(getStat(a, "HP")).toBeGreaterThanOrEqual(9);
    expect(getStat(a, "HP")).toBeLessThanOrEqual(11);
    expect(calcStats(cfg, emptyStats(), parseGeneList("HT001:1"), 1, 123)).toEqual(a);
  });
});

import mau from "../../../design/hinh-anh/mau.json";
import { composeVisual, validateVisual, type VisualDef } from "../src/index.js";

describe("hình gene", () => {
  const codes = new Set(cfg.genes.keys());
  const examples = mau as unknown as VisualDef[];
  it("mọi ví dụ mẫu hợp lệ", () => {
    for (const v of examples) expect(validateVisual(v, codes)).toEqual([]);
  });
  it("dáng ghép: Thân trên người mọc trên thân dưới", () => {
    const vis = new Map<string, VisualDef>();
    const spider = composeVisual([{ code: "HT055", rarity: "Hiếm" }], vis);
    const arach = composeVisual([{ code: "HT055", rarity: "Hiếm" }, { code: "HT056", rarity: "Hiếm" }], vis);
    expect(arach.bodyPlan.upper).toBeDefined();
    expect(arach.bodyPlan.noArms).toBeFalsy();
    expect(arach.bodyPlan.legs).toEqual(spider.bodyPlan.legs); // giữ tám chân nhện
    expect(arach.bodyPlan.joints.head[1]).toBeLessThan(spider.bodyPlan.joints.head[1] - 20); // đầu người cao hơn hẳn
    const centaur = composeVisual([{ code: "HT038", rarity: "Hiếm" }, { code: "HT056", rarity: "Hiếm" }], vis);
    expect(centaur.bodyPlan.stance).toBe("centaur");
    const human = composeVisual([{ code: "HT039", rarity: "Thường" }, { code: "HT056", rarity: "Hiếm" }], vis);
    expect(human.bodyPlan.code).toBe("HT039");
  });
  it("dáng nghỉ của vũ khí: cần grip, món sau ghi đè, kiểm tra turn", () => {
    const part = { id: "can", anchor: "handL", layer: "front", follow: true, shapes: [{ t: "line", p: [0, 0, 0, -20] }] } as const;
    const giao = { code: "TB003", pose: { grip: "spear", rest: { grip: "plant", turn: -40, plant: true } }, parts: [part] } as unknown as VisualDef;
    const kiem = { code: "TB005", pose: { grip: "ready" }, parts: [part] } as unknown as VisualDef;
    expect(validateVisual(giao)).toEqual([]);
    expect(validateVisual({ ...giao, pose: { rest: { grip: "plant", turn: 400 } } } as unknown as VisualDef).length).toBe(2);
    const vis = new Map([["TB003", giao], ["TB005", kiem]]);
    const c1 = composeVisual([{ code: "HT039", rarity: "Thường" }], vis, undefined, ["TB003"]);
    expect(c1.pose).toMatchObject({ grip: "spear", weapon: "TB003", rest: { grip: "plant", turn: -40 } });
    const c2 = composeVisual([{ code: "HT039", rarity: "Thường" }], vis, undefined, ["TB003", "TB005"]);
    expect(c2.pose.weapon).toBe("TB005");
    expect(c2.pose.rest).toBeUndefined();
  });
  it("báo lỗi dữ liệu sai", () => {
    const bad = { code: "CB999", parts: [{ id: "x", anchor: "dau", layer: "back", shapes: [{ t: "circle", c: [0, 500], r: 2 }] }] };
    const errs = validateVisual(bad as unknown as VisualDef, codes);
    expect(errs.length).toBeGreaterThanOrEqual(3);
  });
  it("gộp: gene hiếm hơn thắng màu, Không chân bỏ part gắn ở chân", () => {
    const vis = new Map<string, VisualDef>(examples.map((v) => [v.code, v]));
    vis.set("NH008", { code: "NH008", style: { line: "#0000ff" } });
    vis.set("CB099", { code: "CB099", parts: [{ id: "mong", anchor: "footL", layer: "nearLimb", shapes: [{ t: "circle", c: [0, 0], r: 2 }] }] });
    const c = composeVisual(
      [{ code: "NH008", rarity: "Hiếm" }, { code: "NH007", rarity: "Thường" }, { code: "CB099", rarity: "Thường" }, { code: "CB014", rarity: "Ít gặp" }],
      vis,
    );
    expect(c.style.line).toBe("#0000ff");
    expect(c.parts.some((p) => p.id === "mong")).toBe(false);
    expect(c.pose.stance).toBe("slither");
    expect(c.bodyPlan.noLegs).toBe(true);
  });
  it("dáng cơ thể chỉ do gene dáng; gene tư thế chỉ đổi posture", () => {
    const vis = new Map<string, VisualDef>([["HT034", { code: "HT034", pose: { stance: "hunched", lean: 10 } }]]);
    const c = composeVisual([{ code: "HT052", rarity: "Hiếm" }, { code: "HT034", rarity: "Thường" }], vis, [12, 100, 100, 0]);
    expect(c.bodyPlan.code).toBe("HT052");
    expect(c.pose.stance).toBe("centaur");
    expect(c.pose.posture).toBe("hunched");
    expect(c.look.backCurve).toBe(12);
    const bad = validateVisual({ code: "TK006", pose: { stance: "quadruped" } }, new Set(cfg.genes.keys()));
    expect(bad.length).toBe(1);
  });
  it("dáng mới: nhện, giọt nhớt, bạch tuộc", () => {
    const vis = new Map<string, VisualDef>();
    const spider = composeVisual([{ code: "HT055", rarity: "Hiếm" }], vis);
    expect(spider.pose.stance).toBe("spider");
    expect(spider.bodyPlan.legs?.length).toBe(4);
    const blob = composeVisual([{ code: "HT053", rarity: "Hiếm" }], vis);
    expect(blob.bodyPlan.form).toBe("blob");
    expect(blob.bodyPlan.noLegs).toBe(true);
    const oct = composeVisual([{ code: "HT054", rarity: "Hiếm" }], vis);
    expect(oct.bodyPlan.noArms).toBe(true);
    // mọi dáng trong khe gene nền đều có BODY_PLANS
    const slot = cfg.sim.slots.find((x) => x.name === "Dáng cơ thể")!;
    for (const c of slot.codes) expect(composeVisual([{ code: c, rarity: "Thường" }], vis).bodyPlan.code).toBe(c);
    expect(validateVisual({ code: "TK006", pose: { stance: "blob" } }, new Set(cfg.genes.keys())).length).toBe(1);
  });
  it("lớp phủ: cùng vị trí thì gene hiếm hơn thắng, tối đa 2, kiểm tra giá trị", () => {
    const vis = new Map<string, VisualDef>([
      ["PT007", { code: "PT007", style: { cover: { kind: "fur" } } }],
      ["PT005", { code: "PT005", style: { cover: { kind: "scales", where: "all" } } }],
      ["CB043", { code: "CB043", style: { cover: { kind: "spikes", where: "back" } } }],
      ["PT008", { code: "PT008", style: { cover: { kind: "mane", where: "head" } } }],
    ]);
    const c = composeVisual([{ code: "PT005", rarity: "Hiếm" }, { code: "PT007", rarity: "Thường" }, { code: "CB043", rarity: "Ít gặp" }], vis);
    expect(c.covers.map((x) => x.kind)).toEqual(["spikes", "scales"]);
    const c2 = composeVisual([{ code: "PT007", rarity: "Thường" }, { code: "CB043", rarity: "Ít gặp" }, { code: "PT008", rarity: "Hiếm" }], vis);
    expect(c2.covers.length).toBe(2);
    expect(c2.covers.at(-1)!.kind).toBe("mane");
    const bad = validateVisual({ code: "PT007", style: { cover: { kind: "lông" as "fur", length: 20 } } }, new Set(cfg.genes.keys()));
    expect(bad.length).toBe(2);
  });
});

describe("trang bị", () => {
  const g = parseGeneList("HT001:1,CB001:1,CB002:1");
  const codes = effectiveGenes(cfg, g).map((x) => x.code);
  it("cộng thẳng rồi cộng %, tăng mạnh chỉ số", () => {
    const a = calcStats(cfg, emptyStats(), g, 5);
    const b = calcStats(cfg, emptyStats(), g, 5, undefined, ["TB005", "TB023"]); // Kiếm sắt + Giáp xích
    expect(getStat(b, "ATK") - getStat(a, "ATK")).toBeCloseTo(6, 5);
    expect(getStat(b, "DEF") - getStat(a, "DEF")).toBeCloseTo(7, 5);
    const c = calcStats(cfg, emptyStats(), g, 5, undefined, ["TB009"]); // Kiếm rồng: +10 rồi +25%
    expect(getStat(c, "ATK")).toBeCloseTo((getStat(a, "ATK") + 10) * 1.25, 1);
  });
  it("điều kiện đeo: cấp, tay, dáng, trùng ô", () => {
    expect(canEquip(cfg, "TB005", { codes, bodyPlan: "HT039", level: 6 })).toBeNull();
    expect(canEquip(cfg, "TB005", { codes, bodyPlan: "HT039", level: 2 })).toMatch(/cấp 6/);
    expect(canEquip(cfg, "TB005", { codes, bodyPlan: "HT038", level: 9 })).toMatch(/tay/);
    expect(canEquip(cfg, "TB020", { codes, bodyPlan: "HT053", level: 9 })).toMatch(/giáp/);
    // thân trên người: nhện người cầm được vũ khí, nhớt người mặc được giáp, không làm thú cưỡi
    expect(canEquip(cfg, "TB005", { codes, bodyPlan: "HT055", level: 9 })).toMatch(/tay/);
    expect(canEquip(cfg, "TB005", { codes: [...codes, "HT056"], bodyPlan: "HT055", level: 9 })).toBeNull();
    expect(canEquip(cfg, "TB020", { codes: [...codes, "HT056"], bodyPlan: "HT053", level: 9 })).toBeNull();
    expect(canEquip(cfg, "TB080", { codes: [...codes, "HT056"], bodyPlan: "HT055", level: 9 })).toMatch(/cưỡi/);
    expect(canEquip(cfg, "TB080", { codes, bodyPlan: "HT039", level: 9 })).toMatch(/thú cưỡi/);
    expect(canEquip(cfg, "TB080", { codes, bodyPlan: "HT038", level: 9 })).toBeNull();
    expect(canEquip(cfg, "TB002", { codes, bodyPlan: "HT039", level: 9, equipped: ["TB005"] })).toMatch(/Kiếm sắt/);
    // vũ khí gắn ngoài cho con không có tay
    expect(canEquip(cfg, "TB010", { codes, bodyPlan: "HT038", level: 9 })).toBeNull(); // móng sắt: có chân
    expect(canEquip(cfg, "TB010", { codes, bodyPlan: "HT053", level: 9 })).toMatch(/chân/);
    expect(canEquip(cfg, "TB011", { codes, bodyPlan: "HT038", level: 9 })).toMatch(/Sừng/); // bọc sừng cần sừng
    expect(canEquip(cfg, "TB011", { codes: [...codes, "CB020"], bodyPlan: "HT038", level: 9 })).toBeNull();
    const q = buildFighter(cfg, "q", 0, codes, calcStats(cfg, emptyStats(), g, 9, undefined, ["TB010"]), "HT038", ["TB010"]);
    expect(q.attacks!.map((a) => a.id)).toContain("VUOT");
  });
  it("vũ khí mở đòn; chết trong trận có thể vỡ, cùng seed cùng kết quả", () => {
    const f = buildFighter(cfg, "a", 0, codes, calcStats(cfg, emptyStats(), g, 6, undefined, ["TB003"]), "HT039", ["TB003"]);
    expect(f.attacks!.map((a) => a.id)).toContain("DAM");
    const d = (seed: number) => dropEquipment(cfg, new Rng(seed), ["TB001", "TB020", "TB040", "TB060"], true);
    expect(d(5)).toEqual(d(5));
    let broken = 0;
    for (let s = 0; s < 500; s++) broken += d(s).broken.length;
    expect(broken / 2000).toBeGreaterThan(0.15);
    expect(broken / 2000).toBeLessThan(0.25);
    expect(dropEquipment(cfg, new Rng(1), ["TB001"], false)).toEqual({ back: ["TB001"], broken: [] });
  });
});

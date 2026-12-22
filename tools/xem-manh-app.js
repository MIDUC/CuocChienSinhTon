// Trang xem mảnh ghép (T34). Được nhúng vào design/hinh-anh/xem-manh.html bởi `pnpm xem-manh`.
// Dữ liệu: window.DATA = { parts, chassis, elements, genes, palette }; hàm chọn hình: window.PartsLib (từ packages/shared/src/parts.ts).
// Mảnh chưa vẽ thì vẽ hình tạm bằng SVG theo đúng khớp, để thử ghép, hoạt ảnh và giới hạn trước khi có ảnh thật.
"use strict";
(() => {
  const D = window.DATA, L = window.PartsLib;
  const ctx = L.makePartsContext(D.parts, D.chassis, D.elements, D.genes);
  const G = new Map(D.genes.map((g) => [g.code, g]));
  const EL = new Map(D.elements.elements.map((e) => [e.code, e]));
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const BASE = ["HT001", "CB001", "CB002", "CB003", "DC001", "TC001", "PT001", "TA001", "SS003", "MD001", "TT001", "PP001", "LD001"];
  const PART_GENES = [...new Set(D.parts.flatMap((p) => p.triggers.flat()).filter((c) => G.has(c)))];
  const EXTRA_GENES = [...Object.keys(D.elements.genes), ...Object.keys(D.chassis.headCount), ...Object.keys(D.chassis.colorMutation),
    "HT002", "HT003", "HT005", "HT006", "HT007", "HT008", "HT009", "HT011", "HT013", "HT015", "HT016", "HT017", "HT019", "HT043", "HT056",
    "CB008", "CB009", "CB010", "CB011", "CB012", "CB013", "NH016", "NH017", "NH018", "NH042"];
  const PICKABLE = [...new Set([...PART_GENES, ...EXTRA_GENES])].filter((c) => G.has(c) && !BASE.includes(c) && !D.chassis.plans.some((p) => p.plan === c))
    .sort((a, b) => a.localeCompare(b));

  // ---------- trạng thái ----------
  const S = { plan: "HT038", color: "NH011", genes: new Set(["HT027", "VK006", "VK025", "CB031", "CB020", "CB023", "CB057", "HT032", "CB004", "CB016"]),
    undead: false, anim: "idle", t: 0, manual: null, filter: "" };
  S.plan = "HT052";

  // ---------- màu ----------
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (c) => "#" + c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, w) => toHex(hex(a).map((x, i) => x * (1 - w) + hex(b)[i] * w));
  const shadeC = (a, k) => mix(a, k > 0 ? "#ffffff" : "#000000", Math.abs(k));
  function speciesColor(r) {
    let c = D.palette[r.tint] || "#8b5a2b";
    if (c === "#1e1e1e" || c === "#0a0a0a") c = "#4a4a52"; // đen que: tô nền xám đậm cho dễ nhìn
    if (r.mutations.includes("albino")) c = "#efe9dc";
    if (r.mutations.includes("melanin")) c = "#1b1820";
    return shadeC(c, (r.shade || 0) / 100);
  }
  function fillOf(r, pick) {
    const base = speciesColor(r);
    if (!pick || !pick.element) return { fill: base, line: "#1d1a17", glow: null, edge: pick && pick.edge ? EL.get(pick.edge.element).accent : null };
    const e = EL.get(pick.element);
    return { fill: mix(base, e.base, pick.elementWeight ?? 0.7), line: "#1d1a17", accent: e.accent, glow: (pick.elementWeight ?? 0) >= 0.7 ? e.glow : null };
  }

  // ---------- khung: vị trí khớp (đơn vị px ở cỡ M, gốc giữa chân trên mặt đất, hướng phải, y âm lên trên) ----------
  const FRAMES = {
    K1: { torso: { kind: "upright", c: [0, -255], rx: 50, ry: 85 }, neck: [12, -335], neckDir: -80, shoulder: [10, -315], hip: [0, -175],
      back: [-38, -290], wingRoot: [-30, -305], tail: [-35, -185], tailDir: 160, foreLen: [70, 65, 22], hindLen: [85, 80, 25] },
    K2: { torso: { kind: "horiz", c: [0, -200], rx: 125, ry: 58 }, neck: [105, -230], neckDir: -45, shoulder: [85, -185], hip: [-90, -190],
      back: [-5, -252], wingRoot: [20, -250], tail: [-125, -210], tailDir: 190, foreLen: [60, 60, 22], hindLen: [65, 62, 22] },
    K2N: { torso: { kind: "horiz", c: [-20, -190], rx: 115, ry: 55 }, upper: { c: [95, -290], rx: 38, ry: 70 }, neck: [100, -365], neckDir: -80,
      shoulder: [100, -345], hip: [-100, -180], frontHip: [70, -180], back: [-40, -240], wingRoot: [85, -335], tail: [-135, -200], tailDir: 190,
      foreLen: [60, 55, 20], hindLen: [65, 62, 22] },
    K3: { torso: { kind: "arth", c: [15, -110], rx: 55, ry: 34 }, neck: [70, -125], neckDir: -15, shoulder: [70, -110], hip: [15, -95],
      back: [10, -140], wingRoot: [10, -140], tail: [-40, -115], tailDir: 185, foreLen: [55, 55, 30], hindLen: [60, 75, 20] },
    K4: { torso: { kind: "serp", c: [-40, -40], rx: 0, ry: 0 }, neck: [95, -150], neckDir: -70, shoulder: [80, -120], hip: null,
      back: [-20, -70], wingRoot: [40, -100], tail: [-215, -22], tailDir: 180, foreLen: [50, 45, 15], hindLen: [0, 0, 0] },
    K5: { torso: { kind: "blob", c: [0, -95], rx: 105, ry: 95 }, neck: [20, -150], neckDir: -90, shoulder: [0, -40], hip: null,
      back: [-20, -175], wingRoot: [-10, -165], tail: [-90, -60], tailDir: 180, foreLen: [60, 55, 40], hindLen: [0, 0, 0] },
  };
  const rad = (d) => (d * Math.PI) / 180;
  const pt = (o, len, deg) => [o[0] + len * Math.cos(rad(deg)), o[1] + len * Math.sin(rad(deg))];
  const P = (p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

  // ---------- hoạt ảnh (góc khớp theo thời gian; chỉ để xem, không phải logic game) ----------
  function motion(r, t) {
    const a = S.anim, w = Math.sin(t * 5), w2 = Math.sin(t * 5 + Math.PI);
    return {
      breathe: 1 + 0.02 * Math.sin(t * 2.2),
      step: a === "walk" ? w * 22 : 0, step2: a === "walk" ? w2 * 22 : 0,
      bob: a === "walk" ? Math.abs(w) * -6 : a === "hurt" ? 4 : 0,
      strike: a === "attack" ? Math.max(0, Math.sin(t * 6)) * 35 : 0,
      lean: a === "hurt" ? -8 : a === "attack" ? Math.max(0, Math.sin(t * 6)) * 6 : 0,
      sway: Math.sin(t * 1.7) * (a === "idle" ? 5 : 9),
      flap: Math.sin(t * (r.back.wings && r.back.wings.id === "back_wing_insect" ? 30 : 6)) * (a === "idle" ? 10 : 25),
      jaw: a === "attack" ? Math.max(0, Math.sin(t * 6)) * 18 : 0,
    };
  }

  // ---------- vẽ từng loại mảnh (hình tạm) ----------
  const out = [];
  const add = (layer, s) => out.push([layer, s]);
  const LAYER = { farWing: 0, farLimb: 1, tail: 2, shell: 3, neck: 4, torso: 5, upper: 6, nearLimb: 7, head: 8, extra: 9, nearWing: 10 };
  const stroke = (c) => `stroke="${c.line}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;
  const glowF = (c) => (c.glow ? ` filter="url(#glow)"` : "");
  const edgeS = (c) => (c.edge ? `<g opacity=".35">` : "");

  function material(id, cx, cy, rx, ry, c) {
    const lines = [];
    const tex = (d) => lines.push(`<path d="${d}" fill="none" stroke="${shadeC(c.fill, -0.35)}" stroke-width="3" opacity=".8"/>`);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const x = cx - rx * 0.7 + (i * rx * 1.4) / (n - 1), y = cy - ry * 0.3 + ((i % 2) * ry * 0.4);
      if (id === "torso_fur") tex(`M${x},${y} l6,14 M${x + 8},${y - 4} l6,14`);
      else if (id === "torso_scale" || id === "torso_hide") tex(`M${x - 8},${y} q8,10 16,0`);
      else if (id === "torso_chitin") tex(`M${x},${cy - ry * 0.9} L${x},${cy + ry * 0.9}`);
      else if (id === "torso_rock" || id === "torso_bone") tex(`M${x},${y} l10,8 l-4,12`);
      else if (id === "torso_wood") tex(`M${x},${cy - ry * 0.8} q6,${ry} 0,${ry * 1.6}`);
      else if (id === "torso_crystal") tex(`M${x},${y} l10,-14 l10,14 z`);
      else if (id === "torso_ice") tex(`M${x},${y} l8,-12 l8,12`);
      else if (id === "torso_flame") tex(`M${x},${y + 10} q4,-20 10,-26 q2,14 6,26`);
      else if (id === "torso_shadow") tex(`M${x - 6},${y} q10,-12 20,0`);
    }
    if (id === "torso_slime") lines.push(`<ellipse cx="${cx - rx * 0.35}" cy="${cy - ry * 0.45}" rx="${rx * 0.25}" ry="${ry * 0.15}" fill="#fff" opacity=".45"/>`);
    return lines.join("");
  }

  function drawTorso(r, f, m) {
    const c = fillOf(r, r.torso);
    const T = f.torso, sx = r.scaleX;
    if (T.kind === "serp") {
      const pts = []; const n = 7;
      for (let i = 0; i < n; i++) {
        const x = -200 + i * 45, y = -28 - 10 * Math.sin(i * 0.9 + S.t * (S.anim === "walk" ? 6 : 1.5));
        pts.push([x, y]);
      }
      pts.push([70, -80], [95, -150]);
      add(LAYER.torso, `<path d="M${pts.map(P).join(" L")}" fill="none" stroke="${c.line}" stroke-width="62" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<path d="M${pts.map(P).join(" L")}" fill="none" stroke="${c.fill}" stroke-width="50" stroke-linecap="round" stroke-linejoin="round"${glowF(c)}/>`
        + `<path d="M${pts.map(P).join(" L")}" fill="none" stroke="${shadeC(c.fill, 0.25)}" stroke-width="14" stroke-dasharray="12 14" stroke-linecap="round"/>`);
      return;
    }
    const rx = T.rx * sx * m.breathe, ry = T.ry * m.breathe;
    if (T.kind === "blob" && r.variant === "octopus") {
      add(LAYER.torso, `<ellipse cx="${T.c[0]}" cy="${T.c[1] - 70}" rx="${rx * 0.85}" ry="${ry}" fill="${c.fill}" ${stroke(c)}${glowF(c)}/>` + material(r.torso.id, T.c[0], T.c[1] - 70, rx * 0.85, ry, c));
      return;
    }
    if (T.kind === "blob") {
      add(LAYER.torso, `<path d="M${T.c[0] - rx},0 Q${T.c[0] - rx},${T.c[1] - ry} ${T.c[0]},${T.c[1] - ry} Q${T.c[0] + rx},${T.c[1] - ry} ${T.c[0] + rx},0 Z" fill="${c.fill}" opacity="${r.torso.id === "torso_slime" ? 0.9 : 1}" ${stroke(c)}${glowF(c)}/>`
        + material(r.torso.id, T.c[0], T.c[1], rx, ry * 0.8, c));
      return;
    }
    if (T.kind === "arth") {
      const segs = [[T.c[0] - 30, T.c[1], rx * 0.6, ry * 0.85], [T.c[0] + 35, T.c[1] - 5, rx * 0.5, ry * 0.75]];
      for (const [x, y, a, b] of segs) add(LAYER.torso, `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c.fill}" ${stroke(c)}${glowF(c)}/>` + material(r.torso.id, x, y, a, b, c));
      return;
    }
    const tilt = T.kind === "upright" ? m.lean : m.lean * 0.4;
    add(LAYER.torso, `<g transform="rotate(${tilt} ${T.c[0]} ${T.c[1] + ry})"><ellipse cx="${T.c[0]}" cy="${T.c[1] + m.bob}" rx="${rx}" ry="${ry}" fill="${c.fill}" ${stroke(c)}${glowF(c)}/>`
      + material(r.torso.id, T.c[0], T.c[1] + m.bob, rx, ry, c)
      + (c.edge ? `<ellipse cx="${T.c[0]}" cy="${T.c[1] + m.bob}" rx="${rx - 6}" ry="${ry - 6}" fill="none" stroke="${c.edge}" stroke-width="10" opacity=".3"/>` : "") + `</g>`);
    if (f.torso && f.upper) {
      const U = f.upper;
      add(LAYER.upper, `<ellipse cx="${U.c[0]}" cy="${U.c[1] + m.bob}" rx="${U.rx * sx * m.breathe}" ry="${U.ry * m.breathe}" fill="${c.fill}" ${stroke(c)}${glowF(c)}/>` + material(r.torso.id, U.c[0], U.c[1], U.rx, U.ry, c));
    }
  }

  function limb(r, pick, origin, lens, baseDeg, swing, near, kind) {
    const c = fillOf(r, pick);
    const col = near ? c.fill : shadeC(c.fill, -0.25);
    const L = lens.map((x) => x * r.limbLen);
    const a1 = baseDeg + swing, a2 = a1 + (kind === "hind_bird" ? -35 : kind === "fore_plain" || kind === "fore_dexter" ? -10 : 15), a3 = a2 + 60;
    const p1 = pt(origin, L[0], a1), p2 = pt(p1, L[1], a2);
    const p3 = pt(p2, L[2], kind === "hind_hoof" || kind === "hind_pillar" ? 90 : a3);
    const w = (kind === "hind_pillar" || kind === "fore_golem" ? 34 : kind === "hind_arth" || kind === "fore_mantis" ? 12 : 20) * (r.sizeScale < 0.8 ? 0.8 : 1);
    let s = `<path d="M${P(origin)} L${P(p1)} L${P(p2)}" fill="none" stroke="${c.line}" stroke-width="${w + 10}" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="M${P(origin)} L${P(p1)} L${P(p2)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${glowF(c)}/>`;
    const end = (d, fill = col) => (s += `<path d="${d}" fill="${fill}" ${stroke(c)}/>`);
    switch (kind) {
      case "fore_claw": case "hind_grip": for (let i = -1; i <= 1; i++) { const q = pt(p2, 22, a2 + 60 + i * 25); end(`M${P(p2)} L${P(q)} L${P(pt(q, 8, a2 + 140))} Z`, "#e8dcc0"); } break;
      case "fore_mantis": end(`M${P(p2)} Q${P(pt(p2, 70, a2 - 70))} ${P(pt(p2, 90, a2 + 20))} Q${P(pt(p2, 40, a2 - 10))} ${P(p2)} Z`, "#e8dcc0"); break;
      case "fore_pincer": end(`M${P(p2)} Q${P(pt(p2, 45, a2 - 40))} ${P(pt(p2, 55, a2))} L${P(pt(p2, 25, a2))} Q${P(pt(p2, 45, a2 + 40))} ${P(p2)} Z`); break;
      case "fore_tentacle": case "hind_fishtail": {
        const q1 = pt(p2, 40, a2 + 50 + 20 * Math.sin(S.t * 3)), q2 = pt(q1, 30, a2 + 110 + 25 * Math.sin(S.t * 3 + 1));
        s += `<path d="M${P(p2)} Q${P(q1)} ${P(q2)}" fill="none" stroke="${col}" stroke-width="${w * 0.7}" stroke-linecap="round"/>`;
        if (kind === "hind_fishtail") end(`M${P(q2)} l-22,10 l10,-26 z`);
        break;
      }
      case "fore_sucker": s += `<circle cx="${p2[0]}" cy="${p2[1]}" r="12" fill="#f0c4c4" ${stroke(c)}/>`; break;
      case "fore_wingarm": end(`M${P(origin)} L${P(p1)} L${P(p2)} L${P(pt(p2, 120, a2 + 80))} Q${P(pt(origin, 80, a1 + 70))} ${P([origin[0] - 60, origin[1] + 50])} Z`, shadeC(col, 0.15)); break;
      case "fore_golem": s += `<circle cx="${p2[0]}" cy="${p2[1]}" r="26" fill="${col}" ${stroke(c)}/>`; break;
      case "fore_bone": s += `<path d="M${P(origin)} L${P(p1)} L${P(p2)}" fill="none" stroke="#efe6d2" stroke-width="${w * 0.45}" stroke-linecap="round"/>`; break;
      case "hind_hoof": case "hind_pillar": end(`M${P([p3[0] - 14, p3[1] - 10])} L${P([p3[0] + 14, p3[1] - 10])} L${P([p3[0] + 16, p3[1]])} L${P([p3[0] - 16, p3[1]])} Z`, "#3e322a"); break;
      case "hind_web": end(`M${P(p2)} L${P([p2[0] + 30, p2[1] + 4])} L${P([p2[0] + 18, p2[1] + 14])} L${P([p2[0] - 6, p2[1] + 10])} Z`, shadeC(col, 0.2)); break;
      case "hind_root": for (let i = -1; i <= 1; i++) s += `<path d="M${P(p2)} q${i * 14},10 ${i * 26},${12 + Math.abs(i) * 4}" fill="none" stroke="#5b4630" stroke-width="7" stroke-linecap="round"/>`; break;
      case "hind_arth": break;
      default: s += `<path d="M${P(p2)} L${P(p3)}" stroke="${c.line}" stroke-width="${w * 0.8}" stroke-linecap="round"/>`;
    }
    for (const j of [origin, p1]) s += `<circle cx="${j[0]}" cy="${j[1]}" r="${w * 0.35}" fill="${col}" stroke="${c.line}" stroke-width="3"/>`;
    add(near ? LAYER.nearLimb : LAYER.farLimb, near ? s : `<g opacity=".85">${s}</g>`);
  }

  function drawLimbs(r, f, m) {
    const ch = r.chassis;
    if (r.hind && f.hip) {
      const n = r.limbs.hind;
      if (ch === "K3") {
        for (let i = 0; i < n / 2; i++) {
          const o = [f.hip[0] - 35 + i * 28, f.hip[1]];
          const ph = i % 2 ? m.step : m.step2;
          limb(r, r.hind, o, f.hindLen, -70 + i * 25 + ph * 0.5, 0, false, "hind_arth");
          limb(r, r.hind, [o[0] + 6, o[1] + 4], f.hindLen, -110 + i * 25 + ph * 0.5, 0, true, "hind_arth");
        }
      } else {
        const hips = ch === "K1" ? [f.hip] : ch === "K2N" ? [f.hip, f.frontHip] : [f.hip, f.shoulder];
        const extra = ch === "K1" ? n - 2 : Math.max(0, n - (ch === "K2" ? 4 : 4)) / 2;
        for (let k = 0; k < extra; k++) hips.splice(1, 0, [f.hip[0] + 40 + k * 30, f.hip[1]]);
        hips.forEach((h, i) => {
          const isFront = ch === "K2" && i === hips.length - 1;
          const pick = isFront && r.fore ? r.fore : r.hind;
          const kind = isFront && r.fore ? r.fore.id : r.hind.id;
          const len = isFront ? f.foreLen : f.hindLen;
          limb(r, pick, [h[0] - 8, h[1]], len, 90, (i % 2 ? m.step : m.step2), false, kind);
          limb(r, pick, h, len, 90, (i % 2 ? m.step2 : m.step), true, kind);
        });
      }
    }
    if (r.fore && ch !== "K2") {
      const n = r.limbs.fore;
      if (ch === "K5") {
        const base = r.variant === "octopus" ? [0, -150] : [0, -20];
        for (let i = 0; i < n; i++) {
          const ang = r.variant === "octopus" ? 40 + (i * 100) / (n - 1) : i < n / 2 ? 150 + i * 10 : 30 - (i - n / 2) * 10;
          limb(r, r.fore, [base[0] + Math.cos(rad(ang)) * 50, base[1] + 20], f.foreLen, ang + Math.sin(S.t * 2 + i) * 10, 0, i % 2 === 0, "fore_tentacle");
        }
        return;
      }
      const pairs = Math.max(1, Math.ceil(n / 2));
      for (let k = 0; k < pairs; k++) {
        const o = [f.shoulder[0] - k * 6, f.shoulder[1] + k * 22];
        const base = ch === "K3" ? 15 : ch === "K4" ? 60 : 95;
        limb(r, r.fore, [o[0] - 10, o[1]], f.foreLen, base, m.step * 0.6 - m.strike * 0.2, false, r.fore.id);
        if (n > 1 || k < pairs) limb(r, r.fore, o, f.foreLen, base - m.strike * 1.6, m.step2 * 0.6, true, r.fore.id);
      }
    }
  }

  function drawBack(r, f, m) {
    let root = f.wingRoot;
    if (r.back.shell) {
      const c = fillOf(r, r.back.shell), b = f.back, id = r.back.shell.id;
      const col = id === "back_shell" ? (r.back.shell.gene === "HT033" ? "#8b8a83" : "#6b7f3a") : c.fill;
      let s = "";
      if (id === "back_shell") { s = `<path d="M${b[0] - 95},${b[1] + 35} Q${b[0]},${b[1] - 90} ${b[0] + 95},${b[1] + 35} Z" fill="${c.element ? c.fill : col}" ${stroke(c)}${glowF(c)}/>` + `<path d="M${b[0] - 40},${b[1] - 10} l30,-20 l30,20 l-30,20 z" fill="none" stroke="${c.line}" stroke-width="4"/>`; root = [b[0] + 30, b[1] - 30]; }
      else if (id === "back_snail") { s = `<circle cx="${b[0]}" cy="${b[1] - 30}" r="60" fill="#d9b48a" ${stroke(c)}/><path d="M${b[0]},${b[1] - 30} m0,0 a10,10 0 1,1 10,10 a22,22 0 1,1 -22,-22 a36,36 0 1,1 36,36" fill="none" stroke="${c.line}" stroke-width="5"/>`; root = [b[0] + 20, b[1] - 85]; }
      else if (id === "back_spikes") { for (let i = 0; i < 5; i++) s += `<path d="M${b[0] - 60 + i * 28},${b[1] + 8} l12,${-38 - (i % 2) * 10 - m.strike * 0.3} l12,${38 + (i % 2) * 10}" fill="${c.element ? EL.get(r.back.shell.element).accent : "#e9e1cc"}" ${stroke(c)}/>`; }
      else if (id === "back_fin") s = `<path d="M${b[0] - 50},${b[1] + 10} Q${b[0] - 10},${b[1] - 90} ${b[0] + 40},${b[1] + 10} Z" fill="${c.fill}" ${stroke(c)}/>`;
      else if (id === "back_hump") { s = `<ellipse cx="${b[0]}" cy="${b[1] - 10}" rx="45" ry="38" fill="${c.fill}" ${stroke(c)}/>`; root = [b[0] - 40, b[1] - 20]; }
      else if (id === "back_crystal") for (let i = 0; i < 4; i++) s += `<path d="M${b[0] - 40 + i * 25},${b[1] + 6} l8,${-40 - i * 6} l8,${40 + i * 6} z" fill="#bfe7ff" ${stroke(c)} filter="url(#glow)"/>`;
      else if (id === "back_eggs") for (let i = 0; i < 5; i++) s += `<ellipse cx="${b[0] - 40 + i * 20}" cy="${b[1] - 8 - (i % 2) * 14}" rx="12" ry="15" fill="#f4ead2" ${stroke(c)}/>`;
      else if (id === "back_vent") s = `<path d="M${b[0] - 22},${b[1] + 5} L${b[0] - 12},${b[1] - 45} L${b[0] + 12},${b[1] - 45} L${b[0] + 22},${b[1] + 5} Z" fill="#4d3b33" ${stroke(c)}/><circle cx="${b[0]}" cy="${b[1] - 60 - 8 * Math.sin(S.t * 3)}" r="12" fill="#9b8d86" opacity=".6"/>`;
      else if (id === "back_flower") for (let i = 0; i < 5; i++) s += `<ellipse cx="${b[0] + 18 * Math.cos(i * 1.256)}" cy="${b[1] - 30 + 18 * Math.sin(i * 1.256)}" rx="14" ry="9" transform="rotate(${i * 72} ${b[0]} ${b[1] - 30})" fill="#f29ac0" ${stroke(c)}/>`;
      add(LAYER.shell, s);
    }
    if (r.back.wings) {
      const c = fillOf(r, r.back.wings), id = r.back.wings.id;
      const sc = r.chassis === "K3" ? 0.8 : 1;
      const wing = (near) => {
        const ang = -110 - m.flap + (near ? 0 : 12);
        const tip = pt(root, 180 * sc, ang), mid = pt(root, 120 * sc, ang - 35);
        const col = near ? c.fill : shadeC(c.fill, -0.25);
        let d;
        if (id === "back_wing_insect") d = `<ellipse cx="${(root[0] + tip[0]) / 2}" cy="${(root[1] + tip[1]) / 2}" rx="${95 * sc}" ry="${26 * sc}" transform="rotate(${ang} ${(root[0] + tip[0]) / 2} ${(root[1] + tip[1]) / 2})" fill="#dff3ff" opacity=".6" ${stroke(c)}/>`
          + `<ellipse cx="${(root[0] + mid[0]) / 2}" cy="${(root[1] + mid[1]) / 2}" rx="${70 * sc}" ry="${20 * sc}" transform="rotate(${ang - 35} ${(root[0] + mid[0]) / 2} ${(root[1] + mid[1]) / 2})" fill="#dff3ff" opacity=".6" ${stroke(c)}/>`;
        else if (id === "back_wing_feather") d = `<path d="M${P(root)} L${P(tip)} Q${P(pt(root, 150 * sc, ang - 30))} ${P(pt(root, 90 * sc, ang - 70))} Z" fill="${col}" ${stroke(c)}${glowF(c)}/>`
          + [0.3, 0.55, 0.8].map((k) => `<path d="M${P(pt(root, 170 * sc * k, ang))} l-16,30" stroke="${c.line}" stroke-width="3"/>`).join("");
        else {
          const big = id === "back_wing_dragon" ? 1.25 : 1;
          const t2 = pt(root, 200 * sc * big, ang);
          d = `<path d="M${P(root)} L${P(t2)} Q${P(pt(root, 140 * sc * big, ang - 30))} ${P(pt(root, 120 * sc * big, ang - 45))} Q${P(pt(root, 90 * sc * big, ang - 60))} ${P(pt(root, 70 * sc * big, ang - 80))} Z" fill="${col}" ${stroke(c)}${glowF(c)}/>`
            + `<path d="M${P(root)} L${P(t2)}" stroke="${c.line}" stroke-width="9"/>` + (big > 1 ? `<path d="M${P(t2)} l8,-14" stroke="#e8dcc0" stroke-width="6"/>` : "");
        }
        add(near ? LAYER.nearWing : LAYER.farWing, d);
      };
      wing(false); wing(true);
    }
  }

  function drawTail(r, f, m) {
    if (!r.tail) return;
    const c = fillOf(r, r.tail), id = r.tail.id;
    const segs = { tail_short: 1, tail_fan: 1, tail_abdomen: 1, tail_snake: 2, tail_fish: 2 }[id] ?? 4;
    if (id === "tail_abdomen") {
      const o = f.tail;
      add(LAYER.tail, `<ellipse cx="${o[0] - 55}" cy="${o[1] + 5 + 3 * Math.sin(S.t * 2)}" rx="${70 * r.scaleX}" ry="55" fill="${c.fill}" ${stroke(c)}${glowF(c)}/><path d="M${o[0] - 95},${o[1] - 20} q40,-12 80,0 M${o[0] - 100},${o[1] + 10} q45,-10 90,0" fill="none" stroke="${shadeC(c.fill, -0.35)}" stroke-width="4"/>`);
      return;
    }
    if (id === "tail_snake") { add(LAYER.tail, `<path d="M${P(f.tail)} l-40,8" stroke="${c.line}" stroke-width="22" stroke-linecap="round"/>`); return; }
    let p = f.tail, ang = f.tailDir + (r.chassis === "K1" ? -60 : 0);
    let path = `M${P(p)}`;
    const pts = [p];
    for (let i = 0; i < segs; i++) {
      ang += (id === "tail_scorpion" ? 38 : id === "tail_prehensile" ? 25 : 8) + m.sway * (i + 1) * 0.3 + (id === "tail_scorpion" ? -m.strike * 0.3 : 0);
      p = pt(p, (id === "tail_short" ? 30 : 38) * r.sizeScale, ang);
      pts.push(p); path += ` L${P(p)}`;
    }
    let s = `<path d="${path}" fill="none" stroke="${c.line}" stroke-width="${id === "tail_short" ? 28 : 22}" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="${path}" fill="none" stroke="${c.fill}" stroke-width="${id === "tail_short" ? 18 : 12}" stroke-linecap="round" stroke-linejoin="round"${glowF(c)}/>`;
    const e = pts[pts.length - 1];
    const end = (d, fill) => (s += `<path d="${d}" fill="${fill}" ${stroke(c)}/>`);
    if (id === "tail_club") s += `<circle cx="${e[0]}" cy="${e[1]}" r="22" fill="${c.fill}" ${stroke(c)}/>` + [0, 72, 144, 216, 288].map((a) => `<path d="M${P(pt(e, 20, a))} L${P(pt(e, 34, a))}" stroke="#e8dcc0" stroke-width="6"/>`).join("");
    else if (id === "tail_scorpion") end(`M${P(e)} Q${P(pt(e, 30, ang + 40))} ${P(pt(e, 42, ang + 100))} Q${P(pt(e, 18, ang + 60))} ${P(e)} Z`, c.element ? EL.get(r.tail.element).accent : "#c9a8e0");
    else if (id === "tail_fish") end(`M${P(e)} l-34,-26 l6,26 l-6,26 z`, c.fill);
    else if (id === "tail_flame") end(`M${P(e)} q-30,-10 -40,-40 q20,10 30,0 q-10,20 10,40 z`, "#f5b83d");
    else if (id === "tail_trident") [-30, 0, 30].forEach((d) => (s += `<path d="M${P(e)} L${P(pt(e, 30, ang + d))}" stroke="${c.line}" stroke-width="6"/>`));
    else if (id === "tail_fan") end(`M${P(f.tail)} L${P(pt(f.tail, 150, -150))} A150,150 0 0 1 ${P(pt(f.tail, 150, -60))} Z`, "#4fa3a0");
    else if (id === "tail_blade") end(`M${P(e)} l-10,-30 q30,10 30,40 z`, "#cfd6dc");
    else if (id === "tail_prehensile") s += `<circle cx="${e[0]}" cy="${e[1]}" r="10" fill="none" stroke="${c.line}" stroke-width="6"/>`;
    add(LAYER.tail, s);
  }

  function drawHead(r, h, base, scale, m, i) {
    const c = fillOf(r, h);
    const s = 70 * scale * r.headScale;
    const [x, y] = base;
    const jaw = m.jaw;
    let g = "";
    const el = (d) => (g += d);
    const eye = (ex, ey, rr = 0.12, color = r.mutations.includes("albino") ? "#d23b4a" : r.mutations.includes("melanin") ? "#e8c24a" : "#1d1a17") =>
      el(`<circle cx="${ex}" cy="${ey}" r="${s * rr}" fill="#fff" stroke="${c.line}" stroke-width="3"/><circle cx="${ex + s * 0.03}" cy="${ey}" r="${s * rr * 0.55}" fill="${h.element ? EL.get(h.element).glow : color}"/>`);
    switch (h.id) {
      case "head_beast":
        el(`<ellipse cx="${x}" cy="${y}" rx="${s * 0.55}" ry="${s * 0.48}" fill="${c.fill}" ${stroke(c)}/>`);
        el(`<path d="M${x + s * 0.2},${y - s * 0.15} L${x + s * 1.05},${y + s * 0.05} L${x + s * 0.95},${y + s * 0.22} L${x + s * 0.25},${y + s * 0.25} Z" fill="${c.fill}" ${stroke(c)}/>`);
        el(`<path d="M${x + s * 0.3},${y + s * 0.22} L${x + s * 0.9},${y + s * 0.25 + jaw} L${x + s * 0.3},${y + s * 0.4} Z" fill="${shadeC(c.fill, -0.15)}" ${stroke(c)}/>`);
        el(`<circle cx="${x + s * 1.02}" cy="${y + s * 0.08}" r="${s * 0.08}" fill="#1d1a17"/>`); eye(x + s * 0.25, y - s * 0.12); break;
      case "head_reptile": case "head_snake": {
        const long = h.id === "head_reptile" ? 1.15 : 0.85;
        el(`<path d="M${x - s * 0.45},${y - s * 0.2} Q${x},${y - s * 0.55} ${x + s * long},${y - s * 0.05} L${x + s * long},${y + s * 0.12} Q${x},${y + s * 0.2} ${x - s * 0.45},${y + s * 0.2} Z" fill="${c.fill}" ${stroke(c)}/>`);
        el(`<path d="M${x - s * 0.3},${y + s * 0.18} L${x + s * long * 0.9},${y + s * 0.15 + jaw} L${x - s * 0.2},${y + s * 0.36} Z" fill="${shadeC(c.fill, -0.15)}" ${stroke(c)}/>`);
        if (h.id === "head_reptile") el(`<path d="M${x - s * 0.1},${y - s * 0.32} l${s * 0.35},-${s * 0.05}" stroke="${c.line}" stroke-width="7"/>`);
        eye(x + s * 0.1, y - s * 0.18, 0.1); break;
      }
      case "head_insect":
        el(`<ellipse cx="${x}" cy="${y}" rx="${s * 0.5}" ry="${s * 0.42}" fill="${c.fill}" ${stroke(c)}/>`);
        el(`<path d="M${x + s * 0.05},${y - s * 0.35} q${s * 0.4},-${s * 0.6} ${s * 0.9},-${s * 0.55} M${x - s * 0.1},${y - s * 0.38} q${s * 0.2},-${s * 0.7} ${s * 0.7},-${s * 0.75}" fill="none" stroke="${c.line}" stroke-width="4"/>`);
        el(`<path d="M${x + s * 0.4},${y + s * 0.15} q${s * 0.35},${s * 0.05 + jaw * 0.3} ${s * 0.3},${s * 0.35} M${x + s * 0.35},${y + s * 0.25} q${s * 0.2},${s * 0.2} 0,${s * 0.35}" fill="none" stroke="${c.line}" stroke-width="6"/>`);
        el(`<ellipse cx="${x + s * 0.22}" cy="${y - s * 0.08}" rx="${s * 0.2}" ry="${s * 0.25}" fill="#3a2f4a" stroke="${c.line}" stroke-width="3"/>`); break;
      case "head_bird": case "head_owl":
        el(`<circle cx="${x}" cy="${y}" r="${s * 0.5}" fill="${c.fill}" ${stroke(c)}/>`);
        el(`<path d="M${x + s * 0.38},${y - s * 0.1} Q${x + s * 1},${y} ${x + s * 0.45},${y + s * 0.32} Z" fill="#e2a83a" ${stroke(c)}/>`);
        eye(x + s * 0.18, y - s * 0.15, h.id === "head_owl" ? 0.22 : 0.12); break;
      case "head_fish":
        el(`<ellipse cx="${x + s * 0.2}" cy="${y}" rx="${s * 0.75}" ry="${s * 0.45}" fill="${c.fill}" ${stroke(c)}/><circle cx="${x + s * 0.9}" cy="${y + s * 0.08}" r="${s * 0.1 + jaw * 0.2}" fill="#3a2a2a"/><path d="M${x - s * 0.1},${y - s * 0.2} q${s * 0.12},${s * 0.2} 0,${s * 0.4}" fill="none" stroke="${c.line}" stroke-width="4"/>`);
        eye(x + s * 0.5, y - s * 0.12, 0.13); break;
      case "head_sensor":
        el(`<circle cx="${x}" cy="${y}" r="${s * 0.48}" fill="${c.fill}" ${stroke(c)}/><path d="M${x + s * 0.4},${y + s * 0.05} q${s * 0.6},${s * 0.1} ${s * 0.55},${s * 0.8}" fill="none" stroke="${c.line}" stroke-width="${s * 0.26}" stroke-linecap="round"/><path d="M${x + s * 0.4},${y + s * 0.05} q${s * 0.6},${s * 0.1} ${s * 0.55},${s * 0.8}" fill="none" stroke="${c.fill}" stroke-width="${s * 0.17}" stroke-linecap="round"/>`); break;
      case "head_skull":
        el(`<circle cx="${x}" cy="${y}" r="${s * 0.5}" fill="#efe6d2" ${stroke(c)}/><path d="M${x + s * 0.1},${y + s * 0.3} h${s * 0.5} v${s * 0.15 + jaw * 0.3} h-${s * 0.5} z" fill="#efe6d2" ${stroke(c)}/><circle cx="${x + s * 0.2}" cy="${y - s * 0.05}" r="${s * 0.14}" fill="#1d1a17"/><circle cx="${x + s * 0.22}" cy="${y - s * 0.05}" r="${s * 0.05}" fill="#d23b4a"/>`); break;
      case "head_mushroom":
        el(`<rect x="${x - s * 0.25}" y="${y - s * 0.1}" width="${s * 0.5}" height="${s * 0.6}" rx="${s * 0.15}" fill="#efe6d2" ${stroke(c)}/><path d="M${x - s * 0.7},${y} Q${x},${y - s * 0.95} ${x + s * 0.7},${y} Z" fill="${c.fill}" ${stroke(c)}/><circle cx="${x - s * 0.2}" cy="${y - s * 0.35}" r="${s * 0.09}" fill="#fff"/><circle cx="${x + s * 0.2}" cy="${y - s * 0.25}" r="${s * 0.07}" fill="#fff"/>`);
        eye(x + s * 0.1, y + s * 0.15, 0.08); break;
      default:
        el(`<circle cx="${x}" cy="${y}" r="${s * 0.45}" fill="${c.fill}" ${stroke(c)}/>`); eye(x + s * 0.2, y - s * 0.05, 0.1);
        el(`<path d="M${x + s * 0.15},${y + s * 0.22} q${s * 0.12},${s * 0.06 + jaw * 0.2} ${s * 0.22},0" fill="none" stroke="${c.line}" stroke-width="4"/>`);
    }
    // phụ kiện
    const acc = (c.accent) || "#e8dcc0";
    for (const x0 of h.extras) {
      const tier = 1 + (x0.tier - 1) * 0.25;
      switch (x0.id) {
        case "hx_horn": el(`<path d="M${x + s * 0.05},${y - s * 0.4} Q${x + s * 0.1},${y - s * (0.9 * tier)} ${x - s * 0.25 * tier},${y - s * 1.05 * tier} Q${x + s * 0.0},${y - s * 0.7} ${x - s * 0.15},${y - s * 0.35} Z" fill="${h.element ? acc : "#e8dcc0"}" ${stroke(c)}/>`); break;
        case "hx_antler": el(`<path d="M${x - s * 0.05},${y - s * 0.4} l-${s * 0.2},-${s * 0.6} m${s * 0.08},${s * 0.25} l-${s * 0.3},-${s * 0.1} m${s * 0.15},-${s * 0.25} l${s * 0.15},-${s * 0.25}" fill="none" stroke="#8a6a44" stroke-width="7" stroke-linecap="round"/>`); break;
        case "hx_comb": el(`<path d="M${x - s * 0.2},${y - s * 0.42} q${s * 0.1},-${s * 0.35} ${s * 0.18},0 q${s * 0.1},-${s * 0.3} ${s * 0.18},0" fill="#d93b3b" ${stroke(c)}/>`); break;
        case "hx_bonecrown": for (let k = 0; k < 4; k++) el(`<path d="M${x - s * 0.35 + k * s * 0.2},${y - s * 0.38} l${s * 0.08},-${s * 0.3} l${s * 0.08},${s * 0.3}" fill="#efe6d2" ${stroke(c)}/>`); break;
        case "hx_mushcap": el(`<path d="M${x - s * 0.45},${y - s * 0.3} Q${x},${y - s * 0.95} ${x + s * 0.45},${y - s * 0.3} Z" fill="#c94a4a" ${stroke(c)}/>`); break;
        case "hx_ear": el(`<path d="M${x - s * 0.25},${y - s * 0.3} L${x - s * 0.45},${y - s * (x0.tier > 1 ? 1.05 : 0.85)} L${x},${y - s * 0.42} Z" fill="${c.fill}" ${stroke(c)}/>`); break;
        case "hx_finear": el(`<path d="M${x - s * 0.35},${y - s * 0.05} l-${s * 0.45},-${s * 0.3} l${s * 0.1},${s * 0.25} l-${s * 0.1},${s * 0.25} z" fill="${h.element ? EL.get(h.element).accent : shadeC(c.fill, 0.2)}" ${stroke(c)}/>`); break;
        case "hx_fang": el(`<path d="M${x + s * 0.5},${y + s * 0.22} l${s * 0.04},${s * 0.18 * tier} l${s * 0.06},-${s * 0.18 * tier} z" fill="#fff" ${stroke(c)}/>`); break;
        case "hx_tongue": el(`<path d="M${x + s * 0.5},${y + s * 0.25} q${s * 0.4},${s * 0.1} ${s * 0.7},-${s * 0.05}" fill="none" stroke="#c9566a" stroke-width="7" stroke-linecap="round"/>`); break;
        case "hx_whisker": el(`<path d="M${x + s * 0.6},${y + s * 0.15} q${s * 0.4},-${s * 0.1} ${s * 0.7},${s * 0.1} M${x + s * 0.6},${y + s * 0.2} q${s * 0.4},${s * 0.1} ${s * 0.65},${s * 0.3}" fill="none" stroke="${c.line}" stroke-width="3"/>`); break;
        case "hx_eye3": el(`<ellipse cx="${x + s * 0.1}" cy="${y - s * 0.32}" rx="${s * 0.1}" ry="${s * 0.07}" fill="#fff6c0" stroke="${c.line}" stroke-width="3" filter="url(#glow)"/>`); break;
      }
    }
    if (h.element) {
      const e = EL.get(h.element);
      el(`<circle cx="${x + s * 0.9}" cy="${y - s * 0.2}" r="${6 + 3 * Math.sin(S.t * 4 + i)}" fill="${e.glow}" opacity=".8" filter="url(#glow)"/>`);
    }
    add(LAYER.head, `<g>${g}</g>`);
  }

  function drawHeads(r, f, m) {
    const n = r.heads.length;
    const fan = [...D.chassis.neckFan].reverse().find((x) => x.heads <= n) || D.chassis.neckFan[0];
    const neckC = fillOf(r, r.torso);
    const segLen = 34 * r.sizeScale;
    const order = r.heads.map((h, i) => i).sort((a, b) => (a === 0 ? 1 : b === 0 ? -1 : b - a)); // đầu chính vẽ sau cùng (gần nhất)
    const pos = [];
    for (let i = 0; i < n; i++) {
      const k = n === 1 ? 0 : i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2);
      const row = fan.rows > 1 && i > 4 ? 1 : 0;
      const ang = f.neckDir + (n > 1 ? (k * fan.spread) / Math.max(1, n - 1) : 0) + Math.sin(S.t * 1.8 + i * 0.9) * 4 + m.strike * (i === 0 ? 0.4 : 0);
      let p = [f.neck[0] - row * 12, f.neck[1] + m.bob + row * 10];
      const count = r.neck ? Math.max(r.neck.count, 1) + (r.neck.lift || 0) : 0;
      const pts = [p];
      for (let s = 0; s < count; s++) { p = pt(p, segLen * (i === 0 ? 1 : 0.9), ang + Math.sin(S.t * 1.5 + s * 0.6 + i) * 4 * (s + 1) * 0.3); pts.push(p); }
      if (count && r.neck && r.neck.segment) {
        const w = 34 * r.sizeScale * (i === 0 ? 1 : 0.85);
        add(LAYER.neck, `<path d="M${pts.map(P).join(" L")}" fill="none" stroke="${neckC.line}" stroke-width="${w + 10}" stroke-linecap="round" stroke-linejoin="round"/><path d="M${pts.map(P).join(" L")}" fill="none" stroke="${neckC.fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
      pos[i] = { p: pt(p, 18, ang), scale: (r.heads[i].scalePct / 100) };
    }
    if (r.neck && r.neck.mane) {
      const b = f.neck;
      add(LAYER.neck + 0.5, `<path d="M${b[0] - 45},${b[1] + 35} Q${b[0] - 30},${b[1] - 55} ${b[0] + 40},${b[1] - 25} Q${b[0] + 30},${b[1] + 30} ${b[0] - 45},${b[1] + 35} Z" fill="${shadeC(speciesColor(r), -0.3)}" stroke="#1d1a17" stroke-width="6"/>`);
    }
    for (const i of order) drawHead(r, r.heads[i], pos[i].p, pos[i].scale, m, i);
  }

  function render(r, opts = {}) {
    out.length = 0;
    const f = FRAMES[r.chassis];
    const m = motion(r, S.t);
    drawTorso(r, f, m); drawLimbs(r, f, m); drawBack(r, f, m); drawTail(r, f, m); drawHeads(r, f, m);
    out.sort((a, b) => a[0] - b[0]);
    const k = r.sizeScale;
    const metallic = r.mutations.includes("metallic") ? `<rect x="${-400 + ((S.t * 200) % 800)}" y="-520" width="40" height="560" fill="#fff" opacity=".25" transform="skewX(-20)"/>` : "";
    const body = out.map((x) => x[1]).join("");
    const size = opts.size || 520;
    return `<svg viewBox="-330 -560 660 600" width="${size}" height="${size * 600 / 660}" xmlns="http://www.w3.org/2000/svg">
<defs><filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<ellipse cx="0" cy="4" rx="${170 * k}" ry="16" fill="#000" opacity=".15"/>
<g transform="scale(${k})">${body}${metallic}</g></svg>`;
  }

  // ---------- dữ liệu → kết quả ----------
  function current() {
    const codes = [...BASE, S.plan, S.color, ...S.genes];
    const r = L.resolveParts(codes, ctx, { undead: S.undead });
    if (S.manual) Object.assign(r, applyManual(r, S.manual));
    return r;
  }
  function applyManual(r, man) {
    const o = structuredClone(r);
    for (const [k, v] of Object.entries(man)) {
      if (!v) continue;
      if (k === "head") o.heads.forEach((h) => (h.id = v));
      else if (k === "shell" || k === "wings") o.back[k] = v === "-" ? null : { id: v, tier: 1 };
      else o[k] = v === "-" ? null : { ...(o[k] || {}), id: v, tier: (o[k] && o[k].tier) || 1 };
    }
    return o;
  }

  // ---------- giao diện ----------
  function geneLabel(c) { const g = G.get(c); return `${c} ${g ? g.name : "?"}`; }
  function buildControls() {
    $("#plan").innerHTML = D.chassis.plans.map((p) => `<option value="${p.plan}">${p.chassis} ${esc(p.name)}${p.variant ? " (" + p.variant + ")" : ""} · ${geneLabel(p.plan)}</option>`).join("");
    $("#plan").value = S.plan;
    $("#color").innerHTML = Object.keys(D.palette).map((c) => `<option value="${c}">${geneLabel(c)}</option>`).join("");
    $("#color").value = S.color;
    const slots = [["torso", "Thân", (p) => p.slot === "torso"], ["head", "Đầu", (p) => p.slot === "head"], ["fore", "Chi trước", (p) => p.slot === "fore"],
      ["hind", "Chi sau", (p) => p.slot === "hind"], ["shell", "Lưng-vỏ", (p) => p.layer === "shell"], ["wings", "Lưng-cánh", (p) => p.layer === "wing"], ["tail", "Đuôi", (p) => p.slot === "tail"]];
    $("#manual").innerHTML = slots.map(([k, n, f]) => `<label>${n} <select data-slot="${k}"><option value="">theo gene</option><option value="-">(không có)</option>${D.parts.filter(f).map((p) => `<option value="${p.id}">${esc(p.name)} · GĐ${p.stage}</option>`).join("")}</select></label>`).join("");
    $("#manual").addEventListener("change", (e) => {
      const sel = e.target; S.manual = S.manual || {}; S.manual[sel.dataset.slot] = sel.value; draw();
    });
    renderGeneList();
  }
  function renderGeneList() {
    const q = S.filter.toLowerCase();
    $("#genes").innerHTML = PICKABLE.filter((c) => !q || geneLabel(c).toLowerCase().includes(q) || S.genes.has(c))
      .map((c) => `<label class="g${S.genes.has(c) ? " on" : ""}"><input type="checkbox" value="${c}"${S.genes.has(c) ? " checked" : ""}> ${esc(geneLabel(c))} <small>${esc(G.get(c).rarity)}</small></label>`).join("");
  }
  function info(r) {
    const name = (p) => (p ? `${esc(ctx.byId.get(p.id)?.name ?? p.id)}${p.gene ? ` <small>(${esc(geneLabel(p.gene))})</small>` : " <small>(mặc định)</small>"}${p.element ? ` <b class="el" style="background:${EL.get(p.element).base}">${esc(EL.get(p.element).name)} ${Math.round((p.elementWeight || 0) * 100)}%</b>` : ""}` : "—");
    const rows = [["Khung", `${r.chassis}${r.variant ? " " + r.variant : ""}${r.upperHuman ? " + thân trên người" : ""} · cỡ ${r.size} ×${r.sizeScale}`], ["Thân", name(r.torso)],
      ...r.heads.map((h, i) => [`Đầu ${i + 1} (${h.scalePct}%)`, name(h) + (h.extras.length ? "<br>↳ " + h.extras.map((x) => esc(ctx.byId.get(x.id).name)).join(", ") : "")]),
      ["Cổ", r.neck ? `${r.neck.count} đốt ${esc(r.neck.segment || "")}${r.neck.lift ? ", ngóc +" + r.neck.lift : ""}${r.neck.mane ? ", có bờm" : ""}` : "—"],
      ["Chi trước", name(r.fore) + ` ×${r.limbs.fore}`], ["Chi sau", name(r.hind) + ` ×${r.limbs.hind}`],
      ["Lưng-vỏ", name(r.back.shell)], ["Lưng-cánh", name(r.back.wings)], ["Đuôi", name(r.tail)],
      ["Màu", `${esc(geneLabel(r.tint))}${r.pattern ? ", hoa văn " + esc(geneLabel(r.pattern)) : ""}${r.mutations.length ? ", đột biến: " + r.mutations.join(", ") : ""}`],
      ["Nguyên tố", r.elements.map((e) => esc(EL.get(e).name)).join(", ") || "—"],
      ["Không hiện", r.unshown.map((c) => esc(geneLabel(c))).join(", ") || "—"]];
    return `<table>${rows.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join("")}</table><p class="key">${esc(L.partsKey(r))}</p>`;
  }
  let last;
  function draw() { last = current(); $("#info").innerHTML = info(last); }
  function frame(ts) {
    S.t = ts / 1000;
    if (last) $("#stage").innerHTML = render(last);
    requestAnimationFrame(frame);
  }

  // 100 tổ hợp ngẫu nhiên (theo seed, để so lại được)
  function grid() {
    let seed = Number($("#seed").value) || 1;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const pool = D.genes.filter((g) => g.role === "Đặc trưng");
    const cards = []; const keys = new Set();
    const keepT = S.t; S.t = 0; const keepAnim = S.anim; S.anim = "idle";
    for (let i = 0; i < 100; i++) {
      const plan = D.chassis.plans[Math.floor(rnd() * D.chassis.plans.length)].plan;
      const color = Object.keys(D.palette)[Math.floor(rnd() * 15)];
      const genes = new Set(); const n = 10 + Math.floor(rnd() * 20);
      for (let k = 0; k < n; k++) genes.add(pool[Math.floor(rnd() * pool.length)].code);
      // gene loại trùng dòng/xung đột chỉ ảnh hưởng chỉ số; trang này chỉ thử ghép hình nên dùng thẳng
      const r = L.resolveParts([...BASE, plan, color, ...genes], ctx);
      keys.add(L.partsKey(r));
      cards.push(`<div class="card" title="${esc([...genes].map(geneLabel).join(", "))}">${render(r, { size: 150 })}<small>${r.chassis} · ${esc(r.heads[0].id.replace("head_", ""))}${r.heads.length > 1 ? "×" + r.heads.length : ""} · ${esc((r.tail || { id: "-" }).id.replace("tail_", ""))}</small></div>`);
    }
    S.t = keepT; S.anim = keepAnim;
    $("#grid").innerHTML = `<p>${keys.size} tổ hợp khác nhau trong 100 con (seed ${esc($("#seed").value)}).</p>` + cards.join("");
  }

  // Kéo pivot cho ảnh mảnh thật: nạp PNG, kéo chấm, tải part.json
  function pivotTool() {
    const cv = $("#pv"), g = cv.getContext("2d");
    let img = null, pivot = [0, 0], child = null, drag = null;
    const paint = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      if (!img) { g.fillStyle = "#888"; g.fillText("Chọn ảnh PNG của một đoạn mảnh", 20, 30); return; }
      g.drawImage(img, 0, 0);
      const dot = (p, col) => { g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = "#000"; g.stroke(); };
      dot(pivot, "#ff3b6b"); if (child) dot(child, "#2fb3ff");
      $("#pvout").value = JSON.stringify({ name: $("#pvname").value, file: $("#pvname").value, pivot: pivot.map(Math.round), ...(child ? { childAt: child.map(Math.round) } : {}) });
    };
    $("#pvfile").addEventListener("change", (e) => {
      const f = e.target.files[0]; if (!f) return;
      const im = new Image(); im.onload = () => { img = im; cv.width = im.width; cv.height = im.height; pivot = [im.width / 2, 12]; child = [im.width / 2, im.height - 12]; paint(); };
      im.src = URL.createObjectURL(f);
    });
    const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height]; };
    cv.addEventListener("pointerdown", (e) => { const p = at(e); drag = child && Math.hypot(p[0] - child[0], p[1] - child[1]) < Math.hypot(p[0] - pivot[0], p[1] - pivot[1]) ? "child" : "pivot"; });
    cv.addEventListener("pointermove", (e) => { if (!drag) return; const p = at(e); if (drag === "child") child = p; else pivot = p; paint(); });
    addEventListener("pointerup", () => (drag = null));
    $("#pvname").addEventListener("input", paint);
    paint();
  }

  buildControls();
  $("#plan").addEventListener("change", (e) => { S.plan = e.target.value; draw(); });
  $("#color").addEventListener("change", (e) => { S.color = e.target.value; draw(); });
  $("#undead").addEventListener("change", (e) => { S.undead = e.target.checked; draw(); });
  $("#filter").addEventListener("input", (e) => { S.filter = e.target.value; renderGeneList(); });
  $("#genes").addEventListener("change", (e) => { const c = e.target.value; e.target.checked ? S.genes.add(c) : S.genes.delete(c); draw(); renderGeneList(); });
  document.querySelectorAll("[data-anim]").forEach((b) => b.addEventListener("click", () => { S.anim = b.dataset.anim; }));
  $("#clear").addEventListener("click", () => { S.genes.clear(); S.manual = null; document.querySelectorAll("#manual select").forEach((s) => (s.value = "")); draw(); renderGeneList(); });
  $("#gridbtn").addEventListener("click", grid);
  pivotTool();
  draw();
  requestAnimationFrame(frame);
  window.__render = (codes, opts) => render(L.resolveParts(codes, ctx, opts || {}));
})();

import type { ComposedVisual } from "@gameque/shared";
import { shadeHex, type Rig } from "./rig.js";

/** Mẫu cánh vẽ tay: chỉ dựng khi nướng texture, không chạy hình học trong mỗi khung hình. */
export function anatomicalWing(v: ComposedVisual, r: Rig, id: string, far: boolean): string {
  const kind = v.wingKind;
  if (!kind) return "";
  const C = r.colors, ink = C.outline;
  const key = `${id}-wing-${far ? "far" : "near"}`;
  const feather = kind === "feather" || kind === "fallen";
  const pale = kind === "feather";
  const color = pale ? "#e7e2cd" : kind === "fallen" ? "#615a72" : kind === "bat" ? "#98796e" : C.line;
  const light = shadeHex(color, pale ? 22 : 26), dark = shadeHex(color, -26);
  const o: string[] = [
    `<defs><linearGradient id="${key}" x1=".1" y1="0" x2=".8" y2="1"><stop stop-color="${light}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>`,
  ];
  const path = (d: string, fill: string, width = .7, opacity = 1) => `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
  const line = (d: string, color = ink, width = .65, alpha = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${alpha}"/>`;
  if (feather) {
    // Vai → khuỷu → cổ tay; lông bay xếp quạt phía sau cổ tay.
    o.push(path("M1,3 Q-6,4 -12,-5 Q-22,-16 -25,-33 Q-34,-38 -48,-44 Q-44,-24 -36,-10 Q-24,8 -9,11 Q-2,11 1,3 Z", `url(#${key})`));
    // Các lông bay riêng có sống lông, chóp cong; giới hạn cố định 10 chiếc mỗi bên.
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const x = -25 + 15 * t, y = -32 + 34 * t;
      const tx = -52 + 23 * t, ty = -48 + 56 * t;
      o.push(path(`M${x},${y} Q${tx + 7},${ty - 4} ${tx},${ty} Q${tx - 1},${ty + 6} ${x - 3},${y + 5} Q${x + 2},${y + 5} ${x},${y} Z`, `url(#${key})`, .55));
      o.push(line(`M${x - 1},${y + 2} Q${tx + 8},${ty + 5} ${tx + 2},${ty + 1}`, pale ? "#a9a48c" : "#aaa0b7", .42, .65));
    }
    o.push(path("M0,2 Q-11,-2 -16,-15 Q-22,-24 -25,-33 Q-28,-34 -31,-31 Q-28,-14 -20,-4 Q-10,9 -1,7 Z", `url(#${key})`, .8));
    for (let i = 0; i < 6; i++) {
      const x = -5 - i * 3.6, y = 1 - i * 4.8;
      o.push(line(`M${x + 1},${y - 3} q-5,0 -6,4 q3,1 5,-1`, pale ? "#a8a186" : "#ada1be", .55, .75));
    }
    o.push(line("M-2,1 Q-15,-5 -22,-23", light, 1.2, .8));
  } else if (kind === "insect") {
    o.push(path("M0,0 Q-23,-36 -52,-35 Q-59,-23 -39,-12 Q-20,-4 0,0 Z", "#c9e0d9", .6, .78));
    o.push(path("M0,2 Q-23,-9 -44,2 Q-44,16 -22,14 Q-10,10 0,2 Z", "#c8d9bd", .6, .85));
    for (const d of ["M0,0 Q-24,-15 -51,-32", "M-15,-7 L-22,-23 L-34,-16", "M-30,-16 L-38,-29 L-44,-22", "M-3,3 Q-24,3 -41,5", "M-16,3 L-23,11", "M-27,4 L-31,11"]) o.push(line(d, "#729b8d", .45, .85));
  } else {
    const dragon = kind === "dragon";
    const membrane = dragon
      ? "M0,3 Q-7,-7 -15,-17 L-25,-41 L-53,-49 Q-48,-36 -54,-24 Q-39,-25 -43,-8 Q-27,-11 -29,7 Q-13,0 -9,13 Q-3,10 0,3 Z"
      : "M0,4 L-13,-13 L-25,-30 L-51,-35 Q-44,-24 -49,-15 Q-35,-20 -38,-1 Q-23,-9 -24,10 Q-12,3 -9,14 Q-2,9 0,4 Z";
    o.push(path(membrane, `url(#${key})`, .85));
    o.push(path(dragon ? "M-25,-39 L-53,-49 Q-47,-35 -54,-24 Q-39,-25 -43,-8 Q-38,-25 -25,-39 Z" : "M-25,-29 L-51,-35 Q-44,-24 -49,-15 Q-35,-20 -38,-1 Z", dark, 0, .26));
    const ribs = dragon
      ? ["M0,3 Q-8,-9 -15,-17 L-25,-41 L-53,-49", "M-25,-40 Q-38,-34 -54,-24", "M-25,-40 Q-27,-22 -43,-8", "M-25,-40 Q-16,-17 -29,7", "M-15,-17 Q-6,-6 -9,13"]
      : ["M0,3 Q-8,-5 -13,-13 L-25,-30 L-51,-35", "M-25,-29 Q-35,-23 -49,-15", "M-25,-29 Q-24,-11 -38,-1", "M-25,-29 Q-12,-12 -24,10", "M-13,-13 Q-5,-4 -9,14"];
    for (const d of ribs) {
      o.push(line(d, ink, 1.65));
      o.push(line(d, shadeHex(C.line, 37), .75));
    }
    o.push(path(dragon ? "M-25,-40 Q-29,-48 -24,-49 L-22,-42 Z" : "M-25,-29 Q-29,-35 -25,-38 L-22,-31 Z", "#ded0aa", .6));
    // Nếp màng ở mép sau; chỉ dùng nét mảnh để đọc rõ khi thu nhỏ.
    for (const d of dragon ? ["M-44,-24 Q-39,-30 -33,-34", "M-34,-9 Q-30,-20 -28,-27", "M-20,3 Q-17,-5 -18,-12"] : ["M-40,-16 Q-34,-20 -30,-23", "M-29,-1 Q-25,-8 -25,-15", "M-17,7 L-15,-3"]) o.push(line(d, light, .55, .65));
  }
  const at = r.j.wingBase;
  const deg = (r.jointRot.wingBase ?? 0) + (far ? 19 : -3);
  // Cánh xa ngắn hơn và cao hơn; cả hai gốc vẫn bám ở bả vai.
  return `<g data-wing-kind="${kind}" data-wing-side="${far ? "far" : "near"}" transform="translate(${at[0] + (far ? -1.5 : 0)},${at[1] - (far ? 2 : 0)}) rotate(${deg}) scale(${r.scale*(far ? .82 : 1)},${r.scale*(far ? .92 : 1)})" opacity="${far ? .72 : 1}">${o.join("")}</g>`;
}

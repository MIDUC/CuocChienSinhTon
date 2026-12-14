/**
 * Vẽ người que từ bộ xương. Giai đoạn 3 sẽ đọc gene loại Bộ phận/Hình ảnh để thêm xương, đổi màu, nét.
 */
import { Graphics } from "pixi.js";

export interface StickStyle {
  color: number;
  width: number;
  headRadius: number;
}

export function drawStickman(style: StickStyle): Graphics {
  const g = new Graphics();
  const { color, width, headRadius: r } = style;
  g.circle(0, -60 - r, r).stroke({ color, width });
  g.moveTo(0, -60).lineTo(0, -20); // thân
  g.moveTo(0, -50).lineTo(-18, -32).moveTo(0, -50).lineTo(18, -32); // tay
  g.moveTo(0, -20).lineTo(-12, 0).moveTo(0, -20).lineTo(12, 0); // chân
  g.stroke({ color, width });
  return g;
}

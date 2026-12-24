import { Container, Graphics, Sprite } from "pixi.js";
import { CELL_HW as W, CELL_HH as H, prng } from "../render/plots.js";
import { drawGround } from "./art.js";
import { hasLandscape, scene } from "./illustrations.js";

function prop(parent: Container, id: number, x: number, y: number, width: number) {
  if (!hasLandscape()) return;
  const s = new Sprite(scene(id));
  s.anchor.set(.5, 1); s.scale.set(width / s.width); s.position.set(x, y);
  parent.addChild(s);
}

/** Vẽ một mảnh đất 10 × 10. Chừa dải đất màu cát giữa các vạt cỏ làm đường đi. */
export function landscape(terrain: string, owned: boolean, season: number, variant: number) {
  const c = new Container(), g = new Graphics(), rand = prng(variant * 97 + 5);
  const grass = [0xc1d895, 0xaccc86, 0xdbc585, 0xd5e0ca][season % 4]!;
  c.addChild(g);
  g.poly([-98,0,0,-49,98,0,0,49]).fill(owned ? 0xe9d7ad : {color:0xb3c999, alpha:.48});
  for (let r = 0; r < 20; r++) for (let i = 0; i < 10; i++) {
    const j = r - i; if (j < 0 || j > 9) continue;
    const x = (i-j)*W, y = (r-9)*H;
    if (owned) {
      const w = W * (.88 + rand()*.07), h = H * (.88 + rand()*.07);
      g.poly([x-w,y,x,y-h,x+w,y,x,y+h]).fill({color:grass,alpha:.68 + rand()*.31});
    }
    for (let k = 0; k < 9; k++) {
      const a = rand() - .5, b = rand() - .5;
      g.ellipse(x+(a-b)*W, y+(a+b)*H, .3+rand()*.95, .13+rand()*.4)
        .fill({ color: k % 2 ? 0x698551 : 0xfff5cf, alpha:.07 + rand()*.2 });
    }
    if (owned) {
      if (rand() < .42) prop(c, 8 + Math.floor(rand()*3), x+rand()*4-2,y+1,1.5+rand()*3);
    } else if (r > 2 && r < 17 && Math.abs(x)<74 && rand()<.32) {
      prop(c, rand()<.4 ? 8 : 4 + Math.floor(rand()*4), x,y,7+rand()*10);
    }
  }
  if (!owned) {
    const id = terrain === "HO" ? 12 : terrain === "NUI_DA" ? 0 : terrain === "DONG_CO" ? 6 : variant === 1 ? 1 : 15;
    prop(c,id,0,21,id===0 ? 94 : id===6 ? 34 : id===15 ? 39 : 58);
    prop(c,variant===2 ? 6 : 4,-43,12,23);
    prop(c,5,38,9,21);
  }
  return c;
}

export function patch(kind: number, vein: boolean, built: boolean, variant: number) {
  const c = new Container();
  if (!hasLandscape()) {
    const g = new Graphics(); drawGround(g, kind as 0 | 1 | 2, vein, built, variant); return g;
  }
  if (kind === 1) prop(c,variant === 2 ? 13 : 12,0,4.3,15);
  if (kind === 2) prop(c,built ? 3 : 2 + variant % 2,0,3.6,built ? 11 : 13);
  if (vein) prop(c,14,-4,1,5);
  return c;
}

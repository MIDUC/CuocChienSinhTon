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

/** Nối nước theo cạnh chung, kể cả khi hai ô thuộc hai mảnh khác nhau.
 * Vẽ hết bờ trước rồi phủ nước để không còn đường ngăn giữa lòng sông. */
export function streams(cells: readonly [number, number][], wet: (i: number, j: number) => boolean) {
  const layer = new Container(), water = new Graphics(), detail = new Graphics();
  layer.addChild(water, detail);
  // Vẽ trong hệ ô vuông rồi chiếu xuống mặt đất nghiêng 2:1.
  const side = 16;
  water.rotation = Math.PI / 4;
  water.scale.set(Math.SQRT2 * W / side);
  layer.scale.y = H / W;
  for (const [margin, color] of [[.045,0x948262],[.083,0xe1cc93],[.108,0x599d91],[.14,0x72bfb5],[.21,0x57afa9]] as const) {
    for (const [i,j] of cells) {
      const x = (i+.5)*side, y = (j+.5)*side, radius = (.5-margin)*side;
      const right = wet(i+1,j), down = wet(i,j+1);
      // Chỉ kéo dải nước sang ô thật sự thông nhau, không lấn góc đất ở khúc cua.
      water.roundRect(x-radius, y-radius, radius*2, radius*2, radius*.78).fill(color);
      if (right) water.rect(x,y-radius,side,2*radius).fill(color);
      if (down) water.rect(x-radius,y,2*radius,side).fill(color);
      if (right && down && wet(i+1,j+1)) water.rect(x,y,side,side).fill(color);
    }
  }
  for (const [i,j] of cells) {
    const x = (i-j)*W, y = (i+j+1)*W, rnd = prng(271 + i*179 + j*419);
    for (let n=0;n<13;n++) {
      const a=x+rnd()*7-3.5,b=y+rnd()*7-3.5;
      detail.ellipse(a,b,.6+rnd()*2,.25+rnd()*.88).fill({color:n%2 ? 0x217e7a : 0xd0ebcb,alpha:.09});
    }
    for (let n=0;n<5;n++) {
      const a=x+rnd()*6-3,b=y+rnd()*5-2.5;
      detail.moveTo(a-1,b).quadraticCurveTo(a,b+.44,a+1.1,b-.1)
        .stroke({width:.18, color:0xe4fff3, alpha:.35+rnd()*.5});
    }
    if (rnd() < .27) {
      for (let n=0;n<3;n++) detail.circle(x+1.3*n-1,y+n%2,1).fill(n===0 ? 0x5b9a67 : 0x87b666);
      detail.circle(x,y,.63).fill(0xffc1c4);
    }
    if (hasLandscape() && !wet(i,j-1) && rnd()<.5) {
      const reed = new Sprite(scene(11));
      reed.anchor.set(.5,1); reed.position.set(x+4.4,y-3.8);
      reed.width=4.6; reed.height=6; layer.addChild(reed);
    }
    if (!wet(i-1,j) && rnd()<.52) {
      detail.ellipse(x-4.3,y-4.4,1.55,.95).fill(0x887e6b);
      detail.ellipse(x-4.4,y-4.8,1.15,.75).fill(0xbeb79c);
    }
  }
  return layer;
}

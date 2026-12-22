/** Bản đồ bộ lạc. Đất và công trình nướng thành texture, chỉ dựng lại khi số liệu làm hình đổi; dân đi lại là sprite nhẹ. */
import "pixi.js/unsafe-eval";
import { Application, Container, Graphics, Rectangle, Sprite, Text, type Texture } from "pixi.js";
import { GRID, Rng, terrainLinks } from "@gameque/shared";
import { CELL_HH, CELL_HW, drawBuilding } from "../render/plots.js";
import { drawTerrainGrid } from "../render/terrain.js";
import type { TribeView } from "../../../server/src/tribe/play.js";
import { drawHouse, drawSite, drawWork, flies, person } from "./art.js";
import { SITES, TREE, cellKey, crowd, houseCount, houseSpots, land, nameSeed, walkable, type LandTile, type Look, type Spot } from "./layout.js";

/** Tọa độ bản đồ của góc ô nhỏ; ô lớn (x, y) gồm các ô nhỏ x*10..x*10+9. */
const point = (ci: number, cj: number): [number, number] => [(ci - cj) * CELL_HW, (ci + cj) * CELL_HH];
const centre = (s: Spot): [number, number] => point(s.ci + s.size / 2, s.cj + s.size / 2);
const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
interface Baked { tex: Texture; x: number; y: number }
interface Walker { look: Look; box: Container; art: Sprite; ci: number; cj: number; ti: number; tj: number; dir: number; t: number; pace: number; rest: number; rng: Rng }

export class TribeMap {
  private app = new Application(); private root = new Container(); private ground = new Container(); private things = new Container(); private tags = new Container();
  private cache = new Map<string, Baked>(); private walkers: Walker[] = []; private free = new Map<number, [number, number]>(); private cells: [number, number][] = [];
  private zoom = 1; private x = 0; private y = 0; private key = ""; private crowdKey = ""; private bounds = { w: 400, h: 300 };
  private pointers = new Map<number, { x: number; y: number }>(); private moved = 0; private ready = false;
  private calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  constructor(private host: HTMLElement, private onSite: (kind: number) => void) {}

  async init(): Promise<void> {
    await this.app.init({ resizeTo: this.host, backgroundAlpha: 0, antialias: true, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, preference: "webgl" });
    this.host.prepend(this.app.canvas); this.things.sortableChildren = true;
    this.root.addChild(this.ground, this.things, this.tags); this.app.stage.addChild(this.root); this.app.ticker.maxFPS = 30;
    this.app.ticker.add((t) => this.walk(Math.min(100, t.deltaMS)));
    this.ready = true; this.controls();
    new ResizeObserver(() => this.view()).observe(this.host);
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.app.stop(); else this.app.start(); });
  }

  setState(v: TribeView, season: number): void {
    if (!this.ready) return;
    const seed = nameSeed(v.name), tiles = land(v.tier.index, seed), spots = houseSpots(tiles), houses = spots.slice(0, houseCount(spots.length, v.homes, v.tier.cap));
    const key = [v.name, v.tier.index, season, houses.length, ...v.buildings.map((b) => `${b.level}${b.blocked ? "" : "+"}`)].join();
    const first = !this.key, grown = !this.key.startsWith(`${v.name},${v.tier.index},`);
    if (key !== this.key) { this.key = key; this.draw(v, season, tiles, houses); }
    if (first || grown) this.fit(tiles);
    const looks = crowd(v), crowdKey = `${v.tier.index}:${houses.length}:${looks.join()}`;
    if (crowdKey !== this.crowdKey) { this.crowdKey = crowdKey; this.populate(looks, seed); }
    this.view();
  }

  private bake(key: string, make: () => Container, frame?: Rectangle, resolution = 3): Baked {
    let b = this.cache.get(key);
    if (!b) {
      const g = make(), r = g.getLocalBounds();
      frame ??= new Rectangle(Math.floor(r.x) - 2, Math.floor(r.y) - 2, Math.ceil(r.width) + 4, Math.ceil(r.height) + 4);
      b = { tex: this.app.renderer.generateTexture({ target: g, frame, resolution, antialias: true }), x: frame.x, y: frame.y };
      g.destroy({ children: true }); this.cache.set(key, b);
    }
    return b;
  }
  private place(b: Baked, x: number, y: number): Sprite { const s = new Sprite(b.tex); s.position.set(x + b.x, y + b.y); s.zIndex = y; return s; }
  private shape(key: string, draw: (g: Graphics) => void): Baked { return this.bake(key, () => { const g = new Graphics(); draw(g); return g; }); }

  private draw(v: TribeView, season: number, tiles: LandTile[], houses: Spot[]): void {
    for (const layer of [this.ground, this.tags]) for (const c of layer.removeChildren()) c.destroy({ children: true });
    for (const c of this.things.removeChildren()) if (!this.walkers.some((w) => w.box === c)) c.destroy({ children: true });
    // Đổi mùa hoặc lên cấp thì nền cũ không dùng lại: bỏ để không phình bộ nhớ.
    for (const [k, b] of this.cache) if (k.startsWith("land:") && !k.startsWith(`land:${season}:`)) { b.tex.destroy(true); this.cache.delete(k); }
    for (const t of [...tiles].sort((a, b) => a.x + a.y - b.x - b.y)) {
      const links = terrainLinks(tiles, t), [x, y] = point((t.x + .5) * GRID, (t.y + .5) * GRID);
      const s = this.place(this.bake(`land:${season}:${t.terrain}:${t.id}:${links}`, () => { const g = new Graphics(); drawTerrainGrid(g, t.terrain, season, t.id, links); return g; }, new Rectangle(-110, -130, 220, 210), 2), x, y);
      if (!t.owned) s.tint = 0xb9c4d2;
      this.ground.addChild(s);
    }
    this.things.addChild(this.place(this.shape("tree", (g) => drawBuilding(g, "CT001", 4, "Huyền thoại")), ...centre(TREE)));
    houses.forEach((h, k) => { const kind = (k * 7 + h.ci) % 6; this.things.addChild(this.place(this.shape(`house:${v.tier.index}:${Math.abs(kind)}`, (g) => drawHouse(g, v.tier.index, Math.abs(kind))), ...centre(h))); });
    v.buildings.forEach((b, kind) => {
      const site = SITES[kind]; if (!site) return;
      const [x, y] = centre(site);
      this.things.addChild(this.place(b.level ? this.shape(`work:${kind}:${b.level}`, (g) => drawWork(g, kind, b.level)) : this.shape("site", drawSite), x, y));
      const text = new Text({ text: b.level ? `${b.name} ${b.level}` : b.name, resolution: 4, style: { fontFamily: "Nunito,Quicksand,Segoe UI,sans-serif", fontSize: 8, fontWeight: "800", fill: b.level ? 0x3b4466 : 0x7a5a2c } });
      text.anchor.set(.5);
      const w = text.width + 10, tag = new Container();
      tag.addChild(new Graphics().roundRect(-w / 2, -6, w, 12, 6).fill({ color: b.blocked ? 0xffffff : 0xfff0b8, alpha: .92 }).stroke({ color: b.blocked ? 0xffffff : 0xe0a93a, width: 1 }), text);
      tag.position.set(x, y + 15); this.tags.addChild(tag);
    });
    this.free = walkable(tiles, [TREE, ...SITES, ...houses]); this.cells = [...this.free.values()];
    for (const w of this.walkers) this.things.addChild(w.box);
  }

  /** Giữ người đang đi nếu vẫn hợp lệ, chỉ thêm bớt phần chênh, để làng không nháy khi số liệu đổi. */
  private populate(looks: Look[], seed: number): void {
    const want = new Map<Look, number>(); for (const l of looks) want.set(l, (want.get(l) ?? 0) + 1);
    this.walkers = this.walkers.filter((w) => {
      const n = want.get(w.look) ?? 0, ok = n > 0 && (flies(w.look) || this.free.has(cellKey(w.ti, w.tj)));
      if (ok) want.set(w.look, n - 1); else w.box.destroy({ children: true });
      return ok;
    });
    if (!this.cells.length) return;
    let k = 0;
    for (const [look, n] of want) for (let i = 0; i < n; i++) {
      const rng = new Rng((seed + Math.imul(++k, 0x9e3779b1) + this.walkers.length) >>> 0), [ci, cj] = rng.pick(this.cells), b = this.bake(`person:${look}`, () => person(look), undefined, 6);
      const box = new Container(), art = new Sprite(b.tex); art.position.set(b.x, b.y); box.addChild(art); this.things.addChild(box);
      const w: Walker = { look, box, art, ci, cj, ti: ci, tj: cj, dir: rng.int(4), t: 1, pace: 900 + rng.int(700), rest: rng.int(3000), rng };
      this.walkers.push(w); this.put(w, 0);
    }
  }
  private walk(ms: number): void {
    if (this.calm) return;
    for (const w of this.walkers) {
      if (w.rest > 0) { w.rest -= ms; continue; }
      w.t += ms / (flies(w.look) ? w.pace * .55 : w.pace);
      if (w.t >= 1) {
        w.ci = w.ti; w.cj = w.tj; w.t = 0;
        // Thích đi thẳng; gặp vật cản thì rẽ, thỉnh thoảng đứng lại.
        if (w.rng.int(100) < 14) { w.rest = 600 + w.rng.int(2600); }
        if (w.rng.int(100) < 22) w.dir = w.rng.int(4);
        for (let n = 0; n < 4; n++, w.dir = (w.dir + 1) % 4) {
          const [di, dj] = DIRS[w.dir]!;
          if (this.free.has(cellKey(w.ci + di, w.cj + dj)) || flies(w.look) && Math.abs(w.ci + di - 5) < 14 && Math.abs(w.cj + dj - 5) < 14) { w.ti = w.ci + di; w.tj = w.cj + dj; break; }
        }
      }
      this.put(w, performance.now());
    }
  }
  private put(w: Walker, now: number): void {
    const moving = w.rest <= 0 && (w.ti !== w.ci || w.tj !== w.cj), [x, y] = point(w.ci + (w.ti - w.ci) * w.t + .5, w.cj + (w.tj - w.cj) * w.t + .5), fly = flies(w.look);
    w.box.position.set(x, fly ? y - 34 + Math.sin(now / 500 + w.pace) * 2 : y - (moving ? Math.abs(Math.sin(now / 130 + w.pace)) * 1.2 : 0));
    w.box.zIndex = fly ? y + 60 : y;
    const dx = (w.ti - w.ci) - (w.tj - w.cj); if (dx) w.box.scale.x = dx > 0 ? 1 : -1;
  }

  private fit(tiles: LandTile[]): void {
    const pts = tiles.filter((t) => t.owned).map((t) => point((t.x + .5) * GRID, (t.y + .5) * GRID)), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    this.x = (Math.min(...xs) + Math.max(...xs)) / 2; this.y = (Math.min(...ys) + Math.max(...ys)) / 2 - 12;
    this.bounds = { w: Math.max(...xs) - Math.min(...xs) + 215, h: Math.max(...ys) - Math.min(...ys) + 165 };
    this.zoom = this.clamp(Math.min(this.app.screen.width / this.bounds.w, this.app.screen.height / this.bounds.h));
  }
  private clamp(z: number): number { return Math.max(.45, Math.min(5, z)); }
  zoomBy(k: number, cx = this.app.screen.width / 2, cy = this.app.screen.height / 2): void {
    const z = this.clamp(this.zoom * k), dx = cx - this.app.screen.width / 2, dy = cy - this.app.screen.height / 2;
    this.x += dx / this.zoom - dx / z; this.y += dy / this.zoom - dy / z; this.zoom = z; this.view();
  }
  private view(): void {
    if (!this.ready) return;
    this.x = Math.max(-420, Math.min(420, this.x)); this.y = Math.max(-190, Math.min(300, this.y));
    this.root.scale.set(this.zoom); this.root.position.set(this.app.screen.width / 2 - this.x * this.zoom, this.app.screen.height / 2 - this.y * this.zoom);
    // Nhãn luôn đọc được: giữ cỡ chữ khoảng 12 điểm trên màn hình.
    const k = Math.max(.55, Math.min(2.2, 1.5 / this.zoom)); for (const t of this.tags.children) t.scale.set(k);
  }
  private controls(): void {
    const c = this.app.canvas, at = (e: { clientX: number; clientY: number }) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const spread = () => { const [a, b] = [...this.pointers.values()]; return a && b ? { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : undefined; };
    c.addEventListener("wheel", (e) => { e.preventDefault(); const p = at(e); this.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
    c.addEventListener("pointerdown", (e) => { if (!this.pointers.size) this.moved = 0; this.pointers.set(e.pointerId, at(e)); c.setPointerCapture(e.pointerId); });
    c.addEventListener("pointermove", (e) => {
      const old = this.pointers.get(e.pointerId); if (!old) return;
      const before = spread(), p = at(e); this.pointers.set(e.pointerId, p);
      if (before) { const after = spread()!; this.moved = 99; if (before.d > 0) this.zoomBy(after.d / before.d, after.x, after.y); return; }
      this.moved += Math.hypot(p.x - old.x, p.y - old.y);
      this.x -= (p.x - old.x) / this.zoom; this.y -= (p.y - old.y) / this.zoom; this.view();
    });
    c.addEventListener("pointerup", (e) => {
      const p = at(e); if (!this.pointers.delete(e.pointerId) || this.pointers.size || this.moved > 8) return;
      const wx = (p.x - this.app.screen.width / 2) / this.zoom + this.x, wy = (p.y - this.app.screen.height / 2) / this.zoom + this.y;
      const kind = SITES.findIndex((s) => { const [x, y] = centre(s); return Math.abs(wx - x) < 24 && wy > y - 28 && wy < y + 22; });
      if (kind >= 0) this.onSite(kind);
    });
    c.addEventListener("pointercancel", (e) => this.pointers.delete(e.pointerId));
  }
}

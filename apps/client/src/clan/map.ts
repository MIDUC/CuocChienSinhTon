/** Bản đồ bộ lạc. Đất và công trình nướng thành texture dùng chung, chỉ dựng lại khi ô đổi; dân đi lại trên đường giữa các ô. */
import "pixi.js/unsafe-eval";
import { Application, Assets, Container, Graphics, Rectangle, Sprite, type Texture } from "pixi.js";
import { Rng } from "@gameque/shared";
import { BUILDINGS, isHome } from "../../../server/src/clan/catalog.js";
import { cellId, cellLevel, pack } from "../../../server/src/clan/land.js";
import type { ClanView } from "../../../server/src/clan/play.js";
import { CELL_HH, CELL_HW } from "../render/plots.js";
import { drawTerrainGrid } from "../render/terrain.js";
import { loadPortraits, walkerTexture } from "./portraits.js";
import { drawCell, drawGround, flies, person, pictureOf } from "./art.js";
import { SIDE, cellAt, cellXY, crowd, landTiles, nameSeed, type Look } from "./layout.js";

/** Tọa độ bản đồ của góc ô nhỏ. */
const point = (i: number, j: number): [number, number] => [(i - j) * CELL_HW, (i + j) * CELL_HH];
const DIRS: readonly [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
interface Baked { tex: Texture; x: number; y: number; scale: number }
interface Walker { look: Look; box: Container; i: number; j: number; ti: number; tj: number; dir: number; t: number; pace: number; rest: number; rng: Rng }
export interface MapEvents { tap: (cell: number) => void; paint: (cells: number[]) => void }

export class ClanMap {
  private app = new Application(); private root = new Container(); private ground = new Container(); private patches = new Container(); private alerts = new Graphics(); private marks = new Graphics(); private things = new Container();
  private cache = new Map<string, Baked>(); private icons = new Map<string, string>(); private built = new Map<number, { cell: number; sprite: Sprite }>(); private walkers: Walker[] = [];
  private parcels: (readonly number[])[] = []; private free: (k: number) => boolean = (k) => !this.cells[k]; private cells: readonly number[] = []; private zoom = 1; private x = 0; private y = 0; private span = { x0: 0, x1: 0, y0: 0, y1: 0 };
  private landKey = ""; private patchKey = ""; private crowdKey = ""; private pointers = new Map<number, { x: number; y: number }>(); private moved = 0; private ready = false;
  private brush?: { id: number; stroke: Set<number>; painting: boolean; hover: number }; private picked = -1; private mode: "tap" | "place" | "move" = "tap";
  private calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  constructor(private host: HTMLElement, private on: MapEvents) {}

  async init(): Promise<void> {
    await this.app.init({ resizeTo: this.host, backgroundAlpha: 0, antialias: true, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, preference: "webgl" });
    this.host.prepend(this.app.canvas); this.things.sortableChildren = true;
    this.root.addChild(this.ground, this.patches, this.marks, this.things, this.alerts); this.app.stage.addChild(this.root); this.app.ticker.maxFPS = 30;
    this.app.ticker.add((t) => this.walk(Math.min(100, t.deltaMS)));
    for (const b of BUILDINGS.values()) { const url = pictureOf(b.id); if (url) await this.loadPicture(b.id, url); }
    await loadPortraits();
    this.ready = true; this.controls();
    new ResizeObserver(() => this.view()).observe(this.host);
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.app.stop(); else this.app.start(); });
  }
  /** Ảnh thật: đáy ảnh đặt ở mép trước của ô, bề ngang bằng đúng một ô. */
  private async loadPicture(id: number, url: string): Promise<void> {
    try { const tex = await Assets.load<Texture>(url), scale = (CELL_HW * 2) / tex.width; this.cache.set(`pic:${id}`, { tex, x: -CELL_HW, y: CELL_HH - tex.height * scale, scale }); }
    catch { /* ảnh hỏng thì dùng hình tạm */ }
  }

  setState(v: ClanView, season: number): void {
    if (!this.ready) return;
    const seed = nameSeed(v.name), landKey = `${v.name}:${season}:${v.land.parcels.length}`, grown = v.land.parcels.length !== this.parcels.length || !this.landKey.startsWith(v.name + ":");
    this.parcels = v.land.parcels.map((p) => p.at); this.cells = v.land.cells;
    if (landKey !== this.landKey) { this.landKey = landKey; this.drawLand(season, seed); }
    this.drawPatches(v); this.drawCells(v);
    if (grown) this.fit();
    const looks = crowd(v), key = `${v.land.parcels.length}:${looks.join()}`;
    if (key !== this.crowdKey) { this.crowdKey = key; this.populate(looks, seed); }
    this.drawMarks(); this.view();
  }
  /** Chọn cách chạm: xem ô, đặt công trình `id`, hoặc chọn chỗ mới cho ô `from`. */
  setMode(mode: "tap" | "place" | "move", value = -1, free: (k: number) => boolean = (k) => !this.cells[k]): void {
    this.free = free;
    this.mode = mode; this.brush = mode === "place" ? { id: value, stroke: new Set(), painting: false, hover: -1 } : undefined;
    this.picked = mode === "place" ? -1 : value; this.host.dataset.mode = mode; this.drawMarks();
  }
  /** Ảnh nhỏ của công trình cho danh sách xây, chụp một lần rồi nhớ. */
  icon(id: number, level: number): string {
    const url = pictureOf(id), key = `${id}:${level}`; if (url) return url;
    let icon = this.icons.get(key);
    if (!icon) { const s = new Sprite(this.building(id, level).tex); icon = (this.app.renderer.extract.canvas({ target: s, resolution: 5 }) as HTMLCanvasElement).toDataURL(); s.destroy(); this.icons.set(key, icon); }
    return icon;
  }

  private bake(key: string, make: () => Container, frame?: Rectangle, resolution = 5): Baked {
    let b = this.cache.get(key);
    if (!b) {
      const g = make(), r = g.getLocalBounds();
      frame ??= new Rectangle(Math.floor(r.x) - 1, Math.floor(r.y) - 1, Math.ceil(r.width) + 3, Math.ceil(r.height) + 3);
      b = { tex: this.app.renderer.generateTexture({ target: g, frame, resolution, antialias: true }), x: frame.x, y: frame.y, scale: 1 };
      g.destroy({ children: true }); this.cache.set(key, b);
    }
    return b;
  }
  private building(id: number, level: number): Baked {
    return this.cache.get(`pic:${id}`) ?? this.bake(`cell:${id}:${level}`, () => { const g = new Graphics(), b = BUILDINGS.get(id); if (b) drawCell(g, b, level); return g; });
  }
  private place(b: Baked, x: number, y: number): Sprite { const s = new Sprite(b.tex); s.scale.set(b.scale); s.position.set(x + b.x, y + b.y); s.zIndex = y; return s; }

  private drawLand(season: number, seed: number): void {
    for (const c of this.ground.removeChildren()) c.destroy();
    for (const [k, b] of this.cache) if (k.startsWith("land:") && !k.startsWith(`land:${season}:`)) { b.tex.destroy(true); this.cache.delete(k); }
    const tiles = landTiles(this.parcels, seed), xs: number[] = [], ys: number[] = [];
    for (const t of tiles) {
      const [x, y] = point((t.x + .5) * SIDE, (t.y + .5) * SIDE);
      const s = this.place(this.bake(`land:${season}:${t.terrain}:${t.variant}`, () => { const g = new Graphics(); drawTerrainGrid(g, t.terrain, season, t.variant); return g; }, new Rectangle(-110, -130, 220, 210), 2), x, y);
      if (t.parcel < 0) s.tint = 0xa9b8c4; else { xs.push(x); ys.push(y); }
      this.ground.addChild(s);
    }
    this.span = { x0: Math.min(...xs) - 100, x1: Math.max(...xs) + 100, y0: Math.min(...ys) - 62, y1: Math.max(...ys) + 56 };
  }
  /** Nước, núi, linh mạch trên từng ô. Dựng lại khi có ô vừa xây hoặc vừa dỡ. */
  private drawPatches(v: ClanView): void {
    const key = v.land.parcels.length + ":" + v.land.cells.map((c) => c ? 1 : 0).join(""); if (key === this.patchKey) return; this.patchKey = key;
    for (const c of this.patches.removeChildren()) c.destroy();
    v.land.parcels.forEach((p, n) => p.terrain.forEach((kind, c) => {
      const k = n * 100 + c, vein = p.veins.includes(c), built = !!v.land.cells[k]; if (!kind && !vein) return;
      const [i, j] = cellXY(k), look = k % 4;
      this.patches.addChild(this.place(this.bake(`patch:${kind}:${vein}:${built}:${look}`, () => { const g = new Graphics(); drawGround(g, kind as 0 | 1 | 2, vein, built, look); return g; }), ...point(i + .5, j + .5)));
    }));
  }
  /** Chỉ thay sprite của ô vừa đổi, nên đặt một công trình không dựng lại cả làng. Việc đang chờ xây thì hiện mờ, lưu bằng số âm. */
  private drawCells(v: ClanView): void {
    const look = [...v.land.cells]; for (const q of v.queue) if (q.level === 1) look[q.cell] = -pack(q.id, q.grade, 1);
    for (const [k, old] of this.built) if (look[k] !== old.cell) { old.sprite.destroy(); this.built.delete(k); }
    look.forEach((cell, k) => {
      if (!cell || this.built.has(k)) return;
      const [i, j] = cellXY(k), real = Math.abs(cell), sprite = this.place(this.building(cellId(real), cellLevel(real)), ...point(i + .5, j + .5));
      if (cell < 0) sprite.alpha = .45;
      this.built.set(k, { cell, sprite }); this.things.addChild(sprite);
    });
    // Dấu than đỏ: công trình không chạy vì chưa có người quản lý hoặc thiếu hàng. Mũi tên vàng: đang chờ nâng cấp.
    const g = this.alerts; g.clear();
    v.land.cells.forEach((cell, k) => { if (!cell || v.land.runs[k] || isHome(BUILDINGS.get(cellId(cell))!)) return; const [i, j] = cellXY(k), [x, y] = point(i + .5, j + .5); g.circle(x + 5, y - 12, 2.6).fill(0xd8432f).stroke({ color: 0xffffff, width: .6 }).rect(x + 4.6, y - 13.5, .8, 1.9).fill(0xffffff).circle(x + 5, y - 10.7, .45).fill(0xffffff); });
    for (const q of v.queue) if (q.level > 1) { const [i, j] = cellXY(q.cell), [x, y] = point(i + .5, j + .5); g.poly([x - 5, y - 15, x - 2.4, y - 11.8, x - 4, y - 11.8, x - 4, y - 9.4, x - 6, y - 9.4, x - 6, y - 11.8, x - 7.6, y - 11.8]).fill(0xf0b73a).stroke({ color: 0x3b4466, width: .5 }); }
  }
  private drawMarks(): void {
    const g = this.marks; g.clear();
    const quad = (k: number) => { const [i, j] = cellXY(k); return [...point(i, j), ...point(i + 1, j), ...point(i + 1, j + 1), ...point(i, j + 1)]; };
    if (this.mode !== "tap") for (let k = 0; k < this.cells.length; k++) if (this.free(k)) g.poly(quad(k)).fill({ color: 0xffffff, alpha: .16 }).stroke({ color: 0xffffff, width: .5, alpha: .7 });
    if (this.brush) {
      if (this.brush.hover >= 0) g.poly(quad(this.brush.hover)).fill({ color: !this.free(this.brush.hover) ? 0xff6b5a : 0xffd54a, alpha: .6 });
      for (const k of this.brush.stroke) g.poly(quad(k)).fill({ color: 0xffd54a, alpha: .85 });
    }
    if (this.picked >= 0) g.poly(quad(this.picked)).fill({ color: 0xffd54a, alpha: .55 }).stroke({ color: 0xffffff, width: 1.2 });
  }

  /** Đường đi là các mép ô, nên làng xây kín vẫn đi được. */
  private onRoad(i: number, j: number): boolean { return cellAt(this.parcels, i, j) >= 0 && cellAt(this.parcels, i - 1, j - 1) >= 0; }
  /** Giữ người đang đi, chỉ thêm bớt phần chênh, để làng không nháy khi số liệu đổi. */
  private populate(looks: Look[], seed: number): void {
    const want = new Map<Look, number>(); for (const l of looks) want.set(l, (want.get(l) ?? 0) + 1);
    this.walkers = this.walkers.filter((w) => {
      const n = want.get(w.look) ?? 0, ok = n > 0 && this.onRoad(w.ti, w.tj);
      if (ok) want.set(w.look, n - 1); else w.box.destroy({ children: true });
      return ok;
    });
    let k = this.walkers.length;
    for (const [look, n] of want) for (let c = 0; c < n; c++) {
      const rng = new Rng((seed + Math.imul(++k, 0x9e3779b1)) >>> 0), [px, py] = rng.pick(this.parcels) as [number, number], i = px * SIDE + 1 + rng.int(9), j = py * SIDE + 1 + rng.int(9);
      const body = look === "child" ? undefined : walkerTexture(seed + k, look === "elder");
      const b = this.bake(`person:${look}:${body?.uid ?? 0}`, () => person(look, body), undefined, 8), art = new Sprite(b.tex), box = new Container();
      art.position.set(b.x, b.y); box.addChild(art); box.scale.set(.62); this.things.addChild(box);
      const w: Walker = { look, box, i, j, ti: i, tj: j, dir: rng.int(4), t: 1, pace: 1100 + rng.int(900), rest: rng.int(3000), rng };
      this.walkers.push(w); this.put(w, 0);
    }
  }
  private walk(ms: number): void {
    if (this.calm) return;
    const now = performance.now();
    for (const w of this.walkers) {
      if (w.rest > 0) { w.rest -= ms; continue; }
      w.t += ms / (flies(w.look) ? w.pace * .5 : w.pace);
      if (w.t >= 1) {
        w.i = w.ti; w.j = w.tj; w.t = 0;
        // Thích đi thẳng; hết đường thì rẽ, thỉnh thoảng đứng lại.
        if (w.rng.int(100) < 12) w.rest = 600 + w.rng.int(2600);
        if (w.rng.int(100) < 25) w.dir = w.rng.int(4);
        for (let n = 0; n < 4; n++, w.dir = (w.dir + 1) % 4) { const [a, b] = DIRS[w.dir]!; if (this.onRoad(w.i + a, w.j + b)) { w.ti = w.i + a; w.tj = w.j + b; break; } }
      }
      this.put(w, now);
    }
  }
  private put(w: Walker, now: number): void {
    const moving = w.rest <= 0 && (w.ti !== w.i || w.tj !== w.j), [x, y] = point(w.i + (w.ti - w.i) * w.t, w.j + (w.tj - w.j) * w.t), fly = flies(w.look);
    w.box.position.set(x, fly ? y - 22 + Math.sin(now / 500 + w.pace) * 1.5 : y - (moving ? Math.abs(Math.sin(now / 130 + w.pace)) * .8 : 0));
    w.box.zIndex = fly ? y + 40 : y;
    const dx = (w.ti - w.i) - (w.tj - w.j); if (dx) w.box.scale.x = dx > 0 ? .62 : -.62;
  }

  /** Phần khung bị thanh và bảng che, để căn làng vào chỗ còn thấy. */
  inset = { top: 0, right: 0, bottom: 0 };
  fit(): void {
    const s = this.span, i = this.inset, w = this.app.screen.width - i.right, h = this.app.screen.height - i.top - i.bottom;
    this.zoom = this.clamp(Math.min(w / (s.x1 - s.x0), h / (s.y1 - s.y0)));
    this.x = (s.x0 + s.x1) / 2 + i.right / 2 / this.zoom; this.y = (s.y0 + s.y1) / 2 + (i.bottom - i.top) / 2 / this.zoom; this.view();
  }
  private clamp(z: number): number { return Math.max(.3, Math.min(7, z)); }
  zoomBy(k: number, cx = this.app.screen.width / 2, cy = this.app.screen.height / 2): void {
    const z = this.clamp(this.zoom * k), dx = cx - this.app.screen.width / 2, dy = cy - this.app.screen.height / 2;
    this.x += dx / this.zoom - dx / z; this.y += dy / this.zoom - dy / z; this.zoom = z; this.view();
  }
  private view(): void {
    if (!this.ready) return;
    const s = this.span; this.x = Math.max(s.x0, Math.min(s.x1, this.x)); this.y = Math.max(s.y0, Math.min(s.y1, this.y));
    this.root.scale.set(this.zoom); this.root.position.set(this.app.screen.width / 2 - this.x * this.zoom, this.app.screen.height / 2 - this.y * this.zoom);
  }
  /** Vị trí ô trên trang, để kiểm thử và để cuộn tới ô. */
  screenOf(cell: number): { x: number; y: number } { const [i, j] = cellXY(cell), [x, y] = point(i + .5, j + .5), r = this.app.canvas.getBoundingClientRect(); return { x: r.left + this.app.screen.width / 2 + (x - this.x) * this.zoom, y: r.top + this.app.screen.height / 2 + (y - this.y) * this.zoom }; }
  private hit(p: { x: number; y: number }): number {
    const x = ((p.x - this.app.screen.width / 2) / this.zoom + this.x) / CELL_HW, y = ((p.y - this.app.screen.height / 2) / this.zoom + this.y) / CELL_HH;
    return cellAt(this.parcels, Math.floor((x + y) / 2), Math.floor((y - x) / 2));
  }
  private controls(): void {
    const c = this.app.canvas, at = (e: { clientX: number; clientY: number }) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const spread = () => { const [a, b] = [...this.pointers.values()]; return a && b ? { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : undefined; };
    const paint = (k: number) => { const b = this.brush; if (b && k >= 0 && this.free(k) && b.stroke.size < 100) { b.stroke.add(k); this.drawMarks(); } };
    c.addEventListener("wheel", (e) => { e.preventDefault(); const p = at(e); this.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
    c.addEventListener("pointerdown", (e) => {
      if (!this.pointers.size) this.moved = 0;
      const p = at(e); this.pointers.set(e.pointerId, p); c.setPointerCapture(e.pointerId);
      // Hai ngón là phóng to: bỏ nét đang tô.
      if (this.pointers.size > 1) { if (this.brush) { this.brush.painting = false; this.brush.stroke.clear(); this.drawMarks(); } return; }
      const k = this.hit(p); if (this.brush && k >= 0 && this.free(k)) { this.brush.painting = true; paint(k); }
    });
    c.addEventListener("pointermove", (e) => {
      const p = at(e), old = this.pointers.get(e.pointerId);
      if (!old) { if (this.brush && e.pointerType === "mouse") { const k = this.hit(p); if (k !== this.brush.hover) { this.brush.hover = k; this.drawMarks(); } } return; }
      const before = spread(); this.pointers.set(e.pointerId, p);
      if (before) { const after = spread()!; this.moved = 99; if (before.d > 0) this.zoomBy(after.d / before.d, after.x, after.y); return; }
      if (this.brush?.painting) { paint(this.hit(p)); return; }
      this.moved += Math.hypot(p.x - old.x, p.y - old.y);
      this.x -= (p.x - old.x) / this.zoom; this.y -= (p.y - old.y) / this.zoom; this.view();
    });
    c.addEventListener("pointerup", (e) => {
      if (!this.pointers.delete(e.pointerId) || this.pointers.size) return;
      if (this.brush?.painting) { const cells = [...this.brush.stroke]; this.brush.painting = false; this.brush.stroke.clear(); this.drawMarks(); if (cells.length) this.on.paint(cells); return; }
      if (this.moved <= 8) this.on.tap(this.hit(at(e)));
    });
    c.addEventListener("pointercancel", (e) => { this.pointers.delete(e.pointerId); if (this.brush) { this.brush.painting = false; this.brush.stroke.clear(); this.drawMarks(); } });
  }
}

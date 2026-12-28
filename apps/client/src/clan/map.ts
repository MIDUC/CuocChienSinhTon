import {gardens} from "./motion.js";
/** Bản đồ bộ lạc. Đất và công trình nướng thành texture dùng chung, chỉ dựng lại khi ô đổi; dân đi lại trên đường giữa các ô. */
import "pixi.js/unsafe-eval";
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Texture } from "pixi.js";
import { MONSTERS } from "../../../server/src/clan/monsters.js";
import { monsterArt } from "./monsterArt.js";
import { Rng } from "@gameque/shared";
import { BUILDINGS, isHome } from "../../../server/src/clan/catalog.js";
import { openEdges, lotXY, type Lot } from "../../../server/src/clan/land.js";
import { cellFacing, cellId, cellLevel, pack } from "../../../server/src/clan/land.js";
import type { ClanView } from "../../../server/src/clan/play.js";
import { CELL_HH, CELL_HW } from "../render/plots.js";
import { landscape, patch, streams } from "./landscape.js";
import { buildingArt, house, houseUrl } from "./illustrations.js";
import {aura} from "./aura.js";
import { citizenTexture, loadPortraits, portraitIndex, walkerTexture } from "./portraits.js";
import { drawCell, flies, person, pictureOf } from "./art.js";
import { SIDE, cellAt, cellXY, crowd, landTiles, nameSeed, roadPath, type Look } from "./layout.js";

/** Tọa độ bản đồ của góc ô nhỏ. */
const point = (i: number, j: number): [number, number] => [(i - j) * CELL_HW, (i + j) * CELL_HH];
const SIZE = .18;
interface Visit { k: number; cell: number; i: number; j: number; field: boolean }
interface Baked { tex: Texture; x: number; y: number; scale: number }
const ranks:Partial<Record<Look,number>>={qi:1,foundation:2,core:3,nascent:4,divine:5};
type Master=ClanView["population"]["masters"][number][number];
interface Walker { halo?:Sprite; master?:Master; side:number; look: Look; box: Container; i: number; j: number; ti: number; tj: number; visit?: Visit; route?: [number,number][]; elapsed: number; duration: number; t: number; pace: number; rest: number; rng: Rng }
export interface MapEvents { encounter:()=>void; limit: () => number; preview: (count: number) => boolean; tap: (cell: number) => void; paint: (cells: number[]) => void }

export class ClanMap {
  private app = new Application(); private root = new Container(); private ground = new Container(); private river = new Container(); private patches = new Container(); private alerts = new Graphics(); private marks = new Graphics(); private things = new Container();
  private cache = new Map<string, Baked>(); private icons = new Map<string, string>(); private built = new Map<number, { cell: number; sprite: Sprite }>(); private walkers: Walker[] = [];
  private parcels: (readonly number[])[] = []; private free: (k: number) => boolean = (k) => !this.cells[k]; private cells: readonly number[] = []; private zoom = 1; private x = 0; private y = 0; private span = { x0: 0, x1: 0, y0: 0, y1: 0 };
  private lots: Lot[]=[];
  private lotIndex=new Map<string,number>();
  private xy(k:number):[number,number]{
    return k<this.parcels.length*100 ? cellXY(k) : lotXY(k,this.cells.length,this.lots);
  }
  private at(i:number,j:number) {
    const base=cellAt(this.parcels,i,j);
    if(base>=0)return base;
    const x=Math.floor(i/5),y=Math.floor(j/5), n=this.lotIndex.get(x+","+y);
    return n===undefined ? -1 : this.parcels.length*100+n*25+5*(j-5*y)+i-5*x;
  }
  private borders=new Graphics();
  private edges:[number,number][]=[];
  selected?:[number,number];
  private dragLot=false;
  private landCell(g:Graphics,x:number,y:number,n:number,color:number,alpha:number,line:number) {
    g.poly([...point(x,y),...point(x+n,y),...point(x+n,y+n),...point(x,y+n)])
      .fill({color,alpha}).stroke({color:line,width:.38,alpha:.95});
  }
  startExpand(){
    this.edges=openEdges(this.parcels.length,this.lots);
    this.scouts.visible=false;
    this.fit();
    this.zoomBy(.68);
    this.highlight(this.edges[0]);
  }
  endExpand(){
    this.edges=[]; this.selected=undefined; this.borders.clear(); this.dragLot=false;
    this.scouts.visible=true;
  }
  private highlight(edge?:[number,number]){
    this.selected=edge;
    const g=this.borders.clear();
    for(const [x,y] of this.edges){
      this.landCell(g,x*5,y*5,5,0xa5f6df,.37,0x267666);
      const [u,v]=point(x*5+2.5,y*5+2.5);
      g.circle(u,v,5).fill(0x246553).moveTo(u-2.6,v).lineTo(u+2.6,v).moveTo(u,v-2.6).lineTo(u,v+2.6).stroke({color:0xfff5d6,width:1});
    }
    if(!edge)return;
    const [x,y]=edge;
    for(let i=0;i<25;i++)this.landCell(g,x*5+i%5,y*5+Math.floor(i/5),1,0xffd570,.9,0xb48737);
    this.landCell(g,x*5,y*5,5,0xffcf44,.1,0xfffae1);
  }
  private edgeAt(p:{x:number;y:number}){
    const a=(p.x-this.root.x)/this.zoom/CELL_HW,b=(p.y-this.root.y)/this.zoom/CELL_HH;
    return this.edges.find(([x,y])=>x===Math.floor((a+b)/10) && y===Math.floor((b-a)/10));
  }
  private cleared = -1;
  private water = new Set<string>();
  private wet = (i: number,j: number) => this.water.has(i + "," + j);
  private landKey = ""; private patchKey = ""; private crowdKey = ""; private pointers = new Map<number, { x: number; y: number }>(); private moved = 0; private ready = false;
  private previewLayer = new Container();
  private facing = 0;
  private brush?: { id: number; stroke: Set<number>; painting: boolean; hover: number }; private picked = -1; private mode: "tap" | "place" | "move" = "tap";
  private calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  constructor(private host: HTMLElement, private on: MapEvents) {}

  async init(): Promise<void> {
    await this.app.init({ resizeTo: this.host, backgroundAlpha: 0, antialias: true, resolution: Math.min(devicePixelRatio, 2), autoDensity: true, preference: "webgl" });
    this.host.prepend(this.app.canvas); this.things.sortableChildren = true;
    this.root.addChild(this.ground, this.river, this.patches, this.marks, this.things, this.scouts, this.previewLayer, this.alerts, this.borders); this.app.stage.addChild(this.root); this.app.ticker.maxFPS = 60;
    this.app.ticker.add((t) => this.walk(Math.min(100, t.deltaMS)));
    for (const b of BUILDINGS.values()) { const url = pictureOf(b.id); if (url) await this.loadPicture(b.id, url); }
    await loadPortraits();
    this.ready = true; this.controls();
    new ResizeObserver(() => this.view()).observe(this.host);
    document.addEventListener("visibilitychange", () => { if (document.hidden || this.fighting) this.app.stop(); else this.app.start(); });
  }
  /** Ảnh thật: đáy ảnh đặt ở mép trước của ô, bề ngang bằng đúng một ô. */
  private async loadPicture(id: number, url: string): Promise<void> {
    try { const tex = await Assets.load<Texture>(url), scale = (CELL_HW * 2) / tex.width; this.cache.set(`pic:${id}`, { tex, x: -CELL_HW, y: CELL_HH - tex.height * scale, scale }); }
    catch { /* ảnh hỏng thì dùng hình tạm */ }
  }

  setState(v: ClanView, season: number): void {
    if (!this.ready) return;
    const seed=nameSeed(v.name), lots=v.land.lots??[], base=(v.land.cells.length-25*lots.length)/100;
    const landKey=`${v.name}:${season}:${base}:${JSON.stringify(lots)}`, grown=this.cells.length!==v.land.cells.length || !this.landKey.startsWith(v.name+":");
    this.lots=lots;this.lotIndex=new Map(lots.map(([x,y],n)=>[x+","+y,n]));
    this.parcels = v.land.parcels.slice(0,base).map((p) => p.at); this.cells = v.land.cells;
    if (landKey !== this.landKey) { this.landKey = landKey; this.drawLand(season, seed); }
    if (grown || this.cleared !== v.land.cleared) {
      this.cleared = v.land.cleared;
      this.water.clear();
      const cells: [number,number][] = [];
      v.land.parcels.forEach((p,n) => p.terrain.forEach((kind,k) => {
        if (kind !== 1) return;
        const xy = this.xy(n * 100 + k);
        this.water.add(xy.join(",")); cells.push(xy);
      }));
      this.river.removeChildren().forEach(c => c.destroy({ children:true }));
      this.river.addChild(streams(cells, this.wet));
      this.patchKey = "";
    }
    this.patrol(v);
    this.drawPatches(v); this.drawCells(v);
    if (grown) this.fit();
    const masters=v.population.masters??[]; // Máy chủ chưa khởi động lại thì chưa gửi mục này.
    const looks = crowd(v), key = `${v.land.parcels.length}:${looks.join()}:${masters.map(a=>a.map(p=>`${portraitIndex(p)}.${p.way}`).join()).join("/")}`;
    if (key !== this.crowdKey) { this.crowdKey = key; this.populate(looks, seed, masters);
      for(const w of this.walkers){
        const realm=ranks[w.look];if(!realm)continue;
        const texture=Texture.from(aura(realm,w.master?.way??-1,!!w.master?.sex));
        if(!w.halo){
          w.halo=new Sprite(texture);w.halo.anchor.set(.5,96/104);w.halo.width=22;w.halo.height=28.6;
          w.box.addChildAt(w.halo,0);
        }else w.halo.texture=texture;
      } }
    this.drawMarks(); this.view();
  }
  /** Chọn cách chạm: xem ô, đặt công trình `id`, hoặc chọn chỗ mới cho ô `from`. */
  setMode(mode: "tap" | "place" | "move", value = -1, free: (k: number) => boolean = (k) => !this.cells[k]): void {
    this.scouts.visible=mode==="tap";
    this.endExpand();this.scouts.visible=mode==="tap";
    this.facing = 0; this.free = free;
    this.mode = mode; this.brush = mode === "place" ? { id: value, stroke: new Set(), painting: false, hover: -1 } : undefined;
    this.picked = mode === "place" ? -1 : value; this.host.dataset.mode = mode; this.drawMarks();
  }
  /** Ảnh nhỏ của công trình cho danh sách xây, chụp một lần rồi nhớ. */
  icon(id: number, level: number, facing = 0): string {
    const url = pictureOf(id) ?? houseUrl(buildingArt(BUILDINGS.get(id)!), facing), key = `${id}:${level}`; if (url) return url;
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
  private building(id: number, level: number, facing = 0): Baked {
    const own = this.cache.get(`pic:${id}`); if (own) return own;
    const tex = house(buildingArt(BUILDINGS.get(id)!), facing);
    if (!tex) return this.bake(`cell:${id}:${level}`, () => {
      const g = new Graphics(); drawCell(g, BUILDINGS.get(id)!, level); return g;
    });
    const scale = CELL_HW * (1.65 + Math.min(level, 5) * .036) / tex.width;
    return { tex, scale, x: -tex.width * scale / 2, y: CELL_HH * .87 - tex.height * scale };
  }
  private place(b: Baked, x: number, y: number): Sprite { const s = new Sprite(b.tex); s.scale.set(b.scale); s.position.set(x + b.x, y + b.y); s.zIndex = y; return s; }

  private fighting = false;
  combat(active:boolean) { this.fighting=active; if(active) this.app.stop(); else if(!document.hidden) this.app.start(); }
  private drawLand(season: number, seed: number): void {
    for (const c of this.ground.removeChildren()) c.destroy();
    for (const [k, b] of this.cache) if (k.startsWith("land:") && !k.startsWith(`land:${season}:`)) { b.tex.destroy(true); this.cache.delete(k); }
    const tiles = landTiles(this.parcels, seed), xs: number[] = [], ys: number[] = [];
    // Chỉ vẽ thêm vành rừng sát đất mua, kể cả khi làng mở dài về một phía.
    const seen=new Set(tiles.map(t=>t.x+","+t.y));
    for(const [i,j] of this.lots){
      const px=Math.floor(i/2),py=Math.floor(j/2);
      for(let x=px-1;x<=px+1;x++)for(let y=py-1;y<=py+1;y++){
        if(seen.has(x+","+y))continue;
        seen.add(x+","+y);tiles.push({x,y,parcel:-1,variant:1+Math.abs(x+y)%3,terrain:"RUNG"});
      }
    }
    for (const t of tiles) {
      const [x, y] = point((t.x + .5) * SIDE, (t.y + .5) * SIDE);
      const s = this.place(this.bake(`land:${season}:${t.terrain}:${t.variant}:${t.parcel >= 0}`, () => landscape(t.terrain, t.parcel >= 0, season, t.variant), new Rectangle(-103, -90, 206, 145), 4), x, y);
      if (t.parcel < 0) s.alpha = .78; else { xs.push(x); ys.push(y); }
      this.ground.addChild(s);
    }
    for(const [x,y] of this.lots){
      const [u,v]=point(x*5+2.5,y*5+2.5);
      xs.push(u);ys.push(v);
      const lot=this.bake("opened-lot",()=>{
        const g=new Graphics();
        for(let i=0;i<25;i++)this.landCell(g,i%5-2.5,Math.floor(i/5)-2.5,1,i%2?0xd5dfa6:0xdde5ae,1,0xe7e6be);
        return g;
      });
      this.ground.addChild(this.place(lot,u,v));
    }
    this.span = { x0: Math.min(...xs) - 100, x1: Math.max(...xs) + 100, y0: Math.min(...ys) - 62, y1: Math.max(...ys) + 56 };
  }
  /** Nước, núi, linh mạch trên từng ô. Dựng lại khi có ô vừa xây hoặc vừa dỡ. */
  private drawPatches(v: ClanView): void {
    const key = JSON.stringify(v.land.plots) + v.land.parcels.length + ":" + v.land.cells.map((c) => c ? 1 : 0).join(""); if (key === this.patchKey) return; this.patchKey = key;
    for (const c of this.patches.removeChildren()) c.destroy();
    for (const [at,mode] of Object.entries(v.land.plots ?? {})) {
      const [i,j]=this.xy(Number(at));
      const garden=gardens[mode-3];
      if(garden){
        const bed=new Sprite(Texture.from(garden));
        // Mỗi vườn chiếm trọn ô, tâm mặt đất trùng với tâm ô.
        bed.width=20;bed.height=13;bed.anchor.set(.5,.56);
        bed.position.set(...point(i+.5,j+.5));this.patches.addChild(bed);continue;
      }
      const tile=this.bake("plot:"+mode,()=>{
        const g=new Graphics();
        if(mode<=2){
          // Cầu vồng nhẹ, mỗi tấm ván chạy ngang mặt cầu.
          const pos=(x:number,y:number)=>[(x-y)*CELL_HW*(mode===1?1:-1),(x+y)*CELL_HH-1.8*(1-4*x*x)];
          for(let a=-5;a<5;a++){
            const x=a/10,z=(a+1)/10;
            g.poly([...pos(x,-.22),...pos(z,-.22),...pos(z,.22),...pos(x,.22)]).fill(a%2?0xe8bd78:0xd49c62).stroke({color:0x68452c,width:.18});
          }
          for(const y of [-.22,.22]){
            for(let a=-2;a<=2;a++){
              const [x,h]=pos(a/4,y) as [number,number];
              g.moveTo(x,h).lineTo(x,h-2).stroke({color:0x8a3323,width:.48}).circle(x,h-2,.36).fill(0xf4c66d);
              if(a>-2){const [u,v]=pos((a-1)/4,y) as [number,number];g.moveTo(u,v-1.5).lineTo(x,h-1.5).stroke({color:0x9b3727,width:.34});}
            }
          }
        }else{
          g.poly([-9,0,0,-4.5,9,0,0,4.5]).fill(0x946643).stroke({color:0xe6be88,width:.6});
          for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
            const x=(a-b)*1.65,y=(a+b)*.82;
            g.ellipse(x,y,1.25,.78).fill(0x346742).circle(x-.44,y-.48,.63).fill(0x82ae54).circle(x+.3,y-.84,.66).fill([0xf07428,0xc82b21,0xc6f8ff][mode-3]!);
          }
        }
        return g;
      });
      this.patches.addChild(this.place(tile,...point(i+.5,j+.5)));
    }
    v.land.parcels.forEach((p, n) => p.terrain.forEach((kind, c) => {
      const k = n * 100 + c, vein = p.veins.includes(c), built = !!v.land.cells[k]; if (kind !== 2 && !vein) return;
      const [i, j] = this.xy(k), look = k % 4;
      this.patches.addChild(this.place(this.bake(`patch:${kind}:${vein}:${built}:${look}`, () => patch(kind === 2 ? 2 : 0, vein, built, look)), ...point(i + .5, j + .5)));
    }));
  }
  /** Chỉ thay sprite của ô vừa đổi, nên đặt một công trình không dựng lại cả làng. Việc đang chờ xây thì hiện mờ, lưu bằng số âm. */
  private drawCells(v: ClanView): void {
    const look = [...v.land.cells]; for (const q of v.queue) if (q.level === 1) look[q.cell] = -pack(q.id, q.grade, 1);
    for (const [k, old] of this.built) if (look[k] !== old.cell) { old.sprite.destroy(); this.built.delete(k); }
    look.forEach((cell, k) => {
      if (!cell || this.built.has(k)) return;
      const [i, j] = this.xy(k), real = Math.abs(cell), sprite = this.place(this.building(cellId(real), cellLevel(real), cellFacing(real)), ...point(i + .5, j + .5));
      if (cellFacing(real) % 2) {
        sprite.anchor.x = 1;
        sprite.scale.x *= -1;
      }
      if (cell < 0) sprite.alpha = .45;
      this.built.set(k, { cell, sprite }); this.things.addChild(sprite);
    });
    // Dấu than đỏ: công trình không chạy vì chưa có người quản lý hoặc thiếu hàng. Mũi tên vàng: đang chờ nâng cấp.
    const g = this.alerts; g.clear();
    v.land.cells.forEach((cell, k) => { if (!cell || v.land.runs[k] || isHome(BUILDINGS.get(cellId(cell))!)) return; const [i, j] = this.xy(k), [x, y] = point(i + .5, j + .5); g.circle(x + 5, y - 12, 2.6).fill(0xd8432f).stroke({ color: 0xffffff, width: .6 }).rect(x + 4.6, y - 13.5, .8, 1.9).fill(0xffffff).circle(x + 5, y - 10.7, .45).fill(0xffffff); });
    for (const q of v.queue) if (q.level > 1) { const [i, j] = this.xy(q.cell), [x, y] = point(i + .5, j + .5); g.poly([x - 5, y - 15, x - 2.4, y - 11.8, x - 4, y - 11.8, x - 4, y - 9.4, x - 6, y - 9.4, x - 6, y - 11.8, x - 7.6, y - 11.8]).fill(0xf0b73a).stroke({ color: 0x3b4466, width: .5 }); }
  }
  turnPreview(facing: number) { this.facing = facing; this.drawMarks(); }

  private drawMarks(): void {
    for (const item of this.previewLayer.removeChildren()) item.destroy();
    const g = this.marks; g.clear();
    const quad = (k: number) => { const [i, j] = this.xy(k); return [...point(i, j), ...point(i + 1, j), ...point(i + 1, j + 1), ...point(i, j + 1)]; };
    if (this.mode !== "tap") for (let k = 0; k < this.cells.length; k++) if (this.free(k)) g.poly(quad(k)).fill({ color: 0xffffff, alpha: .16 }).stroke({ color: 0xffffff, width: .5, alpha: .7 });
    if (this.brush) {
      const { hover, stroke, id } = this.brush;
      const cells = stroke.size ? [...stroke] : hover >= 0 && this.free(hover) ? [hover] : [];
      const valid = this.on.preview(cells.length);
      if (hover >= 0 && !this.free(hover)) g.poly(quad(hover)).fill({ color: 0xff6b5a, alpha: .6 });
      const b = this.building(id, 1, this.facing);
      for (const k of cells) {
        const [i,j] = this.xy(k), s = this.place(b, ...point(i+.5,j+.5));
        if (this.facing % 2) { s.anchor.x = 1; s.scale.x *= -1; }
        s.alpha = .76;
        if (!valid) s.tint = 0xff7566;
        this.previewLayer.addChild(s);
        g.poly(quad(k)).fill({ color: valid ? 0xffdf70 : 0xff6b5a, alpha: .8 });
      }
    }
    if (this.picked >= 0) g.poly(quad(this.picked)).fill({ color: 0xffd54a, alpha: .14 }).stroke({ color: 0xffffff, width: 1.2 });
  }

  /** Đường đi là các mép ô, nên làng xây kín vẫn đi được. */
  private onRoad(i: number, j: number): boolean { return this.at(i, j) >= 0 && this.at(i - 1, j - 1) >= 0; }
  /** Giữ người đang đi, chỉ thêm bớt phần chênh, để làng không nháy khi số liệu đổi. */
  private populate(looks: Look[], seed: number, masters: readonly (readonly Master[])[]): void {
    const want = new Map<Look, number>(); for (const l of looks) want.set(l, (want.get(l) ?? 0) + 1);
    this.walkers = this.walkers.filter((w) => {
      const n = want.get(w.look) ?? 0, ok = n > 0 && !w.master && this.onRoad(w.ti, w.tj);
      if (ok) want.set(w.look, n - 1); else w.box.destroy({ children: true });
      return ok;
    });
    let k = this.walkers.length;
    for (const [look, n] of want) for (let c = 0; c < n; c++) {
      const rng = new Rng((seed + Math.imul(++k, 0x9e3779b1)) >>> 0), index=rng.int(this.cells.length), side=index<this.parcels.length*100?SIDE:5;
      const [x,y]=this.xy(index-index%(side*side));
      let i = x + 1 + rng.int(side-1), j = y + 1 + rng.int(side-1);
      for (let tries = 0; tries < 81 && this.wet(i,j) && this.wet(i-1,j) && this.wet(i,j-1) && this.wet(i-1,j-1); tries++) {
        if (++i === x + side) { i = x + 1; j = y + 1 + (j-y)%(side-1); }
      }
      // Người có pháp thân mang đúng dung mạo và giới tính của mình.
      const master=masters[(ranks[look]??0)-4]?.[c];
      const body = look === "child" ? undefined : master ? citizenTexture(master) : walkerTexture(seed + k, look === "elder");
      const b = this.bake(`person:${look}:${body?.uid ?? 0}`, () => person(look, body), undefined, 8), art = new Sprite(b.tex), box = new Container();
      art.position.set(b.x,b.y);box.addChild(art);
      if(!flies(look)){
        // Tách gấu áo và hai chân trên cùng một texture, không đổi mặt hay nghề.
        const bottom=-b.y-3, split=-b.x;
        const part=(x:number,y:number,width:number,height:number)=>new Texture({source:b.tex.source,frame:new Rectangle(x,y,width,height)});
        art.texture=part(0,0,b.tex.width,bottom+.2);
        for(const [x,width] of [[0,split],[split,b.tex.width-split]] as const){
          const foot=new Sprite(part(x,bottom,width,b.tex.height-bottom));
          foot.position.set(x+b.x,-3);box.addChild(foot);
        }
      }
      box.scale.set(SIZE);this.things.addChild(box);
      const w: Walker = { side, look, box, i, j, ti: i, tj: j, elapsed: 0, duration: 0, t: 1, pace: 2950 + rng.int(1550), rest: rng.int(3600), rng };
      if(master)w.master=master; this.walkers.push(w); this.put(w, 0);
    }
  }
  /** Đi trong mảnh đang sống. Đường nằm trên mép các ô, kể cả giữa hai ô đã xây. */
  private destination(w: Walker): Visit {
    const {side}=w, px=Math.floor(w.i/side)*side, py=Math.floor(w.j/side)*side;
    const start = this.at(px, py);
    const places: Visit[] = [], fields: Visit[] = [];
    for (let k = start; k < start + side*side; k++) {
      const cell = this.cells[k]; if (!cell) continue;
      const b = BUILDINGS.get(cellId(cell))!, field = b.group === "Trồng trọt" && !/kho|phân/i.test(b.name);
      if (field ? w.look !== "farm" : !isHome(b) && (w.look === "child" || b.site === 2)) continue;
      const [x, y] = this.xy(k);
      const site = { k, cell, field, i: Math.min(x + 1, px + side-1), j: Math.min(y + 1, py + side-1) };
      (field ? fields : places).push(site);
    }
    if (fields.length && w.rng.int(4)) return w.rng.pick(fields);
    if (places.length && w.rng.int(3)) return w.rng.pick(places);
    return { i: px + 1 + w.rng.int(side-1), j: py + 1 + w.rng.int(side-1), k: -1, field: false, cell: 0 };
  }

  private visit(w: Walker, site: Visit, ms: number) {
    const [x, y] = this.xy(site.k);
    w.elapsed += ms;
    const f = Math.min(1, w.elapsed / 1800, Math.max(0, (w.duration - w.elapsed) / 1800));
    const work = f === 1 && site.field;
    const a = w.i + (x + (site.field ? .55 : .78) - w.i) * f;
    const b = w.j + (y + (site.field ? .55 : .78) - w.j) * f;
    const [sx, sy] = point(a,b);
    w.box.position.set(sx,sy);
    w.box.zIndex = Math.max(sy, point(x+.5,y+.5)[1]+.1);
    w.box.alpha = site.field ? 1 : Math.min(1, (1-f)*4);
    w.box.rotation = work ? Math.sign(w.box.scale.x) * .22 * (1 - Math.cos(w.elapsed / 410)) : 0;
    w.box.scale.x = (a-b < w.i-w.j ? -SIZE : SIZE) * (w.elapsed > w.duration / 2 ? -1 : 1);
    if (w.elapsed >= w.duration) {
      w.duration = 0; w.visit = undefined; w.rest = 1200 + w.rng.int(1800);
    }
  }

  private scouts=new Container();
  private patrols:{box:Container;body:Sprite;x:number;y:number;dir:number}[]=[];
  private patrolKey="";
  private phase=0;

  // Chọn hai cạnh biên nhìn thấy từ cổng làng. Không chiếm ô đất hay cản đặt nhà.
  private patrol(v:ClanView){
    const stage=Math.min(v.army.stage,v.army.open-1);
    const key=stage+":"+this.cells.length;
    if(this.patrolKey===key)return;
    this.patrolKey=key;
    this.scouts.removeChildren().forEach(c=>c.destroy({children:true}));
    this.patrols=[];
    for(const dir of [-1,1]){
      const picture=monsterArt(MONSTERS[stage*2+(dir===1?1:0)]!);
      if(!picture)continue;
      const edges=[...this.parcels.map(p=>[p[0]!*SIDE,p[1]!*SIDE,10] as const),...this.lots.map(([x,y])=>[x*5,y*5,5] as const)]
        .filter(([i,j,w])=>this.at(i+(dir===1?w:0),j+(dir===-1?w:0))<0)
        .sort(([a,b],[c,d])=>dir*((c-d)-(a-b)));
      const [i,j,width]=edges[0]!;
      const [x,y]=point(i+(dir===1?width+1.25:width*.35),j+(dir===-1?width+1.25:width*.35));
      const box=new Container(), body=new Sprite(Texture.from(picture));
      body.anchor.set(.5,.9);
      body.scale.set(-dir*17/picture.width,17/picture.height);
      const mark=new Graphics().ellipse(0,0,7,2.3).fill({color:0x361b12,alpha:.22})
        .ellipse(0,0,8,3).stroke({color:0xbe522d,width:.55})
        .poly([0,-21,2.3,-18.5,0,-16,-2.3,-18.5]).fill(0xb94128).stroke({color:0xffe7ac,width:.55})
        .circle(0,-18.5,.63).fill(0xffefbe);
      box.addChild(mark,body); box.position.set(x,y);
      this.scouts.addChild(box);
      this.patrols.push({box,body,x,y,dir});
    }
  }
  private patrolAt(p:{x:number;y:number}){
    if(this.mode!=="tap")return false;
    const x=(p.x-this.root.x)/this.zoom,y=(p.y-this.root.y)/this.zoom;
    return this.patrols.some(({box})=>Math.abs(x-box.x)<=Math.max(9,18/this.zoom) && Math.abs(y-box.y+10)<=Math.max(12,18/this.zoom));
  }
  private walk(ms: number): void {
    if (this.calm) return;
    this.phase+=ms/1900;
    for(const {box,body,x,y,dir} of this.patrols){
      const phase=this.phase+dir, offset=7*Math.sin(phase);
      box.position.set(x-dir*offset,y+offset/2);
      body.scale.x=-dir*Math.sign(Math.cos(phase)||1)*Math.abs(body.scale.y);
      body.y=-.45*Math.abs(Math.sin(phase*7));
    }
    const now = performance.now();
    for (const w of this.walkers) {
      if (w.rest > 0) { w.rest -= ms; continue; }
      if (w.duration && w.visit) {
        if (this.cells[w.visit.k] !== w.visit.cell) w.elapsed = w.duration;
        this.visit(w, w.visit, ms); continue;
      }
      w.t += ms / (flies(w.look) ? w.pace * .5 : w.pace);
      if (w.t >= 1) {
        w.i = w.ti; w.j = w.tj; w.t -= 1;
        if (!w.visit) {
          w.visit = this.destination(w);
          if (!flies(w.look)) w.route = roadPath(w.i, w.j, w.visit.i, w.visit.j, this.wet,w.side);
        }
        const target = w.visit;
        const di = target.i - w.i, dj = target.j - w.j;
        if (!di && !dj) {
          if (target.k >= 0 && this.cells[target.k] === target.cell && !flies(w.look)) {
            w.duration = 7500 + w.rng.int(6200); w.elapsed = 0;
          } else { w.visit = undefined; w.rest = 1700 + w.rng.int(3000); }
          w.t = 1;
        } else if (w.route) {
          const next = w.route.shift();
          if (next) [w.ti,w.tj] = next;
          else { w.visit = undefined; w.rest = 1000; w.t = 1; }
        } else if (di && (!dj || Math.abs(di) >= Math.abs(dj))) w.ti += Math.sign(di);
        else w.tj += Math.sign(dj);
      }
      this.put(w, now);
    }
  }
  private put(w: Walker, now: number): void {
    const moving = w.rest <= 0 && (w.ti !== w.i || w.tj !== w.j), [x, y] = point(w.i + (w.ti - w.i) * w.t, w.j + (w.tj - w.j) * w.t), fly = flies(w.look);
    const offset=w.halo?1:0;
    if(w.halo)w.halo.alpha=.88+.12*Math.sin(now/660+w.pace);
    if(!fly){
      const stride=moving?Math.sin(now/211+w.pace):0;
      w.box.children[offset+1]!.rotation=stride*.43;
      w.box.children[offset+2]!.rotation=-stride*.43;
      w.box.children[offset]!.skew.x=.032*stride;
    }
    w.box.position.set(x, fly ? y - 9 + Math.sin(now / 500 + w.pace) * .5 : y - (moving ? Math.abs(Math.sin(now / 235 + w.pace)) * .095 : 0));
    w.box.zIndex = fly ? y + 40 : y;
    const dx = (w.ti - w.i) - (w.tj - w.j); if (dx) w.box.scale.x = dx > 0 ? SIZE : -SIZE;
  }

  /** Phần khung bị thanh và bảng che, để căn làng vào chỗ còn thấy. */
  inset = { top: 0, right: 0, bottom: 0 };
  setPanel(open: boolean) {
    const right = open && innerWidth > 760 ? 380 : 0;
    if (this.inset.right === right) return;
    this.x += (right - this.inset.right) / (2 * this.zoom);
    this.inset.right = right;
    this.view();
  }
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
  screenOf(cell: number): { x: number; y: number } { const [i, j] = this.xy(cell), [x, y] = point(i + .5, j + .5), r = this.app.canvas.getBoundingClientRect(); return { x: r.left + this.app.screen.width / 2 + (x - this.x) * this.zoom, y: r.top + this.app.screen.height / 2 + (y - this.y) * this.zoom }; }
  private hit(p: { x: number; y: number }): number {
    const x = ((p.x - this.app.screen.width / 2) / this.zoom + this.x) / CELL_HW, y = ((p.y - this.app.screen.height / 2) / this.zoom + this.y) / CELL_HH;
    return this.at(Math.floor((x + y) / 2), Math.floor((y - x) / 2));
  }
  private controls(): void {
    const c = this.app.canvas, at = (e: { clientX: number; clientY: number }) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const spread = () => { const [a, b] = [...this.pointers.values()]; return a && b ? { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : undefined; };
    const paint = (k: number) => { const b = this.brush; if (b && k >= 0 && this.free(k) && !b.stroke.has(k) && b.stroke.size < Math.min(100, this.on.limit())) { b.stroke.add(k); this.drawMarks(); } };
    c.addEventListener("pointerleave", () => {
      if (this.brush && !this.brush.painting) { this.brush.hover = -1; this.drawMarks(); }
    });
    c.addEventListener("wheel", (e) => { e.preventDefault(); const p = at(e); this.zoomBy(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
    c.addEventListener("pointerdown", (e) => {
      if (!this.pointers.size) this.moved = 0;
      const p = at(e); this.pointers.set(e.pointerId, p); c.setPointerCapture(e.pointerId);
      // Hai ngón là phóng to: bỏ nét đang tô.
      if (this.pointers.size > 1) { if (this.brush) { this.brush.painting = false; this.brush.stroke.clear(); this.drawMarks(); } return; }
      if(this.edges.length){const edge=this.edgeAt(p);this.dragLot=!!edge;if(edge)this.highlight(edge);return;}
      const k = this.hit(p); if (this.brush && k >= 0 && this.free(k)) { this.brush.painting = true; paint(k); }
    });
    c.addEventListener("pointermove", (e) => {
      const p = at(e), old = this.pointers.get(e.pointerId);
      if (!old) { if (this.brush && e.pointerType === "mouse") { const k = this.hit(p); if (k !== this.brush.hover) { this.brush.hover = k; this.drawMarks(); } } return; }
      const before = spread(); this.pointers.set(e.pointerId, p);
      if (before) { const after = spread()!; this.moved = 99; if (before.d > 0) this.zoomBy(after.d / before.d, after.x, after.y); return; }
      if(this.dragLot){const edge=this.edgeAt(p);if(edge!==this.selected)this.highlight(edge);return;}
      if (this.brush?.painting) { paint(this.hit(p)); return; }
      this.moved += Math.hypot(p.x - old.x, p.y - old.y);
      this.x -= (p.x - old.x) / this.zoom; this.y -= (p.y - old.y) / this.zoom; this.view();
    });
    c.addEventListener("pointerup", (e) => {
      if (!this.pointers.delete(e.pointerId) || this.pointers.size) return;
      if(this.edges.length){if(this.dragLot)this.highlight(this.edgeAt(at(e)));this.dragLot=false;return;}
      if (this.brush?.painting) { const cells = [...this.brush.stroke]; this.brush.hover = -1; this.brush.painting = false; this.brush.stroke.clear(); this.drawMarks(); if (cells.length) this.on.paint(cells); return; }
      if (this.moved <= 8) {
        const p=at(e),cell=this.hit(p);
        if(cell<0 && this.patrolAt(p))this.on.encounter();else this.on.tap(cell);
      }
    });
    c.addEventListener("pointercancel", (e) => { this.pointers.delete(e.pointerId); if (this.brush) { this.brush.painting = false; this.brush.stroke.clear(); this.drawMarks(); } });
  }
}

import { patrolPose, type Patrol } from "./patrol.js";
import { faceGroup } from "./illustratedFace.js";
import { paintAnime } from "./animeTexture.js";
import { Container, Graphics, Sprite, Text, Texture, type Application } from "pixi.js";
import {
  highestRarity, BODY_PLANS, COLOR_PALETTE, HUMAN_UPPER, composeVisual, effectiveGenes, gene,
  type GameConfig, type GeneRef, type VisualDef,
} from "@gameque/shared";
import { BudgetCache } from "./budgetCache.js";
import { PopulationView, clusterPopulation, type Cluster, type Positioned, type Viewport } from "./populationView.js";
import { artStyle } from "./appearance.js";
import { stickmanSvg } from "./svg.js";
import { buildRig } from "./rig.js";

export interface RenderIndividual extends Positioned {
  role?: string;
  mood?: "happy"|"sad";
  faceLeft?: boolean;
  seed?:number;
  speciesId?:number;
  rarity?:string;
  motion?: Patrol;
  genes: GeneRef[];
  look: Int16Array;
  equip: string[];
}

const MAX_DETAILS = 192;
const TEXTURE_SIZE = 96;
const MAX_MARKERS = 512;
interface Actor { sprite: Sprite; label: Text }
interface Baked {texture:Texture;scale:number}

/** Hình gene chỉ dựng cho vùng nhìn thấy; texture và actor đều có ngân sách cố định. */
export class PopulationRenderer {
  readonly stage = new Container();
  private index = new PopulationView<RenderIndividual>([]);
  private readonly actors: Actor[] = [];
  private readonly descriptions = new Map<string, { ind: RenderIndividual; codes: GeneRef[]; rarity:string|undefined; style:ReturnType<typeof artStyle>; action: "rest" | "fight" }>();
  private action: "rest" | "fight" = "rest";
  private readonly flashes = new Graphics();
  private readonly cache: BudgetCache<Baked>;
  private readonly dot: Texture;
  private elapsed = 0;
  private dirty = true;
  private planDirty = true;
  private visible: RenderIndividual[] = [];
  private keys: string[] = [];
  private groups: Cluster[] = [];
  private detailed = false;
  /** Chiều cao hình một con (đơn vị thế giới). Bản đồ dùng nhỏ để con vật nhỏ so với ô đất; xem trận dùng mặc định. */
  unitSize = 64;
  private total = 0;
  private view: Viewport = { x: 0, y: 0, width: 1000, height: 700 };
  private zoom = 1;
  private lastStats = "";
  constructor(private readonly app: Application, private readonly cfg: GameConfig, private readonly visuals: Map<string, VisualDef>) {
    const marker = new Graphics().circle(0, 0, 6).fill(0x9fd8a7).circle(0, 0, 6).stroke({ color: 0x254c39, width: 1 });
    this.dot = app.renderer.generateTexture(marker);
    marker.destroy();
    this.cache = new BudgetCache(MAX_DETAILS, 2, (key) => this.bake(key), (t) => t.texture.destroy(true), () => { this.dirty = true; });
    this.stage.sortableChildren=true;this.flashes.zIndex=1000000000;
  }
  setPopulation(items: readonly RenderIndividual[]): void {
    this.index = new PopulationView(items);
    this.total = items.length;
    this.planDirty = true;
    this.dirty = true;
  }
  setView(view: Viewport, zoom: number): void {
    this.view = view;
    this.zoom = zoom;
    this.planDirty = true;
    this.stage.scale.set(zoom);
    this.stage.position.set(-view.x * zoom, -view.y * zoom);
    this.dirty = true;
  }
  get stats(): string { return this.lastStats; }
  setAction(action: "rest" | "fight"): void {
    this.action = action;
    this.planDirty = this.dirty = true;
  }
  flash(points: readonly Positioned[]): void {
    this.flashes.clear();
    let count = 0;
    for (const p of points) {
      if (p.x < this.view.x || p.x > this.view.x + this.view.width || p.y < this.view.y || p.y > this.view.y + this.view.height) continue;
      const r = 7 / this.zoom;
      this.flashes.circle(p.x, p.y - 8, r).stroke({ color: 0xffd46e, width: 2 / this.zoom });
      if (++count >= 64) break;
    }
    this.flashes.alpha = 1;
    this.stage.addChild(this.flashes);
  }
  animate(deltaMs: number): void {
    // Giữ nguyên neo dưới chân và tỉ lệ gốc, không dựng lại texture theo khung hình.
    this.elapsed+=deltaMs;
    if(this.detailed&&!this.planDirty){
      for(let n=0;n<this.visible.length;n++){
        const {sprite,label}=this.actors[n]!;
        const unit=this.visible[n]!;
        if(unit.motion){
          const pose=patrolPose(unit.motion,this.elapsed);
          sprite.position.set(unit.x+pose.x,unit.y+pose.y);
          sprite.rotation=pose.turn;
          const scale=Math.abs(sprite.scale.x);
          sprite.scale.set(scale*pose.facing,scale*pose.stretch);
          sprite.zIndex=sprite.y;
          if(label.visible){
            label.position.set(sprite.x,sprite.y+Math.min(9/this.zoom,this.unitSize*.15+4/this.zoom));
            label.zIndex=sprite.y+.1;
          }
          continue;
        }
        sprite.scale.y=Math.abs(sprite.scale.x)*(1.015+.015*Math.sin(this.elapsed*Math.PI/1000+this.visible[n]!.id*2.4));
      }
    }
    this.flashes.alpha = Math.max(0, this.flashes.alpha - deltaMs / 250);
  }
  remove(ids: readonly number[]): void {
    for (const id of ids) if (this.index.remove(id)) this.total--;
    this.planDirty = true;
    this.dirty = true;
  }
  private actor(at: number): Actor {
    if (!this.actors[at]) {
      const sprite = new Sprite(this.dot);
      const label = new Text({ text: "", style: { fontFamily: "sans-serif", fontSize: 12, fill: 0x284d38 } });
      label.anchor.set(0.5, 0);
      this.stage.addChild(sprite, label);
      this.actors.push({ sprite, label });
    }
    return this.actors[at]!;
  }
  render(): void {
    if (!this.dirty) return;
    this.dirty = false;
    if (this.planDirty) this.plan();
    const { visible, detailed, keys, groups } = this;
    const count = detailed ? visible.length : groups.length;
    for (let n = 0; n < count; n++) {
      const actor = this.actor(n);
      const point = detailed ? visible[n]! : groups[n]!;
      const texture = detailed ? this.cache.read(keys[n]!) : undefined;
      actor.sprite.texture = texture?.texture ?? this.dot;
      actor.sprite.anchor.set(0.5, texture ? 128 / 138 : 0.5);
      actor.sprite.position.set(point.x, point.y);
      actor.sprite.rotation=0;
      actor.sprite.zIndex=point.y;actor.label.zIndex=point.y+.1;
      actor.sprite.scale.set(texture ? this.unitSize / TEXTURE_SIZE*texture.scale : 1 / this.zoom);
      if(detailed && visible[n]!.faceLeft)actor.sprite.scale.x*=-1;
      actor.sprite.visible = true;
      const label = detailed ? (this.zoom>=1.5?(point as RenderIndividual).role??"":"") : String(groups[n]!.count);
      if (actor.label.text !== label) actor.label.text = label;
      actor.label.visible = !!label;
      actor.label.position.set(point.x, point.y + Math.min(9 / this.zoom, this.unitSize * 0.15 + 4 / this.zoom));
      actor.label.scale.set(1 / this.zoom);
    }
    for (let n = count; n < this.actors.length; n++) {
      this.actors[n]!.sprite.visible = false;
      this.actors[n]!.label.visible = false;
      this.actors[n]!.sprite.texture = this.dot;
    }
    if(detailed)this.animate(0);
    this.lastStats = `${this.total.toLocaleString("vi-VN")} con · đang thấy ${visible.length} · ${detailed ? "chi tiết" : "gộp đàn"}\n${count} biểu tượng · ${this.cache.size}/${MAX_DETAILS} hình đệm · đang dựng ${this.cache.loading}/2`;
  }
  private plan(): void {
    this.planDirty = false;
    const visible = this.visible = this.index.query(this.view, 80);
    const cx = this.view.x + this.view.width / 2, cy = this.view.y + this.view.height / 2;
    if (visible.length <= MAX_DETAILS) visible.sort((a, b) =>
      (a.x - cx) ** 2 + (a.y - cy) ** 2 - (b.x - cx) ** 2 - (b.y - cy) ** 2);
    const detailed = this.detailed = this.zoom >= 0.9 && visible.length <= MAX_DETAILS;
    this.descriptions.clear();
    const keys = this.keys = [] as string[];
    const style=artStyle();
    if (detailed) for (const ind of visible) {
      // Bỏ gene không ảnh hưởng hình khỏi khóa; giữ nguyên thứ tự ưu tiên gene.
      const active=effectiveGenes(this.cfg,ind.genes);
      const rarity=style==="minhhoa"&&this.action==="fight"?ind.rarity??highestRarity(active.map(g=>gene(this.cfg,g.code))):undefined;
      const codes = active.filter((g) => g.code==="PT026" || this.visuals.has(g.code) || BODY_PLANS[g.code] || COLOR_PALETTE[g.code] || g.code === HUMAN_UPPER);
      const face=style==="minhhoa"?[ind.speciesId??0,faceGroup(ind.seed??ind.id)]:null;
      const key = JSON.stringify([face,codes.map((g) => g.code), [...ind.look], ind.equip, style, rarity, this.action==="fight"?"fight":style!=="phac"?ind.mood??"happy":"rest"]);
      this.descriptions.set(key, { ind, codes, rarity, style, action: this.action });
      keys.push(key);
    }
    this.cache.setWanted(keys);
    let cell = 64 / this.zoom;
    let groups = detailed ? [] : clusterPopulation(visible, cell);
    while (groups.length > MAX_MARKERS) groups = clusterPopulation(visible, cell *= 2);
    this.groups = groups;
  }
  private async bake(key: string): Promise<Baked> {
    const desc = this.descriptions.get(key);
    if (!desc) throw new Error("Cá thể đã ra khỏi vùng nhìn");
    const { ind, codes, action } = desc;
    const genes = codes.map((g) => ({ code: g.code, rarity: gene(this.cfg, g.code).rarity }));
    const composed = composeVisual(genes, this.visuals, ind.look, ind.equip);
    if(desc.rarity)composed.highestRarity=desc.rarity;
    const color = codes.find((g) => COLOR_PALETTE[g.code]);
    const svg = stickmanSvg(composed, { palette: { line: COLOR_PALETTE[color?.code ?? "NH001"]! }, seed:ind.seed??ind.id,speciesId:ind.speciesId,size: TEXTURE_SIZE, id: "unit", action, style: desc.style, detail:action==="fight"?"mid":"low", mood:action==="fight"?"fight":ind.mood });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(TEXTURE_SIZE * 0.86);
    canvas.height = TEXTURE_SIZE;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Không tạo được bề mặt vẽ");
    if(desc.style==="anime"||desc.style==="minhhoa")paintAnime(ctx,svg);
    else {
      const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      } finally { URL.revokeObjectURL(url); }
    }
    return {texture:Texture.from(canvas, true),scale:Math.max(1,buildRig(composed,"#666666").scale)};
  }
  destroy(): void {
    this.cache.destroy();
    this.stage.destroy({ children: true });
    if (!this.flashes.destroyed) this.flashes.destroy();
    this.dot.destroy(true);
    this.descriptions.clear();
  }
}

import { unitMood } from "./render/appearance.js";
import { Application, Container, Graphics, Rectangle, Sprite, Text, type Texture } from "pixi.js";
import { patrol } from "./render/patrol.js";
import { drawTerrainGrid, HALF_H, HALF_W, STEP } from "./render/terrain.js";
import { drawBuilding, nestGroup } from "./render/plots.js";
import { GRID, landform, PLOT_NEST, blockedCells, fits, occupancy, terrainLinks, type Plot } from "@gameque/shared";
import buildingsJson from "../../../config/buildings.json";

const TIER:Record<string,string>=Object.fromEntries((buildingsJson as {code:string;tier:string}[]).map((b)=>[b.code,b.tier]));
/** Toạ độ bản đồ của góc ô nhỏ (ci, cj) trên ô lớn có tâm (x, y); ci, cj chạy 0..GRID. */
export const cellPoint=(x:number,y:number,ci:number,cj:number):[number,number]=>[x+(ci-cj)/GRID*HALF_W,y+((ci+cj)/GRID-1)*HALF_H];
interface Placement{tileId:number;size:number;ignoreId:number;label:string;onPick:(cx:number,cy:number)=>void}
import type { GameConfig, VisualDef } from "@gameque/shared";
import type { Snapshot } from "./api.js";
import { PopulationRenderer } from "./render/population.js";

const TILE_W=200,TILE_H=100;
/** Con vật nhỏ hẳn so với ô (ô rộng 200): khoảng 1/12 bề rộng ô. */
export const UNIT_SIZE=10;
/** Màu ô theo phong cách anime: [mặt trên, cạnh trái, cạnh phải, tên]. Có sẵn 17 loại ô của thiết kế 06; ô mới chỉ cần thêm dòng. */
export const TERRAIN_STYLE:Record<string,[number,number,number,string]>={
  DONG_CO:[0x8fd46b,0x5f9f52,0x74b45c,"Đồng cỏ"],RUNG:[0x5fb57a,0x3d7f59,0x4f9a68,"Rừng"],HO:[0x7fd3e8,0x4a95b8,0x5fb0cf,"Hồ"],
  NUI_DA:[0xc9c4d6,0x8c86a3,0xa59fbb,"Núi đá"],SA_MAC:[0xf5d98e,0xc9a560,0xe0bf74,"Sa mạc"],DAM_LAY:[0x8fb87a,0x5d7f5a,0x739a69,"Đầm lầy"],
  RUNG_NAM:[0xb48fd6,0x7a5c9e,0x9474ba,"Rừng Nấm"],HANG_TOI:[0x6d6a86,0x44425a,0x58566f,"Hang tối"],HANG_PHA_LE:[0xb9e6f5,0x7cb2cf,0x9acbe2,"Hang Pha Lê"],
  NUI_CAO:[0xe2e0ef,0xa6a3bd,0xc2bfd6,"Núi cao"],BANG_GIA:[0xe8f6ff,0xa9cbe3,0xc8e1f2,"Băng giá"],NUI_LUA:[0xe36f5a,0x9b3f3b,0xbd5546,"Núi lửa"],
  BIEN_SAU:[0x4a8fd1,0x2c5f99,0x3b77b5,"Biển sâu"],BAI_BIEN:[0xf7e3b0,0xcdb17a,0xe3ca94,"Bãi biển"],DAT_DOC:[0xa6c25a,0x6c7f38,0x88a046,"Đất Độc"],
  TU_DIA:[0x5c4a6e,0x352a42,0x473858,"Tử Địa"],DAT_THIENG:[0xffe9a8,0xd6b660,0xebcf80,"Đất Thiêng"],
};
const OUTLINE=0x3b4466;
/** Mùa giống máy chủ: 288 nhịp (1 ngày thật) một mùa. */
export const seasonOf=(tick:number)=>Math.floor(tick/288)%4;
export const SEASON_NAMES=["Xuân","Hạ","Thu","Đông"];
const mix=(a:number,b:number,t:number)=>{const ch=(s:number)=>Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t);return(ch(16)<<16)|(ch(8)<<8)|ch(0);};
/** Mặt trên đổi màu theo mùa cho ô có cỏ cây. */
function seasonal(code:string,color:number,season:number):number{
  if(!["DONG_CO","RUNG","DAM_LAY","DAT_THIENG"].includes(code))return season===3&&code!=="SA_MAC"&&code!=="NUI_LUA"?mix(color,0xf4f8ff,.35):color;
  return season===0?mix(color,0xb8f0a0,.25):season===1?mix(color,0x6cc04a,.2):season===2?mix(color,0xe0a050,.45):mix(color,0xf2f6ff,.7);
}
/** Ngày/đêm theo giờ máy người chơi (nhẹ, chỉ đổi nền và độ tối). */
export function dayPhase(date=new Date()):"day"|"dusk"|"night"|"dawn"{const h=date.getHours();return h>=6&&h<17?"day":h>=17&&h<19?"dusk":h>=19||h<5?"night":"dawn";}
const PHASE_TINT={day:0xffffff,dawn:0xffe6dc,dusk:0xffd2b8,night:0x9aa6d8};
export type SculptTool="water"|"spring"|"land"|"raise"|"lower";
const SCULPT_TOOLS:[SculptTool,string,string][]=[["water","Đào nước","1 tín ngưỡng/ô"],["spring","Nguồn nước","20 tín ngưỡng · tự chảy"],["land","Đất phẳng","1 tín ngưỡng/ô · lấp nước"],["raise","Nâng","+1 bậc · 2 đá"],["lower","Hạ","−1 bậc · trả 1 đá"]];
const TOOL_COLOR:Record<SculptTool,number>={water:0x3fa9f5,spring:0x8ff3ff,land:0xd9b45a,raise:0x9b8f80,lower:0xff9e5e};
export const iso=(x:number,y:number):[number,number]=>[(x-y)*TILE_W/2,(x+y)*TILE_H/2];
/** Nền và hình gene cùng một camera; bản đồ chỉ dựng lại khi đổi dữ liệu/ô chọn. */
export class GameMap{
  private app=new Application();private tiles=new Container();private root=new Container();
  private population!:PopulationRenderer;private state?:Snapshot;private zoom=.9;private x=0;private y=0;private selected=1;private ready=false;private labels:Container[]=[];
  private placement?:Placement;private sculpt?:{tileId:number;tool:SculptTool;cells:Set<number>;painting:boolean;onApply:(tool:SculptTool,cells:number[])=>void};private preview?:[number,number];private grid=new Graphics();private bar?:HTMLDivElement;
  private plotCache=new Map<string,{tex:Texture;x:number;y:number}>();
  private drag?:{id:number;x:number;y:number;startX:number;startY:number;panX:number;panY:number};
  constructor(private host:HTMLElement,private cfg:GameConfig,private visuals:Map<string,VisualDef>,private onSelect:(id:number)=>void){}
  async init(){
    await this.app.init({resizeTo:this.host,backgroundAlpha:0,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true});
    this.host.append(this.app.canvas);this.app.stage.addChild(this.root);this.root.addChild(this.tiles);this.app.ticker.maxFPS=30;
    this.population=new PopulationRenderer(this.app,this.cfg,this.visuals);this.population.unitSize=UNIT_SIZE;this.app.stage.addChild(this.population.stage);this.ready=true;
    const c=this.app.canvas;
    c.addEventListener("wheel",(e)=>{e.preventDefault();this.zoom=Math.max(.25,Math.min(4,this.zoom*(e.deltaY<0?1.12:1/1.12)));this.view();},{passive:false});
    c.addEventListener("pointerdown",(e)=>{const sc=this.sculpt;if(sc){const cell=this.cellIn(sc.tileId,e.clientX,e.clientY,1);if(cell){sc.painting=true;sc.cells.add(cell[1]*GRID+cell[0]);c.setPointerCapture(e.pointerId);this.drawGrid();return;}}this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,panX:this.x,panY:this.y};c.setPointerCapture(e.pointerId);});
    c.addEventListener("pointermove",(e)=>{const sc=this.sculpt;if(sc?.painting){const cell=this.cellIn(sc.tileId,e.clientX,e.clientY,1);if(cell&&!sc.cells.has(cell[1]*GRID+cell[0])){sc.cells.add(cell[1]*GRID+cell[0]);this.drawGrid();}return;}const d=this.drag;if(this.placement&&e.pointerType==="mouse"&&(!d||Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<=8)){const cell=this.cellAt(e.clientX,e.clientY);if(cell){this.preview=cell;this.drawGrid();}}if(!d||d.id!==e.pointerId)return;this.x=d.panX-(e.clientX-d.x)/this.zoom;this.y=d.panY-(e.clientY-d.y)/this.zoom;this.view();});
    c.addEventListener("pointerup",(e)=>{const sc=this.sculpt;if(sc?.painting){sc.painting=false;const cells=[...sc.cells];sc.cells.clear();this.drawGrid();if(cells.length)sc.onApply(sc.tool,cells);return;}const d=this.drag;this.drag=undefined;if(!d||Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>8)return;const rect=c.getBoundingClientRect(),wx=(e.clientX-rect.left-this.app.screen.width/2)/this.zoom+this.x,wy=(e.clientY-rect.top-this.app.screen.height/2)/this.zoom+this.y;const xx=Math.round(wx/TILE_W+wy/TILE_H),yy=Math.round(wy/TILE_H-wx/TILE_W);if(this.placement){const cell=this.cellAt(e.clientX,e.clientY);if(!cell)return;const p=this.placement;const same=this.preview&&this.preview[0]===cell[0]&&this.preview[1]===cell[1];this.preview=cell;this.drawGrid();if((same||e.pointerType==="mouse")&&this.placeOk(cell)){this.stopPlacement();p.onPick(cell[0],cell[1]);}return;}
      const tile=this.state?.tiles.find((t)=>(t.x??0)===xx&&(t.y??0)===yy);if(tile)this.onSelect(tile.id);});
    c.addEventListener("pointercancel",()=>{this.drag=undefined;});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)this.app.stop();else this.app.start();});
    new ResizeObserver(()=>this.view()).observe(this.host);
    this.app.ticker.add((t)=>{this.population.animate(t.deltaMS);this.population.render();});this.view();
  }
  setState(s:Snapshot,selected:number){
    if(!this.ready)return;const first=!this.state,changed=this.state?.version!==s.version||this.state?.player.id!==s.player.id;this.state=s;this.selected=selected;this.draw();if(first)this.fit();if(!changed){this.view();return;}
    const positions=new Map(s.tiles.map(t=>[t.id,{
      center:iso(t.x??0,t.y??0),ground:landform(t.terrain,t.id,terrainLinks(s.tiles,t),t.edits),
      occupied:occupancy(t.plots??[])
    }])),leaders=new Set(s.social.groups.map((g)=>g.leaderId));
    // Đàn có tổ trên ô thì quanh quẩn gần tổ (bán kính ~3 ô nhỏ), không có tổ thì rải khắp ô.
    const nests=new Map<string,[number,number]>();for(const t of s.tiles)for(const n of t.plots??[])if(n.kind===PLOT_NEST&&n.mark<0)nests.set(`${t.id}:${n.owner}`,[n.cx+.5,n.cy+.5]);
    this.population.setPopulation(s.units.map(u=>{
      const tile=positions.get(u.tileId!)??positions.values().next().value!;
      const route=patrol(u.id,tile.ground,tile.occupied,nests.get(`${u.tileId}:${u.speciesId}`));
      const [ux,y]=cellPoint(...tile.center,route.i,route.j);
      const uy=y-route.level*STEP;
      const motion={...route.motion,dx:route.motion.dx*HALF_W,dy:route.motion.dy*HALF_H};
      return{id:u.id,motion,seed:u.seed,speciesId:u.speciesId,rarity:u.rarity,mood:unitMood(u),x:ux,y:uy,role:leaders.has(u.id)?"Thủ lĩnh":undefined,genes:u.codes.map((code)=>({code,tier:1,hidden:false})),look:Int16Array.from(u.look),equip:u.equip};}));this.view();
  }
  focus(id:number){const t=this.state?.tiles.find((t)=>t.id===id);if(t){[this.x,this.y]=iso(t.x??0,t.y??0);this.view();}}
  zoomBy(factor:number){this.zoom=Math.max(.25,Math.min(4,this.zoom*factor));this.view();}
  fit(){if(!this.state?.tiles.length)return;const pts=this.state.tiles.map((t)=>iso(t.x??0,t.y??0)),xs=pts.map((p)=>p[0]),ys=pts.map((p)=>p[1]);this.x=(Math.min(...xs)+Math.max(...xs))/2;this.y=(Math.min(...ys)+Math.max(...ys))/2;this.zoom=Math.max(.25,Math.min(1.4,this.app.screen.width/(Math.max(...xs)-Math.min(...xs)+230),this.app.screen.height/(Math.max(...ys)-Math.min(...ys)+180)));this.view();}
  private view(){if(!this.ready)return;const k=Math.min(1,1.1/this.zoom);for(const l of this.labels)l.scale.set(k);const width=this.app.screen.width/this.zoom,height=this.app.screen.height/this.zoom;this.root.scale.set(this.zoom);this.root.position.set(this.app.screen.width/2-this.x*this.zoom,this.app.screen.height/2-this.y*this.zoom);this.population.setView({x:this.x-width/2,y:this.y-height/2,width,height},this.zoom);}
  private terrainCache=new Map<string,Texture>();private terrainKey=new Map<number,string>();
  /** Mỗi (loại ô, mùa, biến thể) chỉ vẽ chi tiết một lần rồi dùng lại texture, nên bản đồ vẫn nhẹ. */
  private terrainTexture(code:string,season:number,tileId:number,links:number,edits?:readonly number[]):Texture{
    const key=`${code}:${season}:${tileId}:${links}:${edits?edits.join(","):""}`;let tex=this.terrainCache.get(key);
    // mỗi ô lớn chỉ giữ một texture: vẽ lại địa hình/đổi mùa thì bỏ texture cũ để không phình bộ nhớ
    const old=this.terrainKey.get(tileId);if(old!==undefined&&old!==key){this.terrainCache.get(old)?.destroy(true);this.terrainCache.delete(old);}this.terrainKey.set(tileId,key);
    if(!tex){const g=new Graphics();drawTerrainGrid(g,code,season,tileId,links,edits);tex=this.app.renderer.generateTexture({target:g,frame:new Rectangle(-110,-130,220,210),resolution:2});g.destroy();this.terrainCache.set(key,tex);}
    return tex;
  }
  /** Công trình/tổ nướng thành texture một lần theo (mã, cỡ, hoang), đặt ở tâm khối trên ô. */
  private plotSprite(p:Plot,x:number,y:number):Sprite{
    const abandoned=p.kind===PLOT_NEST&&p.mark>=0,key=`${p.code}:${p.size}:${p.kind===PLOT_NEST?p.level:0}:${abandoned}`;let entry=this.plotCache.get(key);
    if(!entry){let g:Container;if(p.kind===PLOT_NEST)g=nestGroup(p.code,abandoned,p.level);else{const b=new Graphics();drawBuilding(b,p.code,p.size,TIER[p.code]??"Đặc biệt");g=b;}
      const b=g.getLocalBounds(),frame=new Rectangle(Math.floor(b.x)-2,Math.floor(b.y)-2,Math.ceil(b.width)+4,Math.ceil(b.height)+4);
      entry={tex:this.app.renderer.generateTexture({target:g,frame,resolution:4}),x:frame.x,y:frame.y};g.destroy({children:true});this.plotCache.set(key,entry);}
    const [px,py]=cellPoint(x,y,p.cx+p.size/2,p.cy+p.size/2),sprite=new Sprite(entry.tex);
    sprite.position.set(px+entry.x,py+entry.y);sprite.label=String(py);return sprite;
  }
  /** Ô nhỏ dưới con trỏ trên ô đang đặt, đã dời để khối nằm giữa con trỏ và trọn trong lưới. */
  private cellAt(clientX:number,clientY:number):[number,number]|undefined{const p=this.placement;return p&&this.cellIn(p.tileId,clientX,clientY,p.size);}
  private cellIn(tileId:number,clientX:number,clientY:number,size:number):[number,number]|undefined{
    const p={size},t=this.state?.tiles.find((x)=>x.id===tileId);if(!t)return;
    const rect=this.app.canvas.getBoundingClientRect(),wx=(clientX-rect.left-this.app.screen.width/2)/this.zoom+this.x,wy=(clientY-rect.top-this.app.screen.height/2)/this.zoom+this.y;
    const [x,y]=iso(t.x??0,t.y??0),u=(wx-x)/98,v=(wy-y)/49,a=(u+v)/2+.5,b=(v-u)/2+.5;
    if(a<-.05||a>1.05||b<-.05||b>1.05)return;
    const half=Math.floor(p.size/2),clamp=(n:number)=>Math.max(0,Math.min(GRID-p.size,n));
    return[clamp(Math.floor(a*GRID)-half),clamp(Math.floor(b*GRID)-half)];
  }
  private placeOk([cx,cy]:[number,number]):boolean{
    const p=this.placement,t=p&&this.state?.tiles.find((x)=>x.id===p.tileId);
    return!!p&&!!t&&fits(blockedCells(t.terrain,t.id,terrainLinks(this.state!.tiles,t),t.edits),t.plots??[],cx,cy,p.size,p.ignoreId);
  }
  private drawGrid(){
    const g=this.grid;g.clear();
    if(this.sculpt){const sc=this.sculpt,t=this.state?.tiles.find((x)=>x.id===sc.tileId);if(!t)return;
      const [x,y]=iso(t.x??0,t.y??0),occ=occupancy(t.plots??[],-1),pt=(i:number,j:number)=>cellPoint(x,y,i,j),quad=(i:number,j:number)=>[...pt(i,j),...pt(i+1,j),...pt(i+1,j+1),...pt(i,j+1)];
      for(let k=0;k<GRID*GRID;k++)if(occ[k])g.poly(quad(k%GRID,Math.floor(k/GRID))).fill({color:0xff5a7a,alpha:.25});
      for(let k=0;k<=GRID;k++)g.moveTo(...pt(k,0)).lineTo(...pt(k,GRID)).moveTo(...pt(0,k)).lineTo(...pt(GRID,k));
      g.stroke({color:0xffffff,width:.6,alpha:.6});
      for(const k of sc.cells)g.poly(quad(k%GRID,Math.floor(k/GRID))).fill({color:TOOL_COLOR[sc.tool],alpha:.55}).stroke({color:0xffffff,width:.8});
      return;}
    const p=this.placement,t=p&&this.state?.tiles.find((x)=>x.id===p.tileId);if(!p||!t)return;
    const [x,y]=iso(t.x??0,t.y??0),blocked=blockedCells(t.terrain,t.id,terrainLinks(this.state!.tiles,t),t.edits),occ=occupancy(t.plots??[],p.ignoreId),pt=(i:number,j:number)=>cellPoint(x,y,i,j);
    const quad=(i:number,j:number,w:number)=>[...pt(i,j),...pt(i+w,j),...pt(i+w,j+w),...pt(i,j+w)];
    for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)if(blocked[j*GRID+i]||occ[j*GRID+i])g.poly(quad(i,j,1)).fill({color:0xff5a7a,alpha:.28});
    for(let k=0;k<=GRID;k++)g.moveTo(...pt(k,0)).lineTo(...pt(k,GRID)).moveTo(...pt(0,k)).lineTo(...pt(GRID,k));
    g.stroke({color:0xffffff,width:.8,alpha:.75});
    if(this.preview){const ok=this.placeOk(this.preview);g.poly(quad(this.preview[0],this.preview[1],p.size)).fill({color:ok?0x5fe08a:0xff5a7a,alpha:.5}).stroke({color:ok?0x2f9a55:0xd0304f,width:1.6});}
  }
  /** Chế độ đặt: phóng to vào ô, hiện lưới; chạm một lần để xem trước, chạm lại cùng chỗ (hoặc bấm chuột) để đặt. */
  startPlacement(p:Placement){
    this.sculpt=undefined;this.placement=p;this.preview=undefined;this.focus(p.tileId);this.zoom=Math.max(this.zoom,2.4);this.view();this.drawGrid();
    this.bar?.remove();const bar=this.bar=document.createElement("div");bar.className="place-bar";
    bar.innerHTML=`<span>Đặt <b></b> (${p.size}×${p.size}) · chạm để xem, chạm lại để đặt</span><button type="button">Huỷ</button>`;
    bar.querySelector("b")!.textContent=p.label;bar.querySelector("button")!.addEventListener("click",()=>this.stopPlacement());this.host.append(bar);
  }
  stopPlacement(){this.sculpt=undefined;this.placement=undefined;this.preview=undefined;this.grid.clear();this.bar?.remove();this.bar=undefined;}
  get placing(){return!!this.placement||!!this.sculpt;}
  /** Chế độ vẽ địa hình (T28): chọn công cụ, chạm hoặc kéo trên các ô nhỏ; thả tay thì gửi cả nét vẽ. */
  startSculpt(tileId:number,onApply:(tool:SculptTool,cells:number[])=>void){
    this.stopPlacement();this.sculpt={tileId,tool:"water",cells:new Set(),painting:false,onApply};this.focus(tileId);this.zoom=Math.max(this.zoom,2.4);this.view();this.drawGrid();
    const bar=this.bar=document.createElement("div");bar.className="place-bar sculpt-bar";
    bar.innerHTML=`<div class="sculpt-tools">${SCULPT_TOOLS.map(([k,name,cost])=>`<button type="button" data-tool="${k}" class="${k==="water"?"active":""}"><b>${name}</b><small>${cost}</small></button>`).join("")}</div><span>Chạm hoặc kéo trên ô để vẽ · ô có công trình/tổ bị bỏ qua</span><button type="button" data-done>Xong</button>`;
    bar.querySelectorAll<HTMLButtonElement>("[data-tool]").forEach((b)=>b.addEventListener("click",()=>{this.sculpt!.tool=b.dataset.tool as SculptTool;bar.querySelectorAll("[data-tool]").forEach((x)=>x.classList.toggle("active",x===b));}));
    bar.querySelector("[data-done]")!.addEventListener("click",()=>this.stopPlacement());this.host.append(bar);
  }
  private draw(){
    for(const child of this.tiles.removeChildren())if(child!==this.grid)child.destroy({children:true});
    this.labels=[];
    const season=seasonOf(this.state!.tick),phase=dayPhase();
    this.host.dataset.season=String(season);this.host.dataset.phase=phase;
    this.tiles.tint=PHASE_TINT[phase];
    const overlay:Container[]=[],plots:Sprite[]=[];
    for(const t of [...this.state!.tiles].sort((a,b)=>(a.x??0)+(a.y??0)-(b.x??0)-(b.y??0))){
      const [x,y]=iso(t.x??0,t.y??0),name=(TERRAIN_STYLE[t.terrain]??TERRAIN_STYLE.DONG_CO!)[3];
      const sel=t.id===this.selected;
      const sprite=new Sprite(this.terrainTexture(t.terrain,season,t.id,terrainLinks(this.state!.tiles,t),t.edits));sprite.position.set(x-110,y-130);this.tiles.addChild(sprite);
      if(sel)overlay.unshift(new Graphics().poly([x,y-49,x+98,y,x,y+49,x-98,y]).stroke({color:0xffffff,width:3}).poly([x,y-55,x+108,y,x,y+55,x-108,y]).stroke({color:0xff9ec7,width:2,alpha:.85}));
      const label=new Text({text:`${t.id} · ${t.buildingName??name} · ${Math.round(t.used/100)}/${Math.round(t.capacity/100)}`,style:{fontFamily:"Nunito,Quicksand,Segoe UI,sans-serif",fontSize:10,fontWeight:"700",fill:0x3b4466}});
      label.anchor.set(.5,.5);
      const pill=new Graphics().roundRect(-label.width/2-7,-8,label.width+14,16,8).fill({color:0xffffff,alpha:sel?.95:.72}).stroke({color:sel?0xff9ec7:0xffffff,width:1});
      const tag=new Container();tag.position.set(x,y+36);tag.addChild(pill,label);this.labels.push(tag);overlay.push(tag);
      for(const p of t.plots??[])plots.push(this.plotSprite(p,x,y));
    }
    // Nhãn và công trình vẽ sau mọi ô để ô phía trước không che.
    // Không dùng zIndex: Pixi v8 tự bật sắp xếp cả container và đẩy công trình xuống dưới mặt ô.
    plots.sort((a,b)=>Number(a.label)-Number(b.label));
    if(plots.length)this.tiles.addChild(...plots);
    if(overlay.length)this.tiles.addChild(...overlay);
    this.tiles.addChild(this.grid);this.drawGrid();
  }
}

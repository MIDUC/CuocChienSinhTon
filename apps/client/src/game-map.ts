import { Application, Container, Graphics, Rectangle, Sprite, Text, type Texture } from "pixi.js";
import { drawTerrain } from "./render/terrain.js";
import type { GameConfig, VisualDef } from "@gameque/shared";
import type { Snapshot } from "./api.js";
import { PopulationRenderer } from "./render/population.js";

const TILE_W=200,TILE_H=100;
/** Con vật nhỏ hẳn so với ô (ô rộng 200): khoảng 1/12 bề rộng ô. */
export const UNIT_SIZE=16;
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
export const iso=(x:number,y:number):[number,number]=>[(x-y)*TILE_W/2,(x+y)*TILE_H/2];
/** Nền và hình gene cùng một camera; bản đồ chỉ dựng lại khi đổi dữ liệu/ô chọn. */
export class GameMap{
  private app=new Application();private tiles=new Container();private root=new Container();
  private population!:PopulationRenderer;private state?:Snapshot;private zoom=.9;private x=0;private y=0;private selected=1;private ready=false;private labels:Container[]=[];
  private drag?:{id:number;x:number;y:number;startX:number;startY:number;panX:number;panY:number};
  constructor(private host:HTMLElement,private cfg:GameConfig,private visuals:Map<string,VisualDef>,private onSelect:(id:number)=>void){}
  async init(){
    await this.app.init({resizeTo:this.host,backgroundAlpha:0,antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true});
    this.host.append(this.app.canvas);this.app.stage.addChild(this.root);this.root.addChild(this.tiles);this.app.ticker.maxFPS=30;
    this.population=new PopulationRenderer(this.app,this.cfg,this.visuals);this.population.unitSize=UNIT_SIZE;this.app.stage.addChild(this.population.stage);this.ready=true;
    const c=this.app.canvas;
    c.addEventListener("wheel",(e)=>{e.preventDefault();this.zoom=Math.max(.25,Math.min(4,this.zoom*(e.deltaY<0?1.12:1/1.12)));this.view();},{passive:false});
    c.addEventListener("pointerdown",(e)=>{this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,panX:this.x,panY:this.y};c.setPointerCapture(e.pointerId);});
    c.addEventListener("pointermove",(e)=>{const d=this.drag;if(!d||d.id!==e.pointerId)return;this.x=d.panX-(e.clientX-d.x)/this.zoom;this.y=d.panY-(e.clientY-d.y)/this.zoom;this.view();});
    c.addEventListener("pointerup",(e)=>{const d=this.drag;this.drag=undefined;if(!d||Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>8)return;const rect=c.getBoundingClientRect(),wx=(e.clientX-rect.left-this.app.screen.width/2)/this.zoom+this.x,wy=(e.clientY-rect.top-this.app.screen.height/2)/this.zoom+this.y;const xx=Math.round(wx/TILE_W+wy/TILE_H),yy=Math.round(wy/TILE_H-wx/TILE_W);const tile=this.state?.tiles.find((t)=>(t.x??0)===xx&&(t.y??0)===yy);if(tile)this.onSelect(tile.id);});
    c.addEventListener("pointercancel",()=>{this.drag=undefined;});
    document.addEventListener("visibilitychange",()=>{if(document.hidden)this.app.stop();else this.app.start();});
    new ResizeObserver(()=>this.view()).observe(this.host);
    this.app.ticker.add((t)=>{this.population.animate(t.deltaMS);this.population.render();});this.view();
  }
  setState(s:Snapshot,selected:number){
    if(!this.ready)return;const first=!this.state,changed=this.state?.version!==s.version||this.state?.player.id!==s.player.id;this.state=s;this.selected=selected;this.draw();if(first)this.fit();if(!changed){this.view();return;}
    const positions=new Map(s.tiles.map((t)=>[t.id,iso(t.x??0,t.y??0)])),leaders=new Set(s.social.groups.map((g)=>g.leaderId));
    this.population.setPopulation(s.units.map((u)=>{const p=positions.get(u.tileId!)??[0,0],h=Math.imul(u.id,2654435761)>>>0;const a=(h%1000)/1000-.5,b=((h>>>10)%1000)/1000-.5;return{id:u.id,x:p[0]!+(a-b)*150,y:p[1]!+(a+b)*75,role:leaders.has(u.id)?"Thủ lĩnh":undefined,genes:u.codes.map((code)=>({code,tier:1,hidden:false})),look:Int16Array.from(u.look),equip:u.equip};}));this.view();
  }
  focus(id:number){const t=this.state?.tiles.find((t)=>t.id===id);if(t){[this.x,this.y]=iso(t.x??0,t.y??0);this.view();}}
  zoomBy(factor:number){this.zoom=Math.max(.25,Math.min(4,this.zoom*factor));this.view();}
  fit(){if(!this.state?.tiles.length)return;const pts=this.state.tiles.map((t)=>iso(t.x??0,t.y??0)),xs=pts.map((p)=>p[0]),ys=pts.map((p)=>p[1]);this.x=(Math.min(...xs)+Math.max(...xs))/2;this.y=(Math.min(...ys)+Math.max(...ys))/2;this.zoom=Math.max(.25,Math.min(1.4,this.app.screen.width/(Math.max(...xs)-Math.min(...xs)+230),this.app.screen.height/(Math.max(...ys)-Math.min(...ys)+180)));this.view();}
  private view(){if(!this.ready)return;const k=Math.min(1,1.1/this.zoom);for(const l of this.labels)l.scale.set(k);const width=this.app.screen.width/this.zoom,height=this.app.screen.height/this.zoom;this.root.scale.set(this.zoom);this.root.position.set(this.app.screen.width/2-this.x*this.zoom,this.app.screen.height/2-this.y*this.zoom);this.population.setView({x:this.x-width/2,y:this.y-height/2,width,height},this.zoom);}
  private terrainCache=new Map<string,Texture>();
  /** Mỗi (loại ô, mùa, biến thể) chỉ vẽ chi tiết một lần rồi dùng lại texture, nên bản đồ vẫn nhẹ. */
  private terrainTexture(code:string,season:number,variant:number):Texture{
    const key=`${code}:${season}:${variant}`;let tex=this.terrainCache.get(key);
    if(!tex){const g=new Graphics();drawTerrain(g,code,season,variant);tex=this.app.renderer.generateTexture({target:g,frame:new Rectangle(-110,-130,220,210),resolution:2});g.destroy();this.terrainCache.set(key,tex);}
    return tex;
  }
  private draw(){
    for(const child of this.tiles.removeChildren())child.destroy({children:true});
    this.labels=[];
    const season=seasonOf(this.state!.tick),phase=dayPhase();
    this.host.dataset.season=String(season);this.host.dataset.phase=phase;
    this.tiles.tint=PHASE_TINT[phase];
    const overlay:Container[]=[];
    for(const t of [...this.state!.tiles].sort((a,b)=>(a.x??0)+(a.y??0)-(b.x??0)-(b.y??0))){
      const [x,y]=iso(t.x??0,t.y??0),name=(TERRAIN_STYLE[t.terrain]??TERRAIN_STYLE.DONG_CO!)[3];
      const sel=t.id===this.selected;
      const sprite=new Sprite(this.terrainTexture(t.terrain,season,t.id%4));sprite.position.set(x-110,y-130);this.tiles.addChild(sprite);
      if(sel)overlay.unshift(new Graphics().poly([x,y-49,x+98,y,x,y+49,x-98,y]).stroke({color:0xffffff,width:3}).poly([x,y-55,x+108,y,x,y+55,x-108,y]).stroke({color:0xff9ec7,width:2,alpha:.85}));
      const label=new Text({text:`${t.id} · ${t.buildingName??name} · ${Math.round(t.used/100)}/${Math.round(t.capacity/100)}`,style:{fontFamily:"Nunito,Quicksand,Segoe UI,sans-serif",fontSize:10,fontWeight:"700",fill:0x3b4466}});
      label.anchor.set(.5,.5);
      const pill=new Graphics().roundRect(-label.width/2-7,-8,label.width+14,16,8).fill({color:0xffffff,alpha:sel?.95:.72}).stroke({color:sel?0xff9ec7:0xffffff,width:1});
      const tag=new Container();tag.position.set(x,y+36);tag.addChild(pill,label);this.labels.push(tag);overlay.push(tag);
      if(t.building){const b=new Graphics().roundRect(x+40,y-26,26,22,4).fill(0xfff4e0).stroke({color:OUTLINE,width:1.4,alpha:.7}).poly([x+35,y-25,x+53,y-40,x+71,y-25]).fill(0xff8fa3).stroke({color:OUTLINE,width:1.4,alpha:.7}).roundRect(x+50,y-16,7,12,2).fill(0x9b6b4a).star(x+53,y-46,5,4,2).fill(0xffe36e);overlay.push(b);}
    }
    // Nhãn và công trình vẽ sau mọi ô để ô phía trước không che.
    if(overlay.length)this.tiles.addChild(...overlay);
  }
}

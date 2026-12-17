import { Application, Container, Graphics, Text } from "pixi.js";
import type { GameConfig, VisualDef } from "@gameque/shared";
import type { Snapshot } from "./api.js";
import { PopulationRenderer } from "./render/population.js";

const TILE_W=200,TILE_H=100;
const terrain:Record<string,[number,number,string]>={DONG_CO:[0x9bb879,0x6e9865,"Đồng cỏ"],RUNG:[0x6a956e,0x4e7857,"Rừng"],HO:[0x86b7b4,0x5c969d,"Hồ"],NUI_DA:[0xb3b4a0,0x8f9483,"Núi đá"],SA_MAC:[0xd7c38d,0xb8a176,"Sa mạc"]};
export const iso=(x:number,y:number):[number,number]=>[(x-y)*TILE_W/2,(x+y)*TILE_H/2];
/** Nền và hình gene cùng một camera; bản đồ chỉ dựng lại khi đổi dữ liệu/ô chọn. */
export class GameMap{
  private app=new Application();private tiles=new Container();private root=new Container();
  private population!:PopulationRenderer;private state?:Snapshot;private zoom=.9;private x=0;private y=0;private selected=1;private ready=false;
  private drag?:{id:number;x:number;y:number;startX:number;startY:number;panX:number;panY:number};
  constructor(private host:HTMLElement,private cfg:GameConfig,private visuals:Map<string,VisualDef>,private onSelect:(id:number)=>void){}
  async init(){
    await this.app.init({resizeTo:this.host,background:"#d9dfc8",antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true});
    this.host.append(this.app.canvas);this.app.stage.addChild(this.root);this.root.addChild(this.tiles);this.app.ticker.maxFPS=30;
    this.population=new PopulationRenderer(this.app,this.cfg,this.visuals);this.app.stage.addChild(this.population.stage);this.ready=true;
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
    this.population.setPopulation(s.units.map((u)=>{const p=positions.get(u.tileId!)??[0,0],h=Math.imul(u.id,2654435761)>>>0;return{id:u.id,x:p[0]!+(h%80-40),y:p[1]!+((h>>>8)%34-17),role:leaders.has(u.id)?"Thủ lĩnh":undefined,genes:u.codes.map((code)=>({code,tier:1,hidden:false})),look:Int16Array.from(u.look),equip:u.equip};}));this.view();
  }
  focus(id:number){const t=this.state?.tiles.find((t)=>t.id===id);if(t){[this.x,this.y]=iso(t.x??0,t.y??0);this.view();}}
  zoomBy(factor:number){this.zoom=Math.max(.25,Math.min(4,this.zoom*factor));this.view();}
  fit(){if(!this.state?.tiles.length)return;const pts=this.state.tiles.map((t)=>iso(t.x??0,t.y??0)),xs=pts.map((p)=>p[0]),ys=pts.map((p)=>p[1]);this.x=(Math.min(...xs)+Math.max(...xs))/2;this.y=(Math.min(...ys)+Math.max(...ys))/2;this.zoom=Math.max(.25,Math.min(1.4,this.app.screen.width/(Math.max(...xs)-Math.min(...xs)+230),this.app.screen.height/(Math.max(...ys)-Math.min(...ys)+180)));this.view();}
  private view(){if(!this.ready)return;const width=this.app.screen.width/this.zoom,height=this.app.screen.height/this.zoom;this.root.scale.set(this.zoom);this.root.position.set(this.app.screen.width/2-this.x*this.zoom,this.app.screen.height/2-this.y*this.zoom);this.population.setView({x:this.x-width/2,y:this.y-height/2,width,height},this.zoom);}
  private draw(){
    for(const child of this.tiles.removeChildren())child.destroy({children:true});
    for(const t of [...this.state!.tiles].sort((a,b)=>(a.x??0)+(a.y??0)-(b.x??0)-(b.y??0))){
      const [x,y]=iso(t.x??0,t.y??0),[top,edge,name]=terrain[t.terrain]??terrain.DONG_CO!;
      const g=new Graphics().poly([x-98,y,x,y+49,x+98,y,x+98,y+10,x,y+59,x-98,y+10]).fill(edge).poly([x,y-49,x+98,y,x,y+49,x-98,y]).fill(top).stroke({color:t.id===this.selected?0xfff3bd:edge,width:t.id===this.selected?3:1.2});
      // Chi tiết địa hình cố định, dựng cùng ô thay vì vẽ lại theo mỗi khung hình.
      if(t.terrain==="RUNG")for(const dx of [-55,42]){g.rect(x+dx-2,y-31,4,21).fill(0x716244).ellipse(x+dx,y-40,12,19).fill(0x3e7052).ellipse(x+dx-3,y-46,9,12).fill(0x68966a);}
      else if(t.terrain==="NUI_DA")g.poly([x-60,y-10,x-42,y-39,x-25,y-10]).fill(0x8f988a).poly([x-42,y-39,x-34,y-14,x-25,y-10]).fill(0xb6bdac);
      else if(t.terrain==="HO")for(let i=0;i<3;i++)g.moveTo(x-50+i*20,y+15-i*12).lineTo(x-20+i*20,y+15-i*12).stroke({color:0xc4d9cb,width:1.5});
      else for(const dx of [-62,57])g.moveTo(x+dx,y-2).lineTo(x+dx+2,y-8).lineTo(x+dx+4,y-1).stroke({color:edge,width:1});
      this.tiles.addChild(g);
      const label=new Text({text:`${t.id} · ${t.buildingName??name} · ${Math.round(t.used/100)}/${Math.round(t.capacity/100)}`,style:{fontFamily:"Segoe UI,sans-serif",fontSize:10,fill:0x334d3c}});label.anchor.set(.5,0);label.position.set(x,y+31);this.tiles.addChild(label);
      if(t.building){const b=new Graphics().roundRect(x+42,y-25,22,20,2).fill(0xe8dfbb).poly([x+38,y-25,x+53,y-37,x+68,y-25]).fill(0x876650).rect(x+51,y-16,5,11).fill(0x716348);this.tiles.addChild(b);}
    }
  }
}

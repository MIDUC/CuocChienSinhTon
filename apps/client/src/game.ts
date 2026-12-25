import { explainChoice, geneInfo, geneList, genePicker, type UnitGene } from "./gene-grid.js";
import { artNames, artStyle, toggleArt, unitMood } from "./render/appearance.js";
import { inventory, bindInventory, forge, materialName } from "./forge.js";
import { FIELD_WIDTH, startingX, buildConfig, COLOR_PALETTE, composeVisual, effectiveGenes, gene, TICKS_PER_YEAR, TIER_MAX_LEVEL, TIER_SIZE, type EquipConfig, type GeneDef, type SimConfig, type StatDef, type VisualDef } from "@gameque/shared";
import statsJson from "../../../config/stats.json";
import genesJson from "../../../config/genes.json";
import simJson from "../../../config/sim.json";
import visualsJson from "../../../config/visuals.json";
import equipmentJson from "../../../config/equipment.json";
import buildingsJson from "../../../config/buildings.json";
const BUILDING_INFO=new Map((buildingsJson as {code:string;name:string;tier:string;effect:string}[]).map((b)=>[b.code,b]));
const BUILDING_SIZE=(code:string)=>TIER_SIZE[BUILDING_INFO.get(code)?.tier??""]??4;
const NEST_NAMES:Record<string,string>={TO001:"Tổ cỏ",TO002:"Hang đá",TO003:"Hang xương",TO004:"Nhà que",TO005:"Tổ trên cây",TO006:"Tổ nước"};
const plotCells=(t:{plots?:{size:number}[]})=>(t.plots??[]).reduce((n,p)=>n+p.size*p.size,0);
import { api, issue, signOut, ApiError, native, apiBase, setApiServer, type Snapshot, type GameCommand } from "./api.js";
import { createSpeciesGallery } from "./species-gallery.js";
import { stickmanSvg } from "./render/svg.js";
import { SPECIMENS } from "./specimens.js";
import { GameMap, SEASON_NAMES, dayPhase, seasonOf } from "./game-map.js";
import { groupCards, societyPanel } from "./social-panel.js";
import { absentReport, chapterCard, claimable, pendingRewards, loreList, questsPanel } from "./quests-panel.js";
import type { BattleReply } from "./battle/protocol.js";
import type { Fighter } from "@gameque/shared";
import { PopulationRenderer } from "./render/population.js";
import { Application } from "pixi.js";
import "./style.css";
import "./game.css";
import "./anime.css";
import "./panels.css";

const cfg=buildConfig(statsJson as StatDef[],genesJson as unknown as GeneDef[],simJson as SimConfig,equipmentJson as unknown as EquipConfig);
const visuals=new Map((visualsJson as VisualDef[]).map((v)=>[v.code,v]));
const esc=(s:unknown)=>String(s??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]!);
const num=(n:number)=>n.toLocaleString("vi-VN",{maximumFractionDigits:1});
const html=(tag:string,content:string,className="")=>{const el=document.createElement(tag);el.className=className;el.innerHTML=content;return el;};
const root=html("main","","game-root");document.body.append(root);
const toast=html("div","","game-toast");toast.setAttribute("role","status");document.body.append(toast);
let toastTimer:ReturnType<typeof setTimeout>;
function notify(message:string){toastHost().append(toast);toast.textContent=message;toast.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove("show"),6000);}
// Một cửa sổ chính cho các mục chơi. Hộp chi tiết vẫn mở được ở lớp trên.
let panel:HTMLDialogElement;
function wireDialog(d:HTMLDialogElement){
  let outside=false;
  d.addEventListener("pointerdown",e=>{outside=e.target===d;});
  d.addEventListener("click",e=>{
    const b=d.getBoundingClientRect();
    if(outside&&e.target===d&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))d.close();
  });
  d.addEventListener("close",()=>{
    if(d.contains(toast))toastHost().append(toast);
  });
}
function toastHost(){
  return Array.from(document.querySelectorAll("dialog[open]")).at(-1)??document.body;
}
function openGallery(){
  const d=document.createElement("dialog");
  d.className="panel-window album";
  d.setAttribute("aria-label","Sổ loài");
  const gallery=createSpeciesGallery(cfg,visuals,()=>d.close());
  gallery.hidden=false;
  d.append(gallery);
  document.body.append(d);
  wireDialog(d);
  d.addEventListener("close",()=>d.remove(),{once:true});
  d.showModal();
}
function openPanel(next:string){
  if(map?.placing)map.stopPlacement();
  tab=next;
  panel.dataset.view=tab;
  const title=root.querySelector<HTMLButtonElement>('[data-tab="'+tab+'"]')!.textContent!;
  panel.querySelector("header strong")!.textContent=title;
  renderPanel();
  if(!panel.open)panel.showModal();
  else panel.querySelector<HTMLButtonElement>(".dialog-close")!.focus();
  content.scrollTop=0;
}
let state:Snapshot|undefined,map:GameMap|undefined,tab="territory",selectedTile=1,selected=new Set<number>(),page=0,speciesFilter=0,query="",busy=false,polling=false;
let content:HTMLElement,metrics:HTMLElement;
const current=()=>state!;
function art(codes:string[],id:string,size=180,equip:string[]=[],mood:"happy"|"sad"="happy",look:number[]=[3,100,100,0],identity?:{speciesId:number;seed:number;rarity?:string}){
  const active=effectiveGenes(cfg,["HT001","CB001","CB002","CB003",...codes].map((code)=>({code,tier:1,hidden:false})));
  const v=composeVisual(active.map((g)=>({code:g.code,rarity:gene(cfg,g.code).rarity})),visuals,look,equip);
  if(identity?.rarity)v.highestRarity=identity.rarity;
  return stickmanSvg(v,{speciesId:identity?.speciesId,seed:identity?.seed,palette:{line:COLOR_PALETTE[active.find((g)=>COLOR_PALETTE[g.code])?.code??"NH001"]!},style:artStyle(),detail:"high",mood,portrait:true,size,id});
}
function loginScreen(){
  state=undefined;root.className="game-root login-screen";
  root.innerHTML=`<section class="welcome"><div class="eyebrow">GAMEQUE · CUỘC CHIẾN SINH TỒN</div><h1>Mỗi gene,<br>một hình hài.</h1><p>Gieo mầm sự sống. Nuôi những loài chưa từng có.<br>Xây một lãnh thổ đủ mạnh để tồn tại.</p><div class="welcome-creatures">${[0,8,18].map((n)=>art(SPECIMENS[n]!.codes,`welcome-${n}`,200)).join("")}</div><button id="open-gallery">Khám phá Sổ loài ↗</button><a href="?thu-loai">Thử loài và ghép gene ↗</a><a href="?demo=1">Khu thử đàn 20.000 con</a></section>
    <section class="login-card"><div class="eyebrow">MẦM SỐNG ĐẦU TIÊN</div><h2>Vào lãnh thổ</h2><p>Tiến trình được lưu theo tài khoản.</p><form id="auth"><label>Tên đăng nhập<input name="username" autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label><label id="display-name" hidden>Tên lãnh thổ<input name="name" maxlength="40" autocomplete="nickname"></label>${native?`<label>Máy chủ game<input name="server" type="url" placeholder="https://game.example.com" value="${esc(apiBase())}" required></label>`:""}<p class="form-error" role="alert"></p><button class="primary" type="submit">Đăng nhập</button><button type="button" id="auth-mode">Tạo lãnh thổ mới</button></form></section>`;
  root.querySelector("#open-gallery")!.addEventListener("click",openGallery);
  let register=false;
  root.querySelector("#auth-mode")!.addEventListener("click",()=>{register=!register;root.querySelector<HTMLElement>("#display-name")!.hidden=!register;root.querySelector("#auth button[type=submit]")!.textContent=register?"Tạo lãnh thổ":"Đăng nhập";root.querySelector("#auth-mode")!.textContent=register?"Đã có tài khoản":"Tạo lãnh thổ mới";root.querySelector<HTMLInputElement>('[name=password]')!.autocomplete=register?"new-password":"current-password";});
  root.querySelector<HTMLFormElement>("#auth")!.addEventListener("submit",async(e)=>{
    e.preventDefault();const f=e.currentTarget as HTMLFormElement,b=f.querySelector<HTMLButtonElement>("button[type=submit]")!,error=f.querySelector<HTMLElement>(".form-error")!;b.disabled=true;error.textContent="";
    try{const data=new FormData(f);if(native){const url=new URL(String(data.get("server")));if(url.protocol!=="https:"&&!["localhost","127.0.0.1","10.0.2.2"].includes(url.hostname))throw new Error("Máy chủ cần dùng HTTPS.");setApiServer(url.origin);}
      const result=await api<{state:Snapshot}>(register?"/auth/register":"/auth/login",{world:true,username:data.get("username"),password:data.get("password"),name:register?data.get("name")||data.get("username"):undefined});await enterGame(result.state);
    }catch(err){error.textContent=err instanceof Error?err.message:String(err);b.disabled=false;}
  });
}
async function enterGame(s:Snapshot){
  state=s;root.className="game-root playing";
  root.innerHTML=`<header class="game-header"><div><div class="eyebrow">GAMEQUE</div><h1>${esc(s.player.name)}</h1></div><div class="metrics"></div><button id="sign-out">Thoát</button></header><nav class="game-nav" aria-label="Mục chơi">${[["territory","Lãnh thổ"],["stats","Thông số"],["quests","Nhiệm vụ"],["creatures","Sinh vật"],["expedition","Viễn chinh"],["inventory","Kho đồ"],["shop","Chợ"],["pvp","Thách đấu"],["society","Xã hội & sinh thái"],["guide","Hướng dẫn"]].map(([id,name])=>`<button data-tab="${id}">${name}</button>`).join("")}<button id="show-gallery">Sổ loài</button></nav><section class="play-area"><div class="map-host"><div class="map-season"></div><div class="map-zoom"><button id="zoom-out" aria-label="Thu nhỏ bản đồ">−</button><button id="zoom-in" aria-label="Phóng to bản đồ">+</button></div><div class="map-hint">Kéo bản đồ · Cuộn để phóng to · Chạm ô để chọn</div></div></section><dialog class="panel-window" aria-labelledby="panel-title"><header><strong id="panel-title"></strong><button type="button" class="dialog-close" aria-label="Đóng">×</button></header><section class="game-content"></section></dialog>`;
  panel=root.querySelector("dialog")!;
  wireDialog(panel);
  panel.querySelector(".dialog-close")!.addEventListener("click",()=>panel.close());
  panel.addEventListener("close",()=>{
    if(panel.open)return;
    content.replaceChildren();
    tab="";
    root.querySelectorAll("[data-tab]").forEach(b=>b.removeAttribute("aria-current"));
  });
  content=root.querySelector(".game-content")!;metrics=root.querySelector(".metrics")!;
  root.querySelector("#sign-out")!.addEventListener("click",()=>void run(async()=>{await signOut();location.reload();}));
  root.querySelector("#show-gallery")!.addEventListener("click",openGallery);
  for(const button of root.querySelectorAll<HTMLButtonElement>("[data-tab]"))button.addEventListener("click",()=>openPanel(button.dataset.tab!));
  map=new GameMap(root.querySelector(".map-host")!,cfg,visuals,(id)=>{selectedTile=id;openPanel("territory");map?.setState(current(),selectedTile);});await map.init();root.querySelector("#zoom-in")!.addEventListener("click",()=>map?.zoomBy(1.3));root.querySelector("#zoom-out")!.addEventListener("click",()=>map?.zoomBy(1/1.3));update(s,true);tab="";
  const report=absentReport(s);if(report)dialog(report.title,report.body).classList.add("away-dialog");
}
function update(s:Snapshot,force=false){
  const old=state;if(!force&&(old===s||old?.player.id===s.player.id&&old.version>s.version))return;state=s;
  if(!s.tiles.some((t)=>t.id===selectedTile))selectedTile=s.tiles[0]!.id;
  const live=new Set(s.units.map((u)=>u.id));selected=new Set([...selected].filter((id)=>live.has(id)));
  metrics.innerHTML=`<span><b>${num(s.faith/100)}</b> tín ngưỡng</span><span><b>${num(s.units.length)}</b> cá thể</span><span>Cấp <b>${s.player.level}</b> · ${s.player.xp}/${s.player.nextXp} XP</span><span>Năm ${Math.floor(s.tick/TICKS_PER_YEAR)+1} · nhịp ${s.tick%TICKS_PER_YEAR}${s.catchingUp?` · Đang bù ${s.catchingUp} nhịp`:""}</span>`;
  if(!old||old.version!==s.version||old===s)map?.setState(s,selectedTile);
  const seasonBox=root.querySelector(".map-season");if(seasonBox)seasonBox.textContent=`${["🌸","☀️","🍁","❄️"][seasonOf(s.tick)]} Mùa ${SEASON_NAMES[seasonOf(s.tick)]} · ${{day:"Ban ngày",dawn:"Bình minh",dusk:"Hoàng hôn",night:"Ban đêm"}[dayPhase()]}`;
  const badge=claimable(s),questTab=root.querySelector<HTMLElement>('[data-tab="quests"]');if(questTab)questTab.dataset.badge=badge?String(badge):"";
}
async function run(action:()=>Promise<void>){if(busy)return;busy=true;root.classList.add("is-busy");try{await action();}catch(error){if(error instanceof ApiError&&error.status===401){location.reload();return;}notify(error instanceof Error?error.message:String(error));}finally{busy=false;root.classList.remove("is-busy");}}
async function change(c:GameCommand){const result=await issue(c);update(result.state);renderPanel();notify(result.message);}
const options=(list:{id:number;name:string}[],value?:number)=>list.map((x)=>`<option value="${x.id}"${x.id===value?" selected":""}>${esc(x.name)}</option>`).join("");
const tileOptions=()=>options(current().tiles.map((t)=>({id:t.id,name:`Ô ${t.id} · ${cfg.sim.terrains.find((x)=>x.code===t.terrain)?.name??t.terrain}`})),selectedTile);
function climatePanel(s: Snapshot, t: Snapshot["tiles"][number]) {
  const def = cfg.sim.terrains.find(d => d.code === t.terrain)!;
  const labels: Record<string,string> = {kho:"khô",thuong:"thường",uot:"ướt",nuoc:"nước",toi:"tối",sang:"sáng"};
  const features: Record<string,string> = {
    rung:"Rừng ẩm, nhiều cỏ", da:"Đá dồi dào", nuoc:"Mặt nước", nong:"Nắng nóng", bun:"Đất ngập nước",
    nam:"Nấm, ít ánh sáng", toi:"Không có ánh sáng", pha_le:"Khoáng và ánh sáng phản chiếu",
    thieu_khi:"Không khí loãng", bang:"Mùa đông lạnh thêm hai bậc", lua:"Nhiệt và lửa",
    ap_suat:"Áp suất cao, cần biết bơi", ven_bien:"Có nước và đá", doc:"Độc khi chịu độc dưới 2",
    thieng:"Thêm 20% tín ngưỡng thụ động", tu_dia:"Không có tài nguyên"
  };
  const names = new Map(s.species.map(sp => [sp.id,sp.name]));
  return `<p>Nhiệt ${t.climate > 0 ? "+" : ""}${t.climate} · Ẩm ${labels[def.humid]} · Ánh sáng ${labels[def.light]}<br>
    ${features[def.special] ?? "Đồng cỏ ôn hòa"}</p>
    ${t.fitness.map(g => `<div class="climate-row"><b>${esc(names.get(g.speciesId))}</b>
      ${g.fit ? `<span class="fit">Hợp ×${g.fit}</span>` : ""}
      ${g.neutral ? `<span>Chịu được ×${g.neutral}</span>` : ""}
      ${g.danger ? `<span class="danger">Nguy hiểm ×${g.danger}</span>` : ""}</div>`).join("")}`;
}
function renderPanel(){
  if(!tab)return;
  const s=current();for(const b of root.querySelectorAll<HTMLButtonElement>("[data-tab]"))b.setAttribute("aria-current",String(b.dataset.tab===tab));
  content.replaceChildren();
  if(tab==="territory"){
    const t=s.tiles.find((t)=>t.id===selectedTile)!;
    content.innerHTML=`<div class="eyebrow">LÃNH THỔ · ${s.tiles.length} Ô</div><h2>Chăm một vùng đất</h2><label>Ô đang chọn<select id="tile-select">${tileOptions()}</select></label><h3>${esc(cfg.sim.terrains.find((x)=>x.code===t.terrain)?.name??t.terrain)} · cấp ${t.level}</h3><p>Sức chứa ${num(t.used/100)} / ${num(t.capacity/100)}<br>${s.units.filter((u)=>u.tileId===t.id).length} cá thể · ${esc(t.buildingName??"Chưa có công trình")}</p>${climatePanel(s,t)}${foodCards(t)}<h3>Nhóm trên ô đang chọn</h3>${groupCards(s,s.social.groups.filter(g=>g.tileId===t.id))||"<p>Chưa có nhóm trên ô này.</p>"}<button id="upgrade">Nâng ô · ${10*(t.level??1)}đ, ${20*(t.level??1)} gỗ, ${15*(t.level??1)} đá</button><button id="feed">Dùng khẩu phần · +20 mỗi loại đến hết năm</button><h3>Công trình và tổ · ${plotCells(t)}/100 ô nhỏ</h3><div class="plot-list">${(t.plots??[]).map((p)=>{const b=p.kind===0,info=BUILDING_INFO.get(p.code);return`<article><div><b>${esc(b?info?.name??p.code:NEST_NAMES[p.code]??p.code)}</b><small>${b?`${esc(info?.tier??"")} · ${p.size}×${p.size} · cấp ${p.level}`:`${esc(s.species.find((x)=>x.id===p.owner)?.name??"Loài đã mất")} · cấp ${p.level}${p.mark>=0?" · bỏ hoang":""}`}</small></div><span class="plot-actions">${b?`<button data-plot-act="${p.code}">Thao tác</button>${p.level<(TIER_MAX_LEVEL[info?.tier??""]??4)?`<button data-plot-up="${p.id}">Nâng cấp</button>`:""}<button data-plot-move="${p.id}">Dời</button>`:""}<button data-plot-del="${p.id}">Phá</button></span></article>`;}).join("")||"<p>Chưa có công trình hay tổ. Đàn ở yên một năm game sẽ tự dựng tổ.</p>"}</div><div class="sculpt-entry"><h3>Địa hình</h3><p class="hint">Đào sông, đắp núi, đặt nguồn nước trên cao để nước chảy xuống thành thác. Ô nước làm thêm cho thêm nước, núi nâng cho thêm đá, thác tưới cỏ.</p><button type="button" id="sculpt-tile">Vẽ địa hình ô này</button></div><form id="building-form"><label>Bản thiết kế trong kho<select name="code">${s.inventory.filter((i)=>i.code.startsWith("CT")).map((i)=>`<option value="${i.code}">${esc(i.name)} ×${i.qty} · ${esc(BUILDING_INFO.get(i.code)?.tier??"")} ${BUILDING_SIZE(i.code)}×${BUILDING_SIZE(i.code)}</option>`).join("")}</select></label><p>Chi phí: 20 gỗ + 10 đá. Thường 3×3, Đặc biệt 4×4, Huyền thoại 5×5 ô nhỏ.</p><button type="submit">Chọn chỗ trên bản đồ</button><button type="button" id="auto-build">Tự đặt chỗ trống</button></form><h3>Loài mới · 20 điểm</h3><form id="species-form"><label>Tên loài<input name="name" placeholder="Tên loài của bạn" minlength="2" maxlength="40" required></label><label>Dáng cơ thể<select name="body">${cfg.sim.slots.find((x)=>x.name==="Dáng cơ thể")!.codes.map((c)=>`<option value="${c}"${c==="HT039"?" selected":""}>${esc(gene(cfg,c).name)}</option>`).join("")}</select></label><label>Chế độ ăn<select name="diet">${cfg.sim.slots.find((x)=>x.name==="Chế độ ăn")!.codes.map((c)=>`<option value="${c}">${esc(gene(cfg,c).name)}</option>`).join("")}</select></label><label>Tập tính khởi đầu<select name="social"><option value="cooperate">Hợp tác, chia sẻ</option><option value="herd">Bầy đàn che chở</option><option value="solitary">Đơn độc</option><option value="colony">Tổ có nữ hoàng</option><option value="hunter">Bầy hợp tác săn</option></select></label><button type="submit">Gieo một loài mới</button></form>${!s.units.length?'<button id="recover">Nhận đàn phục hồi miễn phí</button>':""}`;
    content.querySelector("#tile-select")!.addEventListener("change",(e)=>{selectedTile=Number((e.target as HTMLSelectElement).value);map?.focus(selectedTile);map?.setState(s,selectedTile);renderPanel();});
    const browseTile=html("button","Xem đàn trên ô này");
    content.querySelector("#tile-select")!.parentElement!.after(browseTile);
    browseTile.addEventListener("click",()=>{
      query="";speciesFilter=0;condition="tile";page=0;
      openPanel("creatures");
    });
    click("#upgrade",()=>change({type:"upgrade",tileId:t.id}));click("#feed",()=>change({type:"use",code:"FOOD",tileId:t.id}));click("#recover",()=>change({type:"recover"}));content.querySelectorAll<HTMLButtonElement>("[data-plot-act]").forEach((b)=>b.addEventListener("click",()=>void buildingDialog(t.id,b.dataset.plotAct!)));
    content.querySelectorAll<HTMLButtonElement>("[data-plot-up]").forEach((b)=>b.addEventListener("click",()=>{const p=t.plots!.find((x)=>x.id===Number(b.dataset.plotUp))!,info=BUILDING_INFO.get(p.code),max=TIER_MAX_LEVEL[info?.tier??""]??4;
      const d=dialog(`Nâng ${info?.name??p.code} lên cấp ${p.level+1}?`,`<p>Cần thêm 1 bản thiết kế ${esc(info?.name??p.code)} và ${(max>=5?300:100)*p.level} điểm tín ngưỡng. Mỗi cấp tăng tác dụng thêm 30%. Cấp tối đa: ${max}.</p><form><button type="submit">Nâng cấp</button></form>`);
      d.querySelector("form")!.addEventListener("submit",(e)=>{e.preventDefault();void run(async()=>{await change({type:"upgradeBuilding",tileId:t.id,plotId:p.id});d.close();});});}));
    content.querySelectorAll<HTMLButtonElement>("[data-plot-move]").forEach((b)=>b.addEventListener("click",()=>{const p=t.plots!.find((x)=>x.id===Number(b.dataset.plotMove))!;panel.close();map?.startPlacement({tileId:t.id,size:p.size,ignoreId:p.id,label:BUILDING_INFO.get(p.code)?.name??p.code,onPick:(cx,cy)=>void run(()=>change({type:"moveBuilding",tileId:t.id,plotId:p.id,cx,cy}))});}));
    content.querySelectorAll<HTMLButtonElement>("[data-plot-del]").forEach((b)=>b.addEventListener("click",()=>{const p=t.plots!.find((x)=>x.id===Number(b.dataset.plotDel))!,name=p.kind===0?BUILDING_INFO.get(p.code)?.name??p.code:NEST_NAMES[p.code]??p.code;
      const d=dialog(`Phá ${name}?`,`<p>${p.kind===0?"Hoàn lại 10 gỗ và 5 đá. Bản thiết kế không được trả lại.":"Đàn sẽ mất tổ và phải dựng lại sau một năm game."}</p><form><button type="submit">Phá</button></form>`);
      d.querySelector("form")!.addEventListener("submit",(e)=>{e.preventDefault();void run(async()=>{await change({type:"demolish",tileId:t.id,plotId:p.id});d.close();});});}));
    click("#auto-build",()=>{const code=(content.querySelector<HTMLSelectElement>("#building-form select")!).value;return change({type:"build",tileId:t.id,code});});
    form("#species-form",(f)=>change({type:"species",name:String(f.get("name")),diet:String(f.get("diet")),body:String(f.get("body")),social:String(f.get("social")) as "cooperate"|"herd"|"solitary"|"colony"|"hunter"}));
    content.querySelector("#sculpt-tile")?.addEventListener("click",()=>{panel.close();map?.startSculpt(t.id,(tool,cells)=>void run(()=>change({type:"sculpt",tileId:t.id,tool,cells})));});
    form("#building-form",async(f)=>{const code=String(f.get("code"));if(!code)return;panel.close();map?.startPlacement({tileId:t.id,size:BUILDING_SIZE(code),ignoreId:-1,label:BUILDING_INFO.get(code)?.name??code,onPick:(cx,cy)=>void run(()=>change({type:"build",tileId:t.id,code,cx,cy}))});});
  }else if(tab==="stats")renderStats();
  else if(tab==="creatures")renderCreatures();
  else if(tab==="inventory"){
    content.innerHTML=`${inventory(s)}<h3>Linh hồn anh hùng</h3>${s.souls.map((x)=>`<article class="soul"><b>${esc(x.name)}</b><small>${x.expiresAt?`Còn đến ${new Date(x.expiresAt).toLocaleString("vi-VN")}`:"Được lưu giữ lâu dài"}</small><button data-revive="${x.id}">Hồi sinh · cần Hạt hồi sinh</button></article>`).join("")||"<p>Chưa có linh hồn lưu giữ.</p>"}`;
    const host = html("section", "", "forge");
    content.append(host);
    forge(host, s, (code, count) => void run(() => change({ type: "craft", code, count })));
    content.querySelector("[data-jump]")!.addEventListener("click", () => host.scrollIntoView({ block: "start" }));
    bindInventory(content, s, selectedTile, dialog,
      code => void run(() => change({ type: "use", code, tileId: selectedTile })),
      target => target === "forge" ? host.scrollIntoView({ block: "start" }) : openPanel(target));
    for(const b of content.querySelectorAll<HTMLButtonElement>("[data-revive]"))b.addEventListener("click",()=>void run(()=>change({type:"use",code:"REVIVE",id:Number(b.dataset.revive),tileId:selectedTile})));
  }else if(tab==="shop"){
    content.innerHTML=`<div class="eyebrow">ĐIỂM TÍN NGƯỠNG</div><h2>Chợ của muôn loài</h2><p>Điểm sinh từ quần thể còn sống và phần thưởng viễn chinh.</p>${s.shop.map((i)=>`<article class="shop-item"><div><h3>${esc(i.name)}</h3><p>${esc(i.desc)}</p></div><button data-buy="${i.code}">${i.price}đ</button></article>`).join("")}<h3>Quay vật phẩm</h3><p>Mỗi bể có bảo hiểm riêng; không dùng tiền thật.</p>${[10,100,1000].map((price,n)=>`<button data-roll="${price}">Quay ${price}đ · bảo hiểm ${s.pity[n]}/${[10,20,30][n]}</button>`).join("")}`;
    for(const b of content.querySelectorAll<HTMLButtonElement>("[data-buy]"))b.addEventListener("click",()=>void run(()=>change({type:"buy",code:b.dataset.buy!,count:1})));
    for(const b of content.querySelectorAll<HTMLButtonElement>("[data-roll]"))b.addEventListener("click",()=>void run(()=>change({type:"roll",price:Number(b.dataset.roll) as 10|100|1000})));
  }else if(tab==="expedition"){
    content.innerHTML=`${chapterCard(s)}<p>Chiến thắng mở đất và thưởng tín ngưỡng. Quân mất trong trận không trở lại, anh hùng để lại linh hồn.</p><p>${selected.size?`${selected.size} cá thể đã chọn`:s.defense.length?`Dùng đội hình ${s.defense.length} con đã lưu`:"Tự chọn tối đa 10.000 cá thể không được bảo vệ."}</p><button class="primary" id="pve">${s.quests.pve.boss?"Khiêu chiến trùm":"Bắt đầu viễn chinh"}</button>${loreList(s)}<h3>Nhật ký trận</h3><div id="history">Đang tải…</div>`;
    const editTeam=html("button","Chọn đội hình");
    content.querySelector("#pve")!.before(editTeam);
    editTeam.addEventListener("click",()=>openPanel("creatures"));
    click("#pve",async()=>{const r=await api("/pve",{requestId:crypto.randomUUID(),ids:selected.size?[...selected]:undefined});update(r.state);renderPanel();notify(r.message);if(r.battleId)await replay(r.battleId);});
    void api<any[]>("/battles").then((rows)=>{if(tab!=="expedition")return;const box=content.querySelector("#history")!;box.innerHTML=rows.map((r)=>`<button data-replay="${esc(r.id)}">${r.kind==="pve"?"Viễn chinh":"Thách đấu"} · ${new Date(Number(r.created_at)).toLocaleString("vi-VN")}</button>`).join("")||"Chưa có trận nào.";for(const b of box.querySelectorAll<HTMLButtonElement>("[data-replay]"))b.addEventListener("click",()=>void run(()=>replay(b.dataset.replay!)));}).catch((e)=>notify(e.message));
  }else if(tab==="quests"){
    questsPanel(content,s,(c)=>void run(()=>change(c)));
    click("#claim-ready",async()=>{
      let count=0;
      try{
        // Nhận tuần tự để quà đủ ba nhiệm vụ mở ngay trong cùng lượt.
        for(let n=0;n<s.quests.storyTotal+8;n++){
          const next=pendingRewards(current().quests)[0];
          if(!next||current().quests.day!==s.quests.day)break;
          const result=await issue(next);
          update(result.state);
          count++;
        }
        notify("Đã nhận "+count+" phần thưởng.");
      }finally{renderPanel();}
    });
  }
  else if(tab==="pvp")void renderPvp();
  else if(tab==="society")renderSociety();
  else {
    content.innerHTML=`<div class="eyebrow">SỔ TAY SINH TỒN</div><h2>Bắt đầu từ một đàn nhỏ</h2><ol><li>Chọn ô để xem tài nguyên, sức chứa và công trình. Loài ăn cỏ hợp đồng cỏ; loài ăn đá hợp núi đá.</li><li>Mở Sinh vật, chọn con để đặt tên, đeo đồ, xem gene và bảo vệ những cá thể quan trọng.</li><li>Mỗi ô cho một lượng thức ăn mỗi năm: đồng cỏ 100 cỏ nuôi 10 con ăn cỏ; 10 con ăn cỏ cho 50 thịt nuôi 5 con ăn thịt (săn được cả sang ô kề). Thức ăn không để dành sang năm sau. Còn dư thì đàn đẻ thêm đến khi vừa đủ; thiếu thì không đẻ, không hồi máu. Ăn không hết thì cộng dồn vào kho của ô (tối đa 5 năm cung), năm thiếu lấy kho ra bù. Muốn có con mới khi ô đã đầy, hãy thả bớt một con.</li><li>Mỗi kiểu ăn đóng góp riêng: ăn cỏ cho thịt; ăn thịt giữ đồng cỏ tốt (+5% cỏ mỗi con, tối đa +30%) và cho nanh vuốt thành tinh chất gene; ăn xác bón phân (+3 cỏ); uống nước giữ ẩm (+2 cỏ); ăn khoáng đào ra đá; quang hợp toả linh khí thành tín ngưỡng.</li><li>Đàn cho vật liệu theo gene mỗi năm. Thả một con nhận ngay 2 đơn vị mỗi loại do gene của nó tạo ra. Mở Kho đồ → Lò rèn để chế tạo trang bị.</li><li>Sinh vật lên cấp mỗi năm (no đủ, con non có cha mẹ và trưởng lão dạy, làm lao động, tổ cấp cao thì học nhanh hơn) và qua chiến đấu. Gene con được di truyền và có thể đột biến. Mỗi người tối đa 20.000 con.</li><li>Vượt ải lấy thêm ô. Đội đi đánh có thể chết; dùng đội hình ít con trước để thử sức.</li><li>Dùng tín ngưỡng mua thức ăn, tăng tốc, đồ hồi sinh hoặc quay bản thiết kế.</li><li>Nhịp game dài 5 phút. Khi quay lại, máy chủ bù tối đa 7 ngày, mỗi lượt xử lý 36 nhịp để giao diện vẫn phản hồi.</li></ol><h3>Độ hợp ô</h3><p>Hợp nghĩa là có gene thích nghi, giảm 10% thức ăn và một nửa thiệt hại do nhiệt. Chịu được là an toàn trong mùa này. Nguy hiểm nghĩa là vẫn mất máu mỗi nhịp, kể cả khi có gene thích nghi. Xem từng con trước khi chuyển ô.</p><h3>Bảo vệ đàn giống</h3><p>Mỗi loài còn tối đa bốn con trên một ô được tạm bảo vệ khỏi săn mồi. Cờ bảo vệ không ngăn già, đói hay tác động môi trường.</p><h3>Công trình</h3>${(buildingsJson as {name:string;effect:string;risk?:string}[]).map((b)=>`<h4>${esc(b.name)}</h4><p>${esc(b.effect)} ${esc(b.risk)}</p>`).join("")}`;
    const toggle=document.createElement("button");
    toggle.textContent="Kiểu hình: "+artNames[artStyle()];
    toggle.addEventListener("click",()=>{
      toggleArt();
      map?.setState(s,selectedTile);
      renderPanel();
    });
    content.append(toggle);
  }
}
function renderSociety(){societyPanel(content,current(),(c)=>void run(()=>change(c)));}
function click(selector:string,action:()=>Promise<void>){content.querySelector(selector)?.addEventListener("click",()=>void run(action));}
function form(selector:string,action:(data:FormData)=>Promise<void>){content.querySelector<HTMLFormElement>(selector)?.addEventListener("submit",(e)=>{e.preventDefault();const data=new FormData(e.currentTarget as HTMLFormElement);void run(()=>action(data));});}
const PAGE_SIZE=20;
let order="id",condition="all",statsPage=0;
type Unit=Snapshot["units"][number];
function avatar(u:Unit){
  return art(u.codes,"portrait-"+u.id,144,u.equip,unitMood(u),u.look,u);
}
function renderStats(){
  const s=current();
  const representatives=new Map<number,Unit>();
  for(const u of s.units){
    const prev=representatives.get(u.speciesId);
    if(!prev||prev.level<u.level)representatives.set(u.speciesId,u);
  }
  const pages=Math.max(1,Math.ceil(s.species.length/PAGE_SIZE));
  statsPage=Math.min(statsPage,pages-1);
  const hurt=s.units.filter(u=>u.hp<(u.maxHp??u.hp)).length;
  content.innerHTML=`<div class="eyebrow">TỔNG QUAN LÃNH THỔ</div><h2>${esc(s.player.name)}</h2>
    <div class="herd-numbers"><div><b>${num(s.units.length)}</b>Cá thể</div><div><b>${representatives.size}</b>Loài còn sống</div><div><b>${s.tiles.length}</b>Ô đất</div>
    <button data-injured><b>${hurt}</b>Bị thương →</button></div>
    <h3>Danh sách loài</h3><div class="portrait-grid">${s.species.slice(statsPage*PAGE_SIZE,(statsPage+1)*PAGE_SIZE).map(sp=>{
      const rep=representatives.get(sp.id);
      return `<button class="species-summary" data-species="${sp.id}" ${rep?"":"disabled"}>
        <span class="portrait-art">${rep?avatar(rep):"Đã mất"}</span>
        <b>${esc(sp.name)}</b><strong>${num(sp.population)} con</strong>
        <small>Sinh ${num(sp.born)} · Mất ${num(Object.values(sp.deaths).reduce((a,b)=>a+b,0))}</small></button>`;
    }).join("")}</div>${pagination(statsPage,pages)}`;
  function browse(id:number,filter:string){
    speciesFilter=id;condition=filter;query="";page=0;
    openPanel("creatures");
  }
  content.querySelector("[data-injured]")!.addEventListener("click",()=>browse(0,"hurt"));
  for(const b of content.querySelectorAll<HTMLButtonElement>("[data-species]"))b.addEventListener("click",()=>browse(Number(b.dataset.species),"all"));
  click("#prev",async()=>{statsPage--;renderStats();content.scrollTop=0;});
  click("#next",async()=>{statsPage++;renderStats();content.scrollTop=0;});
}
function pagination(index:number,pages:number){
  return pages<=1?"":`<div class="pagination"><button id="prev" aria-label="Trang trước" ${index?"":"disabled"}>←</button><span>Trang ${index+1} / ${pages}</span><button id="next" aria-label="Trang sau" ${index+1>=pages?"disabled":""}>→</button></div>`;
}
function renderCreatures(){
  const s=current(),names=new Map(s.species.map(sp=>[sp.id,sp.name]));
  const title=(u:Unit)=>u.name??names.get(u.speciesId)??"Sinh vật";
  const defense=new Set(s.defense);
  const percentage=(u:Unit)=>Math.min(100,Math.max(0,100*u.hp/Math.max(1,u.maxHp??u.hp)));
  const filters:Record<string,(u:Unit)=>boolean>={
    all:()=>true,hurt:u=>percentage(u)<100,hungry:u=>u.hunger>0,hero:u=>!!(u.flags&4),protected:u=>!!(u.flags&2),
    tile:u=>u.tileId===selectedTile,defense:u=>defense.has(u.id),chosen:u=>selected.has(u.id)
  };
  const dropdown=(items:Record<string,string>,value:string)=>Object.entries(items).map(([id,label])=>`<option value="${id}" ${value===id?"selected":""}>${label}</option>`).join("");
  content.innerHTML=`<div class="roster-title"><div><div class="eyebrow">${s.species.length} LOÀI · ${num(s.units.length)} CÁ THỂ</div><h2>Sinh vật của bạn</h2></div>
    <button id="list-species">Danh sách loài</button></div>
    <div class="roster-filters">
    <label>Tìm sinh vật<input id="unit-search" value="${esc(query)}" placeholder="Tên hoặc mã cá thể" type="search"></label>
    <label>Loài<select id="species-filter"><option value="0">Tất cả</option>${options(s.species,speciesFilter)}</select></label>
    <label>Trạng thái<select id="condition">${dropdown({all:"Tất cả",tile:"Ô "+selectedTile,hurt:"Bị thương",hungry:"Đang đói",hero:"Anh hùng",protected:"Được bảo vệ",defense:"Phòng thủ",chosen:"Đã chọn"},condition)}</select></label>
    <label>Sắp xếp<select id="order">${dropdown({id:"Mã cá thể",level:"Cấp cao trước",hp:"Ít HP nhất (%)",health:"Nhiều HP nhất (%)"},order)}</select></label></div>
    <div class="roster-bar"><strong id="selection" aria-live="polite"></strong>
      <button id="select-page">Chọn trang này</button><button id="clear-selection">Bỏ chọn</button>
      <button class="primary" id="to-battle">Viễn chinh →</button></div>
    <details class="manage"><summary>Quản lý đàn · Đội phòng thủ ${s.defense.length} con</summary>
      <div class="unit-actions"><button id="save-defense">Lưu đội hình</button><button id="protect">Bảo vệ</button><button id="unprotect">Bỏ bảo vệ</button><button id="breed-on">Bật sinh sản</button><button id="breed-off">Tắt sinh sản</button></div>
      <form id="move-form"><select name="tileId" aria-label="Ô chuyển đến">${tileOptions()}</select><button>Chuyển đàn đã chọn</button></form>
    </details>
    <div id="roster-results"></div>`;
  const results=content.querySelector<HTMLElement>("#roster-results")!;
  // Ảnh chỉ sống trong trang đang xem, giữ lại khi đánh dấu hoặc bỏ chọn.
  const portraits=new Map<number,string>();
  const selection=content.querySelector<HTMLElement>("#selection")!;
  const march=content.querySelector<HTMLButtonElement>("#to-battle")!;
  const count=()=>{
    selection.textContent=num(selected.size)+" đã chọn";
    march.disabled=!selected.size;
    for(const button of content.querySelectorAll<HTMLButtonElement>(".manage button:not(#save-defense),#clear-selection"))button.disabled=!selected.size;
  };
  let visible:Unit[]=[];
  function draw(){
    const term=query.trim().toLocaleLowerCase("vi");
    const exact=/^#\d+$/.test(term)?Number(term.slice(1)):undefined;
    const filtered=s.units.filter(u=>(!speciesFilter||u.speciesId===speciesFilter)&&filters[condition]!(u)
      &&(exact!==undefined?u.id===exact:!term||`${title(u)} ${names.get(u.speciesId)} ${u.id}`.toLocaleLowerCase("vi").includes(term)));
    if(order==="id")filtered.sort((a,b)=>a.id-b.id);
    if(order==="level")filtered.sort((a,b)=>b.level-a.level);
    if(order==="hp"||order==="health")filtered.sort((a,b)=>(percentage(a)-percentage(b))*(order==="hp"?1:-1));
    const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
    page=Math.min(page,pages-1);
    visible=filtered.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
    const ids=new Set(visible.map(u=>u.id));
    for(const id of portraits.keys())if(!ids.has(id))portraits.delete(id);
    for(const u of visible)if(!portraits.has(u.id))portraits.set(u.id,avatar(u));
    count();
    results.innerHTML=`<div class="portrait-grid unit-list">${visible.map(u=>{
      const hp=percentage(u);
      return `<article><input type="checkbox" data-select="${u.id}" aria-label="Chọn cá thể ${u.id}"${selected.has(u.id)?" checked":""}>
        <button data-unit="${u.id}"><span class="rank-tag">Cấp ${u.level}</span><span class="portrait-art">${portraits.get(u.id)}</span>
        <b>${esc(title(u))} #${u.id}</b>
        <span class="life"><i style="width:${hp}%;background:${hp<35?"#e05675":hp<75?"#e7a33c":"#28af8c"}"></i></span>
        <small>${num(u.hp/100)}/${num((u.maxHp??u.hp)/100)} HP · Ô ${u.tileId}</small>
        ${u.flags&4||u.flags&2||u.hunger>0?`<small class="traits">${[u.flags&4?"Anh hùng":"",u.flags&2?"Bảo vệ":"",u.hunger>0?"Đói":""].filter(Boolean).join(" · ")}</small>`:""}</button></article>`;
    }).join("")}</div>${visible.length?pagination(page,pages):'<p>Không tìm thấy cá thể phù hợp.</p><button id="reset">Xóa bộ lọc</button>'}`;
    for(const input of results.querySelectorAll<HTMLInputElement>("[data-select]"))input.addEventListener("change",()=>{
      const id=Number(input.dataset.select);
      if(input.checked)selected.add(id);else selected.delete(id);
      if(condition==="chosen")draw();else count();
    });
    for(const b of results.querySelectorAll<HTMLButtonElement>("[data-unit]"))b.addEventListener("click",()=>void run(()=>unitDialog(Number(b.dataset.unit))));
    click("#prev",async()=>{page--;draw();content.scrollTop=0;});
    click("#next",async()=>{page++;draw();content.scrollTop=0;});
    click("#reset",async()=>{page=0;query="";condition="all";speciesFilter=0;renderCreatures();});
  }
  draw();
  content.querySelector("#unit-search")!.addEventListener("input",e=>{query=(e.target as HTMLInputElement).value;page=0;draw();});
  for(const id of ["species-filter","condition","order"])content.querySelector("#"+id)!.addEventListener("change",e=>{
    const value=(e.target as HTMLSelectElement).value;
    if(id==="species-filter")speciesFilter=Number(value);
    else if(id==="condition")condition=value;
    else order=value;
    page=0;draw();
  });
  click("#list-species",async()=>openPanel("stats"));
  click("#to-battle",async()=>openPanel("expedition"));
  click("#select-page",async()=>{visible.forEach(u=>selected.add(u.id));draw();});
  click("#clear-selection",async()=>{selected.clear();draw();});
  click("#save-defense",()=>change({type:"defense",ids:[...selected]}));click("#protect",()=>change({type:"flags",ids:[...selected],protected:true}));click("#unprotect",()=>change({type:"flags",ids:[...selected],protected:false}));click("#breed-on",()=>change({type:"flags",ids:[...selected],breed:true}));click("#breed-off",()=>change({type:"flags",ids:[...selected],breed:false}));
  form("#move-form",(f)=>change({type:"move",ids:[...selected],tileId:Number(f.get("tileId"))}));
}
/** T29: thức ăn mỗi năm của ô: cung / cầu từng loại; thiếu thì đàn không đẻ, dư thì sinh thêm đến khi vừa đủ. */
const FOOD_NAMES:Record<string,string>={CO:"Cỏ",DA:"Khoáng",NUOC:"Nước",SANG:"Ánh sáng",XAC:"Xác",THIT:"Thịt"};
function foodCards(t:any):string{
  const f=t.food as {supply:Record<string,number>;demand:Record<string,number>;stock:Record<string,number>;hungry:number}|undefined;if(!f)return"";
  const rows=Object.keys(FOOD_NAMES).filter((k)=>(f.demand[k]??0)>0||((f.supply[k]??0)>0&&k!=="XAC"&&k!=="THIT"));
  const cards=rows.map((k)=>{const sup=f.supply[k]??0,dem=f.demand[k]??0,state=dem===0?"idle":dem>sup?"short":dem*10>sup*9?"full":"ok";
    const st=f.stock?.[k]??0;return`<span class="food-${state}">${esc(FOOD_NAMES[k]!)}<b>${num(sup/100)}</b><small>${dem?`cần ${num(dem/100)}`:"chưa ai ăn"}${st>=100?` · kho ${num(st/100)}`:""}</small></span>`;}).join("");
  const note=f.hungry?`<p class="food-note short">${f.hungry} con chưa đủ ăn: đàn sẽ không đẻ và không hồi máu. Dời bớt, thả bớt, nâng ô hoặc dùng khẩu phần.</p>`:rows.some((k)=>(f.demand[k]??0)>0&&(f.demand[k]??0)*10<=(f.supply[k]??0)*9)?`<p class="food-note ok">Còn dư thức ăn: đàn sẽ sinh thêm đến khi vừa đủ.</p>`:"";
  const p=(state as any)?.products as {DNA:number;STONE:number;faith:number}|undefined;
  const prod=p&&(p.DNA||p.STONE||p.faith)?`<p class="food-note">Sản vật mỗi năm của cả lãnh thổ: ${[p.DNA?`${num(p.DNA/100)} tinh chất gene (nanh vuốt)`:"",p.STONE?`${num(p.STONE/100)} đá`:"",p.faith?`${num(p.faith/100)} tín ngưỡng (linh khí)`:""].filter(Boolean).join(" · ")}</p>`:"";
  return`<h3>Thức ăn mỗi năm</h3><div class="resource-grid food-grid">${cards}</div>${note}<p class="hint">Ăn không hết thì cộng dồn vào kho của ô (tối đa 5 năm), năm thiếu lấy kho ra bù.</p>${prod}`;
}
function dialog(title:string,body:string):HTMLDialogElement{
  const d=html("dialog",`<header><h2>${esc(title)}</h2><button class="dialog-close" aria-label="Đóng">×</button></header>${body}`,"game-dialog") as HTMLDialogElement;document.body.append(d);wireDialog(d);d.setAttribute("aria-label",title);d.querySelector(".dialog-close")!.addEventListener("click",()=>d.close());d.addEventListener("close",()=>d.remove(),{once:true});d.showModal();return d;
}
async function unitDialog(id:number){
  const u=await api<any>(`/units/${id}`),s=current(),preview=s.units.find((x)=>x.id===id);
  if(!panel.open||tab!=="creatures"||!preview)return;
  const sources = (u.materials as string[]).map(code => esc(materialName(code)));
  const d=dialog(`${u.name??s.species.find((sp)=>sp.id===u.speciesId)?.name} #${id}`,`<div class="unit-portrait">${art(preview.codes,`unit-${id}`,250,u.equip,unitMood(preview),preview.look,preview)}</div><p>Cấp ${u.level} · tuổi ${num(u.age/TICKS_PER_YEAR)} năm · ${num(u.hp/100)} HP<br>${u.lockedGene?`Gene phong ấn: ${esc(gene(cfg,u.lockedGene).name)}`:""}</p>${u.environmentLoss ? `<p>Mất máu do môi trường: ${(u.environmentLoss/100).toLocaleString("vi-VN")}/nhịp</p>` : ""}<p>Cho vật liệu: ${sources.join(", ") || "Chưa có gene cho vật liệu"}</p><form id="rename"><label>Tên riêng<input name="name" value="${esc(u.name??"")}" maxlength="40" required></label><button>Đặt tên</button></form><h3>Trang bị</h3>${u.equip.map((code:string)=>`<button data-unequip="${code}">Tháo ${esc(cfg.equipment.get(code)?.name??code)}</button>`).join("")}<form id="equip"><select name="code" aria-label="Trang bị trong kho">${s.inventory.filter((x)=>x.code.startsWith("TB")).map((x)=>`<option value="${x.code}">${esc(x.name)} ×${x.qty}</option>`).join("")}</select><button>Đeo</button></form><h3>Tiêm mẫu gene</h3><form id="inject"><div class="sample-grid"></div><button>Tiêm</button></form><button id="hero">Dùng dấu ấn anh hùng · 60%</button><button id="release" class="danger">Thả khỏi đàn</button><small>Nhận: ${sources.map(name => `${u.materialOnRelease} ${name}`).join(", ") || "Không có vật liệu"}</small><h3>Chỉ số</h3><dl class="stat-list">${Object.entries(u.stats).map(([k,n])=>`<div><dt>${esc((statsJson as StatDef[]).find((x)=>x.key===k)?.name??k)}</dt><dd>${num(Number(n))}</dd></div>`).join("")}</dl>`);
  const genes: UnitGene[] = u.genes;
  const samples = s.inventory.filter(x => x.code.startsWith("GENE:") && x.code !== "GENE:HY038" &&
    !genes.some(g => g.code === x.code.slice(5)) &&
    (!u.lockedGene || cfg.genes.get(u.lockedGene)?.line !== cfg.genes.get(x.code.slice(5))?.line));
  const inject = d.querySelector<HTMLFormElement>("#inject")!;
  inject.querySelector(".sample-grid")!.innerHTML = samples.length ? genePicker("code",samples) : "<p>Chưa có mẫu gene mới trong kho.</p>";
  inject.querySelector("button")!.disabled = !samples.length;
  explainChoice(inject);
  const showGenes = html("button", "Gene · "+genes.length);
  showGenes.onclick = () => {
    const list = dialog("Gene · #"+id, geneList(genes,u.lockedGene));
    list.classList.add("gene-window");
    for (const cell of list.querySelectorAll<HTMLButtonElement>("[data-gene]")) {
      const g = genes[Number(cell.dataset.gene)]!;
      cell.onclick = () => dialog(g.name, geneInfo(g.code,g));
    }
  };
  const showStats=html("button","Xem thông số","primary");
  const locate=html("button","Tìm trên bản đồ");
  const links=html("div","","portrait-links");
  links.append(showStats,showGenes,locate);
  d.querySelector(".unit-portrait")!.after(links);
  locate.addEventListener("click",()=>{
    const tile=current().units.find(x=>x.id===id)?.tileId;
    if(tile==null){notify("Cá thể không còn trên bản đồ.");return;}
    d.close();panel.close();
    selectedTile=tile;map?.focus(tile);map?.setState(current(),tile);
  });
  const stats=d.querySelector(".stat-list")!;
  stats.previousElementSibling?.remove();
  stats.remove();
  showStats.addEventListener("click",()=>dialog("Thông số · #"+id,stats.outerHTML));
  const mutate=async(c:GameCommand)=>{await change(c);if(d.open){d.close();await unitDialog(id);}};
  const bind=(selector:string,fn:(f:FormData)=>GameCommand)=>d.querySelector<HTMLFormElement>(selector)!.addEventListener("submit",(e)=>{e.preventDefault();const f=new FormData(e.currentTarget as HTMLFormElement);void run(()=>mutate(fn(f)));});
  bind("#rename",(f)=>({type:"rename",id,name:String(f.get("name"))}));bind("#equip",(f)=>({type:"equip",id,code:String(f.get("code"))}));bind("#inject",(f)=>({type:"use",id,code:String(f.get("code"))}));
  for(const b of d.querySelectorAll<HTMLButtonElement>("[data-unequip]"))b.addEventListener("click",()=>void run(()=>mutate({type:"unequip",id,code:b.dataset.unequip!})));
  d.querySelector("#hero")!.addEventListener("click",()=>void run(()=>mutate({type:"use",id,code:"HERO"})));
  // T29: thả khỏi đàn để nhường thức ăn cho con mới; hỏi lại một lần vì không hoàn tác được.
  const rel=d.querySelector<HTMLButtonElement>("#release")!;
  rel.addEventListener("click",()=>{if(rel.dataset.confirm){void run(async()=>{await change({type:"release",ids:[id]});d.close();});return;}rel.dataset.confirm="1";rel.textContent="Bấm lần nữa để thả (không hoàn tác)";});
}
async function buildingDialog(tileId:number,code:string){
  const s=current(),tile=s.tiles.find((t)=>t.id===tileId)!,units=s.units.filter((u)=>u.tileId===tileId);
  const actions:Record<string,[string,string]>={CT002:["SACRIFICE","Hiến cá thể thứ nhất để truyền một gene cho con thứ hai. Cá thể hiến mất vĩnh viễn."],CT005:["HYBRID","Lai hai cá thể khác loài · 50 điểm."],CT006:["SAMPLE","Lưu mẫu gene · 1 tinh chất gene."],CT008:["SEAL","Phong ấn một gene · 1 tinh chất gene. Không đổi bậc sau khi khóa."],CT009:["TRAIN","Đánh tập hai cá thể · 10 điểm. Có thể chết."],CT016:["WEATHER","Chuyển mùa cố định sang mùa tiếp theo."]};
  const action=actions[code];if(!action){notify("Công trình này hoạt động tự động theo nhịp hoặc khi chiến đấu.");return;}
  const d=dialog(BUILDING_INFO.get(code)?.name??code,`<p>${esc(action[1])}</p><form><label>Cá thể thứ nhất<select name="id">${options(units.map((u)=>({id:u.id,name:`${u.name??s.species.find((x)=>x.id===u.speciesId)?.name} #${u.id}`})))}</select></label>${code === "CT006" || code === "CT008" ? '<div class="building-genes"></div>' : `<label>Cá thể thứ hai<select name="otherId">${options(units.map((u)=>({id:u.id,name:`#${u.id}`})))}</select></label>`}<button type="submit">Thực hiện</button></form>`);
  const picker = d.querySelector<HTMLElement>(".building-genes");
  if (picker) {
    const select = d.querySelector<HTMLSelectElement>('[name="id"]')!;
    const submit = d.querySelector<HTMLButtonElement>('[type="submit"]')!;
    explainChoice(picker);
    const refreshGenes = async () => {
      const id = select.value;
      submit.disabled = true;
      picker.textContent = id ? "Đang tải gene…" : "Chưa có cá thể trên ô này.";
      if (!id) return;
      try {
        const unit = await api<{genes:UnitGene[]; lockedGene?:string}>(`/units/${id}`);
        if (!d.open || select.value !== id) return;
        const choices = unit.genes.filter(g => g.code !== "HY038" && (code !== "CT008" ||
          (!/^SS00[1-4]$/.test(g.code) && gene(cfg,g.code).heritable !== "Không")));
        if (code === "CT008" && unit.lockedGene) {
          picker.textContent = "Cá thể này đã phong ấn một gene.";
          return;
        }
        picker.innerHTML = genePicker("gene", choices);
        submit.disabled = !choices.length;
      } catch {
        if (select.value === id) picker.textContent = "Chưa tải được gene. Hãy chọn lại cá thể hoặc mở lại công trình.";
      }
    };
    select.addEventListener("change", refreshGenes);
    void refreshGenes();
  }
  d.querySelector("form")!.addEventListener("submit",(e)=>{e.preventDefault();const f=new FormData(e.currentTarget as HTMLFormElement);void run(async()=>{await change({type:"use",code:action[0],tileId,id:f.get("id")?Number(f.get("id")):undefined,otherId:f.get("otherId")?Number(f.get("otherId")):undefined,gene:f.get("gene")?String(f.get("gene")):undefined});d.close();});});
}
async function renderPvp(){
  content.innerHTML=`<div class="eyebrow">THÁCH ĐẤU</div><h2>Lãnh thổ bên kia đồi</h2><p>Chỉ giao chiến khi đối thủ đồng ý. Một vé thách đấu, tranh chấp một ô; ô cuối cùng được bảo vệ.</p><div id="pvp-loading">Đang tìm các lãnh thổ…</div>`;
  try{const [players,challenges]=await Promise.all([api<any[]>("/leaderboard"),api<any[]>("/challenges")]);if(tab!=="pvp")return;const box=content.querySelector("#pvp-loading")!;
    box.innerHTML=`<h3>Lời mời</h3>${challenges.map((c)=>`<article class="challenge"><b>${esc(c.challenger_name)} → ${esc(c.defender_name)}</b><small>${c.status==="pending"?"Thắng sẽ lấy một ô ngẫu nhiên":c.status==="done"&&c.tile_id!=null?"Ô "+c.tile_id:"Không chuyển ô"} · ${esc(c.status)}</small>${c.status==="pending"&&c.defender===current().player.id?`<button data-answer="${c.id}" data-decision="accept">Nhận chiến</button><button data-answer="${c.id}" data-decision="decline">Từ chối</button>`:""}${c.battle_id?`<button data-replay="${c.battle_id}">Xem trận</button>`:""}</article>`).join("")||"<p>Chưa có lời mời.</p>"}<h3>Bảng lãnh thổ</h3>${players.map((p,n)=>`<article class="challenge"><b>${n+1}. ${esc(p.name)}</b><small>Cấp ${p.level} · ải ${p.pve_level} · ${p.population} con · ${p.tiles} ô</small>${p.id!==current().player.id?`<button data-challenge="${p.id}">Mời thách đấu · 1 vé</button>`:""}</article>`).join("")}`;
    for(const b of box.querySelectorAll<HTMLButtonElement>("[data-challenge]"))b.addEventListener("click",()=>void run(async()=>{const r=await api("/challenges",{requestId:crypto.randomUUID(),defender:b.dataset.challenge});notify(r.message);update(await api("/state"));if(tab==="pvp")await renderPvp();}));
    for(const b of box.querySelectorAll<HTMLButtonElement>("[data-answer]"))b.addEventListener("click",()=>void run(async()=>{const r=await api(`/challenges/${b.dataset.answer}`,{decision:b.dataset.decision});notify(r.message);update(await api("/state"));if(tab==="pvp")await renderPvp();if(r.battleId)await replay(r.battleId);}));
    for(const b of box.querySelectorAll<HTMLButtonElement>("[data-replay]"))b.addEventListener("click",()=>void run(()=>replay(b.dataset.replay!)));
  }catch(e){notify(e instanceof Error?e.message:String(e));}
}
let replayApp:Application|undefined;
async function replay(id:string){
  const b=await api<any>(`/battles/${id}`),summary=b.summary;
  const d=dialog("Nhật ký chiến trường",`<p>${summary.winner===null?"Hòa trận":`Phe ${summary.winner+1} thắng`} · mất ${summary.casualties.join(" / ")} con · ${num(summary.rewards.faith/100)} điểm</p><div class="replay-canvas"></div><output class="replay-status">Chuẩn bị phát lại…</output>`);
  const host=d.querySelector<HTMLElement>(".replay-canvas")!;
  // Dùng lại một Application cho mọi lần xem trận: hủy hẳn renderer WebGL thứ hai làm hỏng batcher của bản đồ (Pixi v8).
  if(!replayApp){replayApp=new Application();await replayApp.init({width:host.clientWidth||600,height:host.clientHeight||360,background:"#e9e2ff",antialias:true,resolution:Math.min(devicePixelRatio,2),autoDensity:true});}
  const app=replayApp;app.resizeTo=host;host.append(app.canvas);app.start();
  const renderer=new PopulationRenderer(app,cfg,visuals);app.stage.addChild(renderer.stage);renderer.setAction("fight");
  const fighters:Fighter[]=summary.fighters.map((f:any)=>({...f,stats:Int32Array.from(f.stats)}));
  const tactical=summary.tactical===true;
  const cols=Math.max(1,Math.ceil(Math.sqrt(fighters.length/2)));
  const field=Math.max(350,cols*94);
  const offsets:number[]=[], ranks=[0,0];
  const units=summary.appearances.map((a:any,n:number)=>{
    const f=fighters[n]!,rank=ranks[f.side]!++;
    // Dàn hàng theo từng phe, chừa độ sâu để các con cùng tọa độ không che nhau.
    offsets.push((rank%cols-(cols-1)/2)*22);
    const x=tactical ? startingX(f)*field/FIELD_WIDTH+offsets[n]! : f.side*cols*50+(n%cols)*42;
    const y=Math.floor((tactical?rank:n)/cols)*44+(tactical?(rank%cols)*10:0);
    return{id:n,x,y,seed:a.seed??a.id,speciesId:a.speciesId??a.side,rarity:a.rarity,faceLeft:f.side===1,genes:a.codes.map((code:string)=>({code,tier:1,hidden:false})),look:Int16Array.from(a.look),equip:a.equip};
  });
  const dead=new Set<number>();
  const width=field+cols*22+100,height=Math.ceil((tactical?Math.max(...ranks):units.length)/cols)*44+cols*10+105;
  const zoom=Math.min(1.4,app.screen.width/width,app.screen.height/height);
  renderer.setPopulation(units);
  renderer.setView({x:field/2-app.screen.width/(2*zoom),y:Math.min(-80,(height-105)/2-app.screen.height/(2*zoom)),width:app.screen.width/zoom,height:app.screen.height/zoom},zoom);
  const worker=new Worker(new URL("./battle/worker.ts",import.meta.url),{type:"module"});
  let pending:ReturnType<typeof setTimeout>|undefined;
  let impact:ReturnType<typeof setTimeout>|undefined;
  let motion:{index:number;from:number;to:number}[]=[], elapsed=0;
  const redraw=()=>renderer.setPopulation(units.filter((_:unknown,n:number)=>!dead.has(n)));
  function advance(ms:number){
    if(!motion.length)return;
    elapsed=Math.min(180,elapsed+ms);
    for(const m of motion)units[m.index].x=m.from+(m.to-m.from)*elapsed/180;
    redraw();
    if(elapsed===180)motion=[];
  }
  worker.onmessage=({data}:MessageEvent<BattleReply>)=>{
    const out=d.querySelector(".replay-status")!;if(data.type==="error"){out.textContent=data.message;return;}
    const p=data.packet;
    advance(180);
    const animate=tactical && units.length<=200;
    elapsed=0;
    for(let i=0;i<p.positions.length;i++){
      if(dead.has(i))continue;
      const from=units[i].x,to=p.positions[i]!*field/FIELD_WIDTH+offsets[i]!;
      if(to!==from)motion.push({index:i,from,to});
    }
    // Với đại quân chỉ cập nhật chỉ mục không gian một lần mỗi lượt.
    function settle(){
      advance(180);
      const fallen:number[]=[];
      for(let i=0;i<p.changes.length;i+=2)if(p.changes[i+1]===0)fallen.push(p.changes[i]!);
      for(const id of fallen)dead.add(id);
      if(fallen.length)renderer.remove(fallen);
      const flashes:{id:number;x:number;y:number}[]=[];
      for(let i=0;i<p.effects.length;i+=3)flashes.push(units[p.effects[i+1]!]!);
      renderer.flash(flashes);
    }
    if(animate && !p.done)impact=setTimeout(settle,190);
    else settle();
    out.textContent=`Lượt ${p.turn} · còn ${p.remaining[0]} / ${p.remaining[1]}${p.done?" · Kết thúc":""}`;
    if(!p.done)pending=setTimeout(()=>worker.postMessage({type:"next"}),tactical?320:120);
  };
  const tick=(t:{deltaMS:number})=>{advance(t.deltaMS);renderer.animate(t.deltaMS);renderer.render();};app.ticker.add(tick);
  // Cho đội hình xuất hiện trước đòn đầu, kể cả trận chỉ kéo dài một lượt.
  pending=setTimeout(()=>worker.postMessage({type:"start",seed:Number(b.seed),fighters,tactical}),tactical?450:0);
  d.addEventListener("close",()=>{clearTimeout(pending);clearTimeout(impact);worker.terminate();app.ticker.remove(tick);app.stop();app.stage.removeChild(renderer.stage);renderer.destroy();app.canvas.remove();},{once:true});
}

loginScreen();
try{await enterGame(await api<Snapshot>("/state"));}catch(error){if(!(error instanceof ApiError)||error.status!==401)notify("Máy chủ chưa kết nối. Bạn vẫn có thể mở Sổ loài.");}
let pollNextAt=0;
setInterval(()=>{if(!state||polling||busy||document.hidden||performance.now()<pollNextAt)return;polling=true;pollNextAt=performance.now()+10000;void api<Snapshot>("/state").then((s)=>{const changed=state?.version!==s.version;update(s);pollNextAt=performance.now()+(s.catchingUp?500:10000);if(changed&&panel.open&&!document.querySelector(".game-dialog[open]")&&!content.querySelector(":focus-within"))renderPanel();}).catch((e)=>{if(e instanceof ApiError&&e.status===401)location.reload();}).finally(()=>{polling=false;});},1000);

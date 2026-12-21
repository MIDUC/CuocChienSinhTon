import { buildConfig, COLOR_PALETTE, composeVisual, effectiveGenes, gene, type EquipConfig, type GeneDef, type SimConfig, type StatDef, type VisualDef } from "@gameque/shared";
import stats from "../../../config/stats.json";
import genes from "../../../config/genes.json";
import sim from "../../../config/sim.json";
import equipment from "../../../config/equipment.json";
import visuals from "../../../config/visuals.json";
import { SPECIMENS } from "./specimens.js";
import { stickmanSvg, type ArtStyle } from "./render/svg.js";
import type { Mood } from "./render/anime.js";
import "./try-species.css";

// Khu thử chỉ nạp cấu hình tĩnh, không gửi lệnh vào thế giới của người chơi.
const cfg=buildConfig(stats as StatDef[],genes as unknown as GeneDef[],sim as SimConfig,equipment as unknown as EquipConfig);
const shapes=new Map((visuals as VisualDef[]).map(v=>[v.code,v]));
const base=["HT001","CB001","CB002","CB003"];
const fields:[string,[string,string][]][]=[
  ["Đầu",[["","Mặc định"],["HT057,NH016","Hổ vằn"],["HT057","Thú"],["HT057,NH017","Báo đốm"],["HT057,CB021","Hươu"],["HT057,CB032","Dơi"],["HT059","Chim"],["HT060","Rồng"],["HT058","Côn trùng"]]],
  ["Thân & lớp phủ",[["","Tự nhiên"],["PT006","Vảy rồng"],["PT007","Lông dày"],["NH037","Lông xù"],["PT008","Bờm sư tử"],["PT009","Giáp xương"],["BD011","Đá"],["BD015","Pha lê"],["BD017","Gỗ"]]],
  ["Dáng & chân",[["HT038","Bốn chân"],["HT039","Hai chân"],["HT054","Tám xúc tu"],["HT055","Chân nhện"],["HT055,HT056","Người nhện"],["HT051","Chân côn trùng"],["CB014","Thân rắn"],["CB014,HT056","Xà nhân"],["HT052","Nhân mã"],["HT053","Slime"]]],
  ["Cánh",[["","Không cánh"],["CB007","Côn trùng"],["CB006","Rồng"],["CB004","Dơi"],["CB005","Lông vũ"],["CB005,HY010","Thiên thần sa ngã"]]],
  ["Đuôi",[["","Không đuôi"],["CB016,CB045","Bọ cạp"],["CB016","Dài"],["CB015","Ngắn"],["CB019","Chùy"]]],
];
const colors=Object.keys(COLOR_PALETTE);
let index=Math.max(0,SPECIMENS.findIndex(s=>s.name==="Hổ Long Bát Xúc")),codes:string[]=[],mood:Mood="happy",style:ArtStyle="minhhoa";
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
function preview(i:number,added:string[],small=false){
  const active=effectiveGenes(cfg,[...base,...added].map(code=>({code,tier:1,hidden:false})));
  const data=composeVisual(active.map(g=>({code:g.code,rarity:gene(cfg,g.code).rarity})),shapes,[4,100,100,0],SPECIMENS[i]!.equip??[]);
  const palette={line:COLOR_PALETTE[active.find(g=>COLOR_PALETTE[g.code])?.code??"NH001"]!};
  const draw=(size:number,detail:"low"|"mid"|"high")=>stickmanSvg(data,{style:small?"minhhoa":style,palette,size,portrait:true,detail,seed:i+17,speciesId:i+1,
    mood:small?"happy":mood,action:!small&&mood==="fight"?"fight":"rest",id:"lab-"+i+"-"+size});
  if(small)return draw(84,"mid");
  get("hero").innerHTML=draw(480,"high");
  get("tiny").innerHTML=draw(40,"low");
  get("traits").replaceChildren(...added.map(code=>{
    const chip=document.createElement("span");
    const on=active.some(g=>g.code===code);
    chip.textContent=gene(cfg,code).name+(on?"":" · chưa hiệu lực");
    chip.title=code;
    chip.classList.toggle("off",!on);
    return chip;
  }));
}

document.title="Thử loài · GameQue";
document.body.innerHTML=`<main id="lab">
  <header>${location.protocol==="file:"?"":'<a href="./">← Về game</a>'}<h1>Thử loài</h1><span>Chế độ xem thử · Không lưu vào đàn</span></header>
  <div class="workspace">
    <section class="catalog"><h2>Sổ loài <small>${SPECIMENS.length}</small></h2>
      <input id="find" type="search" aria-label="Tìm loài" placeholder="Tìm tên loài…" autocomplete="off">
      <div id="cards"></div><p id="empty" hidden>Không tìm thấy loài.</p>
    </section>
    <section class="stage">
      <div class="row"><button id="prev" aria-label="Loài trước">←</button>
      <select id="species" aria-label="Chọn loài">${SPECIMENS.map((s,i)=>`<option value="${i}">${s.name}</option>`).join("")}</select>
      <button id="next" aria-label="Loài tiếp">→</button></div>
      <div class="picture"><div id="hero"></div><div class="mini"><div id="tiny"></div>40 px</div></div>
      <div id="moods" class="row"><button data-mood="happy">Nghỉ</button><button data-mood="fight">Chiến đấu</button><button data-mood="sad">Bị thương</button></div>
      <div id="traits"></div>
    </section>
    <section class="controls"><div class="row"><h2>Ghép gene</h2><button id="reset">Đặt lại</button></div>
      ${fields.map(([label,options],n)=>`<label>${label}<select id="part${n}">${options.map(([id,name])=>`<option value="${id}">${name}</option>`).join("")}</select></label>`).join("")}
      <label>Màu loài</label><div id="colors">${colors.map(code=>`<button data-color="${code}" style="background:${COLOR_PALETTE[code]}" title="${gene(cfg,code).name}" aria-label="${gene(cfg,code).name}"></button>`).join("")}</div>
      <label>Kiểu hình<select id="style"><option value="minhhoa">Anime ngầu</option><option value="anime">Chibi</option><option value="phac">Nét phác</option></select></label>
    </section>
  </div></main>`;
const select=get<HTMLSelectElement>("species");
const tiles=SPECIMENS.map((s,i)=>{
  const tile=document.createElement("button");
  tile.innerHTML=preview(i,s.codes,true)!+"<span>"+s.name+"</span>";
  tile.onclick=()=>load(i);
  get("cards").append(tile);
  return tile;
});
function refresh(){
  preview(index,codes);
  for(const btn of document.querySelectorAll<HTMLButtonElement>("[data-mood]"))btn.setAttribute("aria-pressed",String(mood===btn.dataset.mood));
  for(const btn of document.querySelectorAll<HTMLButtonElement>("[data-color]"))btn.setAttribute("aria-pressed",String(codes.includes(btn.dataset.color!)));
}
function replace(pool:string[],value:string){
  codes=codes.filter(code=>!pool.includes(code));
  if(value)codes.push(...value.split(","));
  refresh();
}
function load(i:number){
  index=(i+tiles.length)%tiles.length;
  codes=[...SPECIMENS[index]!.codes];
  select.value=String(index);
  tiles.forEach((tile,n)=>tile.setAttribute("aria-pressed",String(n===index)));
  const current=tiles[index]!;
  const list=get("cards");
  if(current.offsetTop<list.scrollTop||current.offsetTop+current.offsetHeight>list.scrollTop+list.clientHeight)
    list.scrollTop=current.offsetTop-list.clientHeight/2+current.offsetHeight/2;
  fields.forEach(([,options],n)=>{
    const field=get<HTMLSelectElement>("part"+n);
    const matching=options.filter(([id])=>id&&id.split(",").every(code=>codes.includes(code)));
    field.value=matching.sort(([a],[b])=>b.length-a.length)[0]?.[0]??"";
    field.onchange=()=>replace(options.flatMap(([id])=>id.split(",")),field.value);
  });
  refresh();
}
get("prev").onclick=()=>load(index-1);
get("next").onclick=()=>load(index+1);
get("reset").onclick=()=>{mood="happy";style="minhhoa";stylePicker.value=style;load(index)};
select.onchange=()=>load(Number(select.value));
const find=get<HTMLInputElement>("find");
const normalize=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d");
find.oninput=()=>{
  tiles.forEach((tile,i)=>tile.hidden=!normalize(SPECIMENS[i]!.name).includes(normalize(find.value.trim())));
  get("empty").hidden=tiles.some(tile=>!tile.hidden);
};
for(const btn of document.querySelectorAll<HTMLButtonElement>("[data-mood]"))btn.onclick=()=>{mood=btn.dataset.mood as Mood;refresh()};
for(const btn of document.querySelectorAll<HTMLButtonElement>("[data-color]"))btn.onclick=()=>replace(colors,btn.dataset.color!);
const stylePicker=get<HTMLSelectElement>("style");
stylePicker.onchange=()=>{style=stylePicker.value as ArtStyle;refresh()};
load(index);

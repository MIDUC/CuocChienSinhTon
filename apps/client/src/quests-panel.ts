import type { GameCommand, Snapshot } from "./api.js";

const esc=(s:unknown)=>String(s??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]!);
const NAMES:Record<string,string>={FOOD:"Khẩu phần",SPEED6:"Tua 6 nhịp",SPEED72:"Tua một năm",SPEED2:"Gia tốc ×2",SPEED3:"Gia tốc ×3",REVIVE:"Hạt hồi sinh",HERO:"Dấu ấn anh hùng",CHALLENGE:"Vé thách đấu",WOOD:"Gỗ",STONE:"Đá",DNA:"Tinh chất gene",INSURANCE:"Bảo hiểm quay",TILE:"Vé mở ô",TILE_HIGH:"Vé ô màu mỡ"};
const ICONS:Record<string,string>={FOOD:"🍖",SPEED6:"⏩",SPEED72:"⏭",SPEED2:"⚡",SPEED3:"⚡",REVIVE:"🌱",HERO:"⭐",CHALLENGE:"⚔",WOOD:"🪵",STONE:"🪨",DNA:"🧬",INSURANCE:"🛡",TILE:"🗺",TILE_HIGH:"🗺"};
type Reward=Snapshot["quests"]["daily"][number]["reward"];
export function rewardChips(r:Reward):string{
  const chips=[...(r.faith?[`<span class="chip faith">✦ ${r.faith}</span>`]:[]),...r.items.map(([code,qty])=>`<span class="chip" title="${esc(NAMES[code]??code)}">${ICONS[code]??"🎁"} ${qty} ${esc(NAMES[code]??code)}</span>`),...(r.gene?[`<span class="chip rare">🧬 Gene ${esc(r.gene)}</span>`]:[])];
  return `<span class="chips">${chips.join("")}</span>`;
}
const bar=(n:number,max:number)=>`<span class="qbar" role="progressbar" aria-valuenow="${n}" aria-valuemax="${max}"><i style="width:${Math.min(100,Math.round(n*100/Math.max(1,max)))}%"></i></span>`;

type QuestCommand=Extract<GameCommand,{type:"quest"}>;
/** Tạo lệnh từ trạng thái đã được máy chủ xác nhận. Không nhận lại phần đã lĩnh. */
export function pendingRewards(q:Snapshot["quests"]):QuestCommand[]{
  const list:QuestCommand[]=[];
  if(!q.checkin.today)list.push({type:"quest",action:"checkin"});
  for(const d of q.daily)if(d.done&&!d.claimed)list.push({type:"quest",action:"daily",index:d.index});
  if(q.bonus.done&&!q.bonus.claimed)list.push({type:"quest",action:"bonus"});
  if(q.forgeBonus.done&&!q.forgeBonus.claimed)list.push({type:"quest",action:"forgeBonus"});
  if(q.story&&q.story.progress>=q.story.target)list.push({type:"quest",action:"story"});
  return list;
}
export const claimable=(s:Snapshot)=>pendingRewards(s.quests).length;

export function questsPanel(host:HTMLElement,s:Snapshot,act:(c:GameCommand)=>void):void{
  const q=s.quests,left=Math.max(0,q.resetsAt-s.serverTime),h=Math.floor(left/3600000),m=Math.floor(left%3600000/60000);
  const story=q.story, forge=q.forgeBonus,ready=claimable(s);
  host.innerHTML=`<div class="eyebrow">NHIỆM VỤ · ĐỔI SAU ${h} GIỜ ${m} PHÚT</div><div class="roster-title"><h2>Lời nguyện của muôn loài</h2>
    <button class="primary" id="claim-ready" ${ready?"":"disabled"}>${ready?"Nhận tất cả · "+ready:"Đã nhận hết"}</button></div>
  ${story?`<section class="quest-story card-glow"><div class="eyebrow">CỐT TRUYỆN ${story.index+1}/${story.total}</div><h3>${esc(story.title)}</h3><p class="story-text">“${esc(story.text)}”</p><p>${esc(story.desc)}</p>${bar(story.progress,story.target)}<div class="quest-foot"><small>${story.progress}/${story.target}</small>${rewardChips(story.reward)}<button class="primary" data-quest="story" ${story.progress>=story.target?"":"disabled"}>${story.progress>=story.target?"Nhận thưởng":"Chưa xong"}</button></div></section>`:`<section class="quest-story card-glow"><h3>Đã đi hết cốt truyện hiện có</h3><p>Ngươi đã hạ Sứ Giả Bị Lãng Quên. Các ải ở Hố Sao sâu vẫn còn chờ.</p></section>`}
  <h3>Nhiệm vụ hôm nay</h3>${q.daily.map((d)=>`<article class="quest ${d.claimed?"is-claimed":d.done?"is-done":""}"><div><b>${esc(d.title)}</b><small>${esc(d.desc)}</small>${bar(d.progress,d.target)}<div class="quest-foot"><small>${d.progress}/${d.target}</small>${rewardChips(d.reward)}</div></div><button data-quest="daily" data-index="${d.index}" ${d.done&&!d.claimed?"":"disabled"}>${d.claimed?"Đã nhận":d.done?"Nhận":"…"}</button></article>`).join("")}
  <article class="quest bonus ${q.bonus.claimed?"is-claimed":q.bonus.done?"is-done":""}"><div><b>Quà Thiên Giới</b><small>Nhận đủ 3 nhiệm vụ ngày để mở.</small><div class="quest-foot">${rewardChips(q.bonus.reward)}</div></div><button data-quest="bonus" ${q.bonus.done&&!q.bonus.claimed?"":"disabled"}>${q.bonus.claimed?"Đã nhận":"Mở quà"}</button></article>
  <h3>Nhiệm vụ thưởng</h3>
  <article class="quest"><div><b>${esc(forge.title)}</b><small>${esc(forge.desc)}</small>
    ${bar(forge.progress,forge.target)}<div class="quest-foot">${forge.progress}/${forge.target} ${rewardChips(forge.reward)}</div></div>
    <button data-quest="forgeBonus" ${forge.done&&!forge.claimed?"":"disabled"}>${forge.claimed?"Đã nhận":"Nhận"}</button></article>
  <h3>Điểm danh 7 ngày</h3><div class="checkin">${q.checkin.rewards.map((r,n)=>{const day=n+1,got=q.checkin.today?day<=q.checkin.streak:day<q.checkin.next,now=!q.checkin.today&&day===q.checkin.next;return`<div class="checkin-day ${got?"got":""} ${now?"now":""} ${day===7?"big":""}"><small>Ngày ${day}</small>${rewardChips(r)}</div>`;}).join("")}</div>
  <button class="primary wide" data-quest="checkin" ${q.checkin.today?"disabled":""}>${q.checkin.today?`Đã điểm danh · chuỗi ${q.checkin.streak} ngày`:`Điểm danh ngày ${q.checkin.next}`}</button>`;
  for(const b of host.querySelectorAll<HTMLButtonElement>("[data-quest]"))b.addEventListener("click",()=>act({type:"quest",action:b.dataset.quest as "daily",index:b.dataset.index===undefined?undefined:Number(b.dataset.index)}));
}

/** Thông tin chương PvE và Bia Đá Cổ cho tab Viễn chinh. */
export function chapterCard(s:Snapshot):string{
  const p=s.quests.pve,ch=s.lore.chapters[Math.min(p.chapter,s.lore.chapters.length)-1]!;
  const dots=Array.from({length:6},(_,n)=>`<i class="${n+1<p.inChapter||p.deep?"won":n+1===p.inChapter?"next":""} ${n===5?"boss":""}"></i>`).join("");
  return `<section class="chapter card-glow ${p.boss?"is-boss":""}"><div class="eyebrow">CHƯƠNG ${p.chapter} · ${esc(p.deep?"VỰC SÂU":ch.region.toUpperCase())}</div><h2>${esc(p.chapterName)}</h2><div class="stage-dots" aria-label="Ải ${p.inChapter}/6">${dots}</div><p>Ải ${p.chapter}-${p.inChapter}: ${p.boss?`<b class="boss-name">Trùm · ${esc(p.enemy)}</b>`:`đàn ${esc(p.enemy)}`}</p></section>`;
}
export function loreList(s:Snapshot):string{
  const list=s.lore.unlocked;
  return `<details class="lore"><summary>Bia Đá Cổ · ${list.length}/${s.lore.total}</summary>${list.length?list.slice().reverse().map((l)=>`<p>${esc(l)}</p>`).join(""):"<p>Thắng ải đầu tiên để đọc bia đầu tiên.</p>"}</details>`;
}

/** Báo cáo lúc vắng: so với lần mở trước (lưu trên máy), hiện khi vắng từ 30 phút. */
export function absentReport(s:Snapshot):{title:string;body:string}|undefined{
  const key=`gameque-last:${s.player.id}`,prevRaw=localStorage.getItem(key);
  const snap={at:Date.now(),tick:s.tick,faith:s.faith,units:s.units.length,tiles:s.tiles.length,species:Object.fromEntries(s.species.map((x)=>[x.id,{name:x.name,pop:x.population,born:x.born,deaths:x.deaths}]))};
  localStorage.setItem(key,JSON.stringify(snap));
  if(!prevRaw)return;
  let prev:typeof snap;try{prev=JSON.parse(prevRaw);}catch{return;}
  const away=snap.at-prev.at;if(away<30*60000||s.tick<=prev.tick)return;
  const years=(s.tick-prev.tick)/72,hours=away/3600000;
  const rows=s.species.map((x)=>{const p=prev.species[x.id];const born=x.born-(p?.born??0);const deaths=Object.entries(x.deaths).map(([k,v])=>[k,v-((p?.deaths as Record<string,number>|undefined)?.[k]??0)] as const).filter(([,v])=>v>0);
    const cause={battle:"trận",hunted:"bị săn",starve:"đói",old:"già",env:"môi trường"} as Record<string,string>;
    return `<tr><td>${esc(x.name)}</td><td>${x.population}</td><td class="up">+${born}</td><td class="down">${deaths.length?deaths.map(([k,v])=>`−${v} ${cause[k]??k}`).join(", "):"0"}</td></tr>`;}).join("");
  const notes:string[]=[];
  for(const x of s.species){const p=prev.species[x.id];if(p&&p.pop>0&&x.population===0)notes.push(`Loài ${esc(x.name)} đã tuyệt chủng. Tên của chúng được ghi vào Sổ loài.`);else if(!p&&x.population>0)notes.push(`Một loài mới xuất hiện: ${esc(x.name)}.`);}
  for(const t of s.tiles)if(t.used>=t.capacity*95/100)notes.push(`Ô ${t.id} đã gần đầy sức chứa: nâng cấp ô hoặc dẫn đàn sang ô khác.`);
  const hungry=s.social.groups.filter((g)=>g.hungry*2>g.count&&g.count>0);for(const g of hungry.slice(0,2))notes.push(`${esc(s.species.find((x)=>x.id===g.speciesId)?.name)} ở ô ${g.tileId} đang đói.`);
  return {title:"Trong lúc ngươi vắng mặt",body:`<p class="away-time">${hours>=1?`${Math.floor(hours)} giờ ${Math.round(hours%1*60)} phút`:`${Math.round(hours*60)} phút`} · ${years>=1?`${years.toFixed(1).replace(".",",")} năm game`:`${s.tick-prev.tick} nhịp`} đã trôi qua</p>
    <div class="away-stats"><span><b>${s.units.length>=prev.units?"+":""}${s.units.length-prev.units}</b>cá thể</span><span><b>+${Math.max(0,Math.floor((s.faith-prev.faith)/100))}</b>tín ngưỡng</span><span><b>${s.tiles.length}</b>ô đất</span></div>
    <table class="away-table"><thead><tr><th>Loài</th><th>Còn</th><th>Sinh</th><th>Mất</th></tr></thead><tbody>${rows}</tbody></table>
    ${notes.length?`<h3>Điều đáng chú ý</h3><ul>${notes.slice(0,4).map((n)=>`<li>${n}</li>`).join("")}</ul>`:""}`};
}

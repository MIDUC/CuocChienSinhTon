import { TRAITS } from "../../../server/src/clan/catalog.js";
import { icon } from "./illustrations.js";

type Entry = {id:number; given?:boolean};
const escapeText=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");

// Chỉ đưa tên vào thẻ. Dựng mô tả lúc mở để các danh sách dài vẫn gọn.
export function traitTags(entries:readonly Entry[],give=false) {
  const groups=new Map<number,number>();
  for(const entry of entries)groups.set(entry.id,(groups.get(entry.id)??0)+1);
  const tags=Array.from(groups,([id,n])=>{
    const trait=TRAITS.get(id);
    if(!trait)return "";
    return `<button type="button" data-trait="${id}" aria-expanded="false">${icon(28)}${escapeText(trait.name)}${n>1?" ×"+n:""}${entries.some(t=>t.id===id && t.given)?" · Ban":""}</button>`;
  }).join("");
  return tags ? `<div class="trait-box"><div class="trait-tags">${tags}</div><div class="trait-info" hidden><p role="status"></p>${give?'<button class="main" data-give>Ban cho người này</button>':""}</div></div>` : "";
}

export function toggleTrait(button:HTMLElement) {
  const box=button.closest<HTMLElement>(".trait-box")!;
  const panel=box.querySelector<HTMLElement>(".trait-info")!;
  const id=Number(button.dataset.trait), open=button.getAttribute("aria-expanded")!=="true";
  box.querySelectorAll("[data-trait]").forEach(b=>b.setAttribute("aria-expanded",String(open && button===b)));
  panel.querySelector("p")!.textContent=open?TRAITS.get(id)!.note:"";
  const give=panel.querySelector<HTMLElement>("[data-give]");
  if(give)give.dataset.give=open?String(id):"";
  panel.hidden=!open;
  if(open)box.scrollIntoView({block:"nearest",inline:"nearest"});
}

import { artStyle } from "./render/appearance.js";
import { COLOR_PALETTE, composeVisual, effectiveGenes, gene, type GameConfig, type VisualDef } from "@gameque/shared";
import { stickmanSvg } from "./render/svg.js";
import { SPECIMENS } from "./specimens.js";

/** Nhóm mẫu cố định để duyệt tỉ lệ và chỗ ghép, tránh đánh giá bằng một đàn ngẫu nhiên. */
export function createSpeciesGallery(cfg: GameConfig, visuals: Map<string, VisualDef>, close: () => void): HTMLElement {
  const gallery = document.createElement("section");
  gallery.className = "gallery";
  gallery.setAttribute("aria-label", "Sổ loài");
  gallery.hidden = true;
  const header = document.createElement("header");
  header.innerHTML = `<div><div class="eyebrow">GAMEQUE · SỔ LOÀI</div><h1>Những hình hài tiến hóa</h1><p>Đôi cánh, lớp da và bộ xương kể câu chuyện của mỗi loài.</p></div>`;
  const button = document.createElement("button");
  button.textContent = "Về lãnh thổ";
  button.addEventListener("click", close);
  const lab=document.createElement("a");
  lab.href="?thu-loai"; lab.textContent="Thử loài ↗";
  header.append(lab,button);
  gallery.append(header);
  const filters = document.createElement("nav"); filters.className = "gallery-filters"; filters.setAttribute("aria-label", "Nhóm sinh vật");
  gallery.append(filters);
  const grid = document.createElement("div");
  grid.className = "specimens";
  for (const [n, {name, codes:added, equip = [], group}] of SPECIMENS.entries()) {
    const codes = ["HT001", "CB001", "CB002", "CB003", ...added];
    const effective = effectiveGenes(cfg, codes.map((code) => ({ code, tier: 1, hidden: false })));
    const composed = composeVisual(effective.map((g) => ({ code: g.code, rarity: gene(cfg, g.code).rarity })), visuals, [4, 100, 100, 0], equip);
    const color = effective.find((g) => COLOR_PALETTE[g.code]);
    const card = document.createElement("article");
    card.className = "specimen";
    card.dataset.group = group;
    card.innerHTML = `<div class="specimen-number">${String(n + 1).padStart(2, "0")}</div>` +
      stickmanSvg(composed, { palette: { line: COLOR_PALETTE[color?.code ?? "NH001"]! }, seed:n+17,speciesId:n+1,size: 280, portrait: true, style: artStyle(), detail:"high", mood:"happy", id: `specimen-${n}` });
    card.querySelector("svg")!.setAttribute("aria-label", name);
    const title = document.createElement("h2"); title.textContent = name;
    const note = document.createElement("p"); note.textContent = added.filter((c) => !COLOR_PALETTE[c]).map((c) => gene(cfg, c).name.replace("Dáng ", "")).join(" · ");
    card.append(title, note);
    grid.append(card);
  }
  for (const group of ["Tất cả", "Cánh", "Thú và rồng", "Dáng lạ"]) {
    const filter = document.createElement("button"); filter.textContent = group; filter.setAttribute("aria-pressed", String(group === "Tất cả"));
    filter.addEventListener("click", () => {
      for (const b of filters.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === filter));
      for (const card of grid.querySelectorAll<HTMLElement>(".specimen")) card.hidden = group !== "Tất cả" && card.dataset.group !== group;
    });
    filters.append(filter);
  }
  gallery.append(grid);
  return gallery;
}

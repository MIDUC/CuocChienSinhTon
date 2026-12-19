import { Application } from "pixi.js";
import { Rng, buildConfig, hasHands, type GeneDef, type SimConfig, type StatDef, type VisualDef } from "@gameque/shared";
import statsJson from "../../../config/stats.json";
import genesJson from "../../../config/genes.json";
import simJson from "../../../config/sim.json";
import visualsJson from "../../../config/visuals.json";
import { PopulationRenderer, type RenderIndividual } from "./render/population.js";
import { FIELD_WIDTH } from "@gameque/shared";
import type { BattlePacket } from "./battle/stream.js";
import type { BattleReply, BattleRequest } from "./battle/protocol.js";
import { createSpeciesGallery } from "./species-gallery.js";
import { SPECIMENS } from "./specimens.js";
import "./style.css";

const config = buildConfig(statsJson as StatDef[], genesJson as unknown as GeneDef[], simJson as SimConfig);
const visuals = new Map((visualsJson as VisualDef[]).map((v) => [v.code, v]));
const app = new Application();
await app.init({ resizeTo: window, background: "#c9d5b1", antialias: true, resolution: Math.min(devicePixelRatio, 2), autoDensity: true });
document.body.appendChild(app.canvas);
const population = new PopulationRenderer(app, config, visuals);
app.stage.addChild(population.stage);

const panel = document.createElement("section");
panel.className = "panel";
panel.innerHTML = `<div class="eyebrow">GAMEQUE · KHU THỬ ĐÀN LỚN</div>
  <h1>Lãnh thổ muôn loài</h1><p>Thu nhỏ để xem đàn, phóng to để xem gene từng con.</p>
  <div class="controls"><label>Số cá thể <select id="count"><option value="1000">1.000</option><option value="5000" selected>5.000</option><option value="10000">10.000</option><option value="20000">20.000</option></select></label>
  <button id="fit">Xem cả đàn</button><button id="near">Xem gần</button><button id="battle">Đánh thử</button><button id="gallery">Sổ loài</button></div>
  <output id="stats" aria-live="polite"></output><output id="battle-state" aria-live="polite"></output><div class="hint">Kéo để di chuyển · Lăn chuột để phóng to<br>Đàn và trận đánh minh họa theo seed, chưa nối máy chủ.</div>`;
document.body.appendChild(panel);
const output = panel.querySelector<HTMLOutputElement>("#stats")!;
const select = panel.querySelector<HTMLSelectElement>("#count")!;
const battleOutput = panel.querySelector<HTMLOutputElement>("#battle-state")!;
const battleButton = panel.querySelector<HTMLButtonElement>("#battle")!;
let units: RenderIndividual[] = [];
let worker: Worker | undefined;
const casualties=new Set<number>();
let packet: BattlePacket | undefined;
let displayAt = 0;
const gallery = createSpeciesGallery(config, visuals, () => { gallery.hidden = true; });
document.body.appendChild(gallery);
panel.querySelector("#gallery")!.addEventListener("click", () => { stopBattle(); gallery.hidden = false; });
let worldWidth = 0, worldHeight = 0;
let zoom = 1, centerX = 0, centerY = 0;

function makePopulation(count: number): RenderIndividual[] {
  const rng = new Rng(42);
  const columns = Math.ceil(Math.sqrt(count * 1.5));
  worldWidth = columns * 52;
  worldHeight = Math.ceil(count / columns) * 44;
  // Mẫu giải phẫu nhất quán: mỗi mẫu một thân dưới, một đầu, bộ phận đúng vị trí.
  const profiles = SPECIMENS.map((s) => s.codes);
  return Array.from({ length: count }, (_, n) => {
    const profile = profiles[rng.int(profiles.length)]!;
    const codes = ["HT001", "CB001", "CB002", "CB003", ...profile];
    const variant = rng.int(4);
    return {
      id: n + 1, x: (n % columns) * 52 + rng.range(-6, 6), y: Math.floor(n / columns) * 44 + rng.range(-5, 5),
      genes: codes.map((code) => ({ code, tier: 1, hidden: false })),
      equip: n % 5 === 0 && hasHands(codes, profile[0]!) ? [rng.pick(["TB002", "TB003", "TB004"])] : [],
      look: Int16Array.from([variant * 2, 98 + variant * 2, 96 + variant * 2, variant * 3 - 4]),
    };
  });
}
function updateView(): void {
  population.setView({ x: centerX - app.screen.width / zoom / 2, y: centerY - app.screen.height / zoom / 2,
    width: app.screen.width / zoom, height: app.screen.height / zoom }, zoom);
}
function fit(): void {
  centerX = worldWidth / 2;
  centerY = worldHeight / 2;
  zoom = Math.max(0.08, Math.min(1, app.screen.width / (worldWidth + 250), app.screen.height / (worldHeight + 300)));
  updateView();
}
function reset(): void {
  stopBattle();
  units = makePopulation(Number(select.value));
  population.setPopulation(units);
  battleOutput.textContent = "";
  fit();
}
function stopBattle(): void {
  worker?.terminate();
  worker = undefined;
  packet = undefined;
  population.setAction("rest");
  battleButton.textContent = "Đánh thử";
}
battleButton.addEventListener("click", () => {
  if (worker) { stopBattle(); battleOutput.textContent = "Đã dừng trận thử."; return; }
  population.setPopulation(units);
  casualties.clear();
  population.setAction("fight");
  const current = worker = new Worker(new URL("./battle/worker.ts", import.meta.url), { type: "module" });
  battleButton.textContent = "Dừng trận";
  battleOutput.textContent = "Đang chuẩn bị trận đánh…";
  displayAt = 0;
  current.onmessage = ({ data }: MessageEvent<BattleReply>) => {
    if (worker !== current) return;
    if (data.type === "error") { stopBattle(); battleOutput.textContent = `Lỗi trận thử: ${data.message}`; return; }
    packet = data.packet;
  };
  current.onerror = () => { if (worker === current) { stopBattle(); battleOutput.textContent = "Không khởi động được bộ tính chiến đấu."; } };
  current.postMessage({ type: "demo", seed: 42, units: units.map(({ id, genes, equip }) => ({ id, genes, equip })) } satisfies BattleRequest);
});
select.addEventListener("change", reset);
panel.querySelector("#fit")!.addEventListener("click", fit);
panel.querySelector("#near")!.addEventListener("click", () => { zoom = 2.5; updateView(); });
app.canvas.addEventListener("wheel", (event) => {
  event.preventDefault();
  const sx = event.offsetX - app.screen.width / 2, sy = event.offsetY - app.screen.height / 2;
  const next = Math.max(0.08, Math.min(5, zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15)));
  centerX += sx / zoom - sx / next;
  centerY += sy / zoom - sy / next;
  zoom = next;
  updateView();
}, { passive: false });
let drag: { id: number; x: number; y: number } | undefined;
app.canvas.addEventListener("pointerdown", (e) => { drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; app.canvas.setPointerCapture(e.pointerId); });
app.canvas.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  centerX -= (e.clientX - drag.x) / zoom;
  centerY -= (e.clientY - drag.y) / zoom;
  drag.x = e.clientX; drag.y = e.clientY;
  updateView();
});
const endDrag = () => { drag = undefined; };
app.canvas.addEventListener("pointerup", endDrag);
app.canvas.addEventListener("pointercancel", endDrag);
app.canvas.addEventListener("lostpointercapture", endDrag);
window.addEventListener("resize", updateView);
app.ticker.add((tick) => {
  const now = performance.now();
  if (packet && now >= displayAt) {
    const next = packet;
    packet = undefined;
    const dead: number[] = [];
    for (let i = 0; i < next.changes.length; i += 2) if (next.changes[i + 1] === 0) dead.push(units[next.changes[i]!]!.id);
    for(const id of dead)casualties.add(id);
    if(next.positions.length){
      const rows=Math.ceil(Math.sqrt(units.length));
      for(let i=0;i<units.length;i++){
        units[i]!.faceLeft=i>=units.length/2;
        units[i]!.x=worldWidth*(next.positions[i]!/FIELD_WIDTH*0.8+0.2*Math.floor(i/rows)/rows);
        units[i]!.y=worldHeight*((i%rows)/rows);
      }
      population.setPopulation(units.filter(u=>!casualties.has(u.id)));
    }
    const flashes: RenderIndividual[] = [];
    for (let i = 0; i < next.effects.length; i += 3) flashes.push(units[next.effects[i + 1]!]!);
    population.flash(flashes);
    battleOutput.textContent = next.done
      ? `Kết thúc · ${next.winner == null ? "Hòa" : `Phe ${next.winner + 1} thắng`} · còn ${next.remaining[0]} / ${next.remaining[1]}`
      : `Lượt ${next.turn} · Phe 1: ${next.remaining[0]} · Phe 2: ${next.remaining[1]}`;
    if (next.done) stopBattle();
    else worker?.postMessage({ type: "next" } satisfies BattleRequest);
    displayAt = now + 350;
  }
  population.animate(tick.deltaMS);
  population.render();
  if (output.textContent !== population.stats) output.textContent = population.stats;
});
window.addEventListener("pagehide", () => { worker?.terminate(); population.destroy(); app.destroy(true); }, { once: true });
reset();
gallery.hidden = false;

import { HERBS } from "../../../server/src/clan/adventure.js";
import {loadScenes} from "./motion.js";
import {loadSpirit} from "./spirit.js";
import { rehearsal } from "./battleFx.js";
import { MONSTERS, roleText } from "../../../server/src/clan/monsters.js";
import { traitTags, toggleTrait } from "./traitTags.js";
import { loadMonsters, monsterIcon } from "./monsterArt.js";
import { summonMenu, monsterBook } from "./summoning.js";
import { gearInfo } from "../../../server/src/clan/gear.js";
import { inventory, drawMenu, festival, spinResult, landTools, itemPrize } from "./adventure.js";
import { ITEMS, MILESTONES } from "../../../server/src/clan/adventure.js";
import { collection } from "./relic.js";
import { essenceReward } from "../../../server/src/clan/relic.js";
import { gearPrize, equipment, armBadge, armouryIcon } from "./equipment.js";
import { icon, good, manual, loadIllustrations } from "./illustrations.js";
import { portrait } from "./portraits.js";
/** Màn hình chơi bộ lạc: bản đồ, thanh tài nguyên và năm bảng Xây, Dân, Tu luyện, Quay, Sổ. */
import "@fontsource/dancing-script/700.css";
import "./clan.css";
import type { ActionResult, ClanAction } from "../../../server/src/clan/actions.js";
import type { MarketAction } from "../../../server/src/clan/market-service.js";
import type { MarketView } from "../../../server/src/clan/market.js";
import { TRAITS, ARTS, SKILL_NAMES, FURNACES, PILLS, SPIRIT_STONE, ART_GRADES, ART_KINDS, B, BUILDINGS, EFFECTS, GOODS, GRADES, HERO_GRADES, HOMES, PATHS, REALMS, RICE, STONE, TERRAINS, TIER_NAMES, VOCATIONS, WOOD, isHome, isOpen, vocationOf, type BuildingRow } from "../../../server/src/clan/catalog.js";
import { cellFacing, cellGrade, cellId, cellLevel, costOf, fits } from "../../../server/src/clan/land.js";
import { hallPct, isHall } from "../../../server/src/clan/hall.js";
import type { Seat, StageResult } from "../../../server/src/clan/army.js";
import { ROWS } from "../../../server/src/clan/battle.js";
import { chapterRow, chapterOf, foePower, foesOf, isBoss, isTierBoss, rewardOf, stageName, teamMaxOf } from "../../../server/src/clan/stages.js";
import type { ClanView, PeopleQuery } from "../../../server/src/clan/play.js";
import * as R from "../../../server/src/clan/rules.js";
import { ApiError, api, apiBase, native, setApiServer, signOut } from "../api.js";
import { odds, watch, type Show } from "./fight.js";
import { JOB_KEYS, balance, type JobKey } from "./layout.js";
import { ClanMap } from "./map.js";
import type { PeopleView, PersonView, Source } from "./source.js";

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const num = (n: number) => Math.round(n).toLocaleString("vi-VN");
/** Lực chiến gọn: từ 100.000 trở lên ghi theo vạn (10.000), như 10 vạn, 12,5 vạn. */
export const power = (n: number) => n >= 100000 ? `${(Math.floor(n / 1000) / 10).toLocaleString("vi-VN")} vạn` : num(n);
/** Số trên thanh đầu trang, gọn lại khi lớn. */
const brief = (n: number) => n < 10000 ? num(n) : n < 1e6 ? `${Math.floor(n / 1000)}k` : `${(Math.floor(n / 1e5) / 10).toLocaleString("vi-VN")}tr`;
const signed = (n: number) => `<span class="${n < 0 ? "bad" : "good"}">${n > 0 ? "+" : ""}${num(n)}</span>`;
const JOBS: Record<JobKey, string> = { farm: "Làm ruộng", gather: "Khai thác", build: "Xây dựng", guard: "Canh gác" };
/** Các tab của túi đồ và nhóm món thuộc từng tab. Nhóm chưa có tên ở đây rơi vào tab cuối. */
const BAG_TABS: readonly (readonly [string, readonly string[]])[] = [
  ["Công trình", ["Thẻ công trình", "Vườn thuốc", "Đất đai"]],
  ["Tài nguyên", ["Tài nguyên", "Tiền tệ", "Dược thảo", "Đan dược"]],
  ["Công pháp", ["Công pháp"]],
  ["Trang bị", ["Trang bị", "Bảo vật"]],
  ["Đặc biệt", ["Chìa khóa", "Quay", "Rương", "Thời gian", "Thẻ thể chất"]],
];
let bagTab = 0;
const TABS = { build: "Xây", people: "Dân", cult: "Tu luyện", war: "Đánh", pull: "Quay", bag:"Túi đồ", book: "Thành tựu" } as const;
type Tab = keyof typeof TABS;
type Row = PeopleView["people"][number];
const PAGE = 24;
/** Việc cần làm mở bảng nào. */
const TODO_TAB: Record<string, Tab> = { food: "build", homes: "build", build: "build", paths: "cult", site: "build", proposal: "cult", ask: "cult", break: "cult", seclude: "cult", brew: "cult", pill: "cult", realm: "cult", stage: "war", chest: "pull", pull: "pull", reward: "book" };

const root = document.createElement("div"); root.className = "tribe";
const $ = <T extends HTMLElement = HTMLElement>(q: string) => root.querySelector<T>(q)!;

/** Một dòng nói công trình làm gì. */
function does(b: BuildingRow): string {
  const homes = HOMES.get(b.id), names = (list: number[]) => list.map((g) => GOODS[g]!.name.toLowerCase()).join(" và ");
  if (homes) return `Chỗ ở cho ${homes} gia đình`;
  const out: string[] = [];
  if (FURNACES.has(b.id)) { const x = PILLS.filter((p) => p.at === b.id); return [`Luyện ${x.map((p) => p.name).join(", ")}`, "Cần một đan sư đã tu luyện"].join(". "); }
  if (b.makes !== undefined) out.push(b.needs ? `Dùng ${names(b.needs)}, làm ra ${names([b.makes])}` : `Làm ra ${names([b.makes])}`); else if (b.needs) out.push(`Bán ${names(b.needs)} lấy bạc`); else if (b.silver) out.push("Kiếm bạc");
  if (isHall(b)) out.push(`Chỗ tu: người vào tu nhanh thêm ${R.HALL_PCT.map((x) => x + "%").join(", ")} ở cấp 1–${R.HALL_PCT.length}; cấp nào được bấy nhiêu người, vào tu là bế quan`);
  else if (b.effect === "dot_pha") out.push(`Tỉ lệ đột phá +${R.MAX_BONUS.dot_pha}% khi đủ chỗ cho mọi người tu hệ này (cấp 1–5 phục vụ ${R.SERVE.map((n) => Math.floor(n / R.TU_SERVE_DIV)).join(", ")} người)`);
  else if (!(b.makes !== undefined && (b.effect === "san_luong" || b.effect === "che_bien"))) out.push(EFFECTS[b.effect]);
  if (Array.isArray(b.path)) out.push(`hệ ${b.path.map((p) => PATHS[p]).join(", ")}`);
  return out.join(" · ");
}
const siteText = (b: BuildingRow) => b.site ? `Xây trên ${TERRAINS[b.site - 1]!.toLowerCase()}` : "Xây ở ô nào cũng được";
const grade = (g: number) => `<i class="grade g${g}">${GRADES[g]}</i>`;

export async function play(src: Source): Promise<void> {
  document.body.append(root); document.getElementById("boot")?.remove();
  let v: ClanView, map: ClanMap, testTools = false, busy = false, tab: Tab | undefined, picked = -1, seenYear = -1, timer = 0, toastTimer = 0;
  let brush: { id: number; grade: number; facing: number } | undefined, moving = -1, wrecking = false, shown = PAGE, filter = { text: "", group: "", terrain: "" };
  let people: PeopleQuery = { filter: "all", sort: "id", voc: 0, page: 0 }, after: (() => void) | undefined;

  function toast(text: string) { const t = root.querySelector<HTMLElement>(".toast"); if (!t) return; t.textContent = text; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => t.classList.remove("on"), 3600); }
  async function run<T>(work: () => Promise<T>, use: (x: T) => void): Promise<boolean> {
    if (busy) return false;
    busy = true; root.classList.add("busy");
    try { use(await work()); return true; }
    catch (e) { if (e instanceof ApiError && e.status === 401) location.reload(); toast(e instanceof Error ? e.message : String(e)); return false; }
    finally { busy = false; root.classList.remove("busy"); }
  }
  const reload = (work: () => Promise<ClanView>) => run(work, update);
  /** Gửi một thao tác; `done` là câu báo khi xong hoặc việc làm tiếp với kết quả. */
  const act = (a: ClanAction, done?: string | ((r: ActionResult | null) => void)) => run(() => src.act(a), (r) => { update(r.clan); if (typeof done === "string") toast(done); else done?.(r.result); });
  const on = (el: ParentNode, q: string, f: (x: HTMLElement) => void) => el.querySelectorAll<HTMLElement>(q).forEach((x) => { x.onclick = () => f(x); });

  // ── Vào game ──
  function login() {
    root.innerHTML = `<main class="gate"><form><h1>Bộ lạc tu tiên</h1><p>Dẫn dắt một thôn trại hai mươi người thành Tiên triều năm nghìn dân.</p>
      <label>Tên đăng nhập<input name="username" autocomplete="username" pattern="[A-Za-z0-9_]{3,24}" minlength="3" maxlength="24" required></label>
      <label>Mật khẩu<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="128" required></label>
      ${native ? `<label>Máy chủ game<input name="server" type="url" placeholder="https://game.example.com" value="${esc(apiBase())}" required></label>` : ""}
      <p class="error" role="alert"></p><button class="main">Đăng nhập</button><button type="button" id="mode">Tạo tài khoản mới</button><a href="?choi-thu">Chơi thử không cần tài khoản</a></form></main>`;
    let fresh = false;
    $("#mode").onclick = () => { fresh = !fresh; $(".main").textContent = fresh ? "Tạo tài khoản" : "Đăng nhập"; $("#mode").textContent = fresh ? "Đã có tài khoản" : "Tạo tài khoản mới"; $<HTMLInputElement>("[name=password]").autocomplete = fresh ? "new-password" : "current-password"; };
    $<HTMLFormElement>("form").onsubmit = async (e) => {
      e.preventDefault(); const d = new FormData(e.target as HTMLFormElement), b = $<HTMLButtonElement>(".main"); b.disabled = true; $(".error").textContent = "";
      try {
        if (native) { const url = new URL(String(d.get("server"))); if (url.protocol !== "https:" && !["localhost", "127.0.0.1", "10.0.2.2"].includes(url.hostname)) throw new Error("Máy chủ cần dùng HTTPS."); setApiServer(url.origin); }
        await api(fresh ? "/auth/register" : "/auth/login", { username: d.get("username"), password: d.get("password"), name: fresh ? d.get("username") : undefined }); await enter();
      } catch (err) { $(".error").textContent = err instanceof Error ? err.message : String(err); b.disabled = false; }
    };
  }
  function found() {
    root.innerHTML = `<main class="gate"><form><h1>Lập bộ lạc</h1><p>Năm gia đình và mười đứa trẻ theo bạn đến vùng đất mới. Trong đó có hai đứa mang linh căn.</p><label>Tên bộ lạc<input id="tribe-name" name="name" minlength="2" maxlength="40" value="Thanh Vân" required></label><p class="error" role="alert"></p><button class="main">Dựng trại</button>${src.trial ? "<small>Bản chơi thử lưu ngay trong trình duyệt này.</small>" : ""}</form></main>`;
    $<HTMLFormElement>("form").onsubmit = async (e) => { e.preventDefault(); try { await start(await src.create($<HTMLInputElement>("#tribe-name").value.trim())); tab = "cult"; panel(); } catch (err) { $(".error").textContent = err instanceof Error ? err.message : String(err); } };
  }
  /** Màn chờ khi vào game: tải bộ lạc rồi tải các bảng hình, có thanh tiến độ. */
  function loading(text: string, done = 0, all = 1) {
    let el = root.querySelector<HTMLElement>(".loading");
    if (!el) { root.innerHTML = `<div class="loading" role="status"><div class="ring" aria-hidden="true"></div><b></b><i><u></u></i><small>Lần đầu vào sẽ lâu hơn vì phải tải hình, lần sau nhanh hơn.</small></div>`; el = root.querySelector<HTMLElement>(".loading")!; }
    el.querySelector("b")!.textContent = text; el.querySelector<HTMLElement>("u")!.style.width = `${Math.round((100 * done) / all)}%`;
  }
  const secTab: Record<string, number> = {};
  async function enter() { loading("Đang mở bộ lạc…", 1, 6); const r = await src.load(); testTools = r.testTools; if (r.clan) await start(r.clan); else found(); }

  async function start(first: ClanView) {
    v = first;
    const jobs = [loadSpirit(), loadScenes(), loadIllustrations(), loadMonsters().catch(e => console.warn("Thiếu hình quái", e))];
    let ready = 0; loading("Đang tải hình ảnh…", 2, 6);
    await Promise.all(jobs.map(j => j.then(() => loading("Đang tải hình ảnh…", 2 + ++ready, 6))));
    root.innerHTML = `<div class="map"><div class="zoom"><button id="center-village" aria-label="Căn giữa làng" title="Căn giữa làng">⌖</button><button id="out" aria-label="Thu nhỏ">−</button><button id="in" aria-label="Phóng to">+</button></div></div>
      <header><button id="crest" aria-label="Thông tin bộ lạc và cài đặt" title="Thông tin bộ lạc và cài đặt"><span aria-hidden="true"></span></button><h1 class="vh"></h1><div class="res"></div>${testTools ? `<div class="skip"><span>Tua thử</span>${[1, 4, 12].map((n) => `<button data-skip="${n}" title="Tua thử ${n} năm" aria-label="Tua thử ${n} năm">⏩${n}</button>`).join("")}</div>` : ""}<button id="year" aria-label="Năm"><small>Năm</small><b></b></button></header>
      <div class="quick"><button id="events" aria-label="Sự kiện" title="Sự kiện">${icon(11, "adventure")}<i hidden></i></button><button id="news" aria-label="Thông báo" title="Thông báo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zm-2 15a2 2 0 0 0 4 0z" fill="#7a4b16"/></svg><i hidden></i></button></div>
      <section class="goal${innerWidth <= 760 ? " shut" : ""}"></section><nav>${Object.entries(TABS).map(([k, t], i) => `<button data-tab="${k}">${k==="bag"?icon(12,"adventure"):icon(k==="book"?5:i)}${t}</button>`).join("")}</nav>
      <aside hidden><div class="head"><h2></h2><button data-slide="-1" aria-label="Cuộn trái">‹</button><button data-slide="1" aria-label="Cuộn phải">›</button><button id="tips" aria-label="Hiện giải thích" aria-pressed="false">?</button><button id="close" aria-label="Đóng bảng">×</button></div><div class="body"></div></aside>
      <div class="card" hidden></div><div class="bar" hidden></div><dialog></dialog><div class="toast" role="status"></div>`;
    root.classList.add("playing");
    root.onclick=e=>{
      const button=(e.target as Element).closest<HTMLElement>("button[data-trait]");
      if(button)toggleTrait(button);
    };
    map = new ClanMap($(".map"), { encounter:meet, tap, preview, limit: () => brush ? stock(brush.id, brush.grade) : 0, paint: (cells) => void place(cells) }); await map.init();
    Object.assign(window, { __map: map });
    $("#center-village").onclick = () => map.fit();
    $("#in").onclick = () => map.zoomBy(1.35); $("#out").onclick = () => map.zoomBy(1 / 1.35);
    on(root,"[data-slide]",b=>slide(Number(b.dataset.slide)));
    $("#close").onclick = () => { tab = undefined; panel();card(); };
    const tips = (on: boolean) => { root.classList.toggle("hints", on); $("#tips").setAttribute("aria-pressed", String(on)); $("#tips").setAttribute("aria-label", on ? "Ẩn giải thích" : "Hiện giải thích"); };
    tips(localStorage.getItem("gq-hints") === "1");
    $("#tips").onclick = () => { const on = !root.classList.contains("hints"); localStorage.setItem("gq-hints", on ? "1" : "0"); tips(on); };
    $("#crest").onclick = () => info(); $("#year").onclick = () => info();
    on(root, "[data-tab]", (b) => { stop(); tab = tab === b.dataset.tab ? undefined : b.dataset.tab as Tab; panel(); });
    on(root, "[data-skip]", (b) => void reload(() => src.skip(Number(b.dataset.skip))).then((ok) => { if (ok) report(); }));
    $<HTMLDialogElement>("dialog").addEventListener("close", () => { if (v.report && seenYear === v.report.toYear) void reload(() => src.seen(seenYear)); seenYear = -1; const f = after; after = undefined; f?.(); });
    // Hàng ô dưới thanh trên cùng tính vào phần đầu, để mục tiêu, bảng và thông báo nằm dưới nó.
    const fit = () => { const h = $("header").offsetHeight; root.style.setProperty("--head", `${h}px`); root.style.setProperty("--top", `${h + $(".quick").offsetHeight}px`); }; new ResizeObserver(fit).observe($("header")); new ResizeObserver(fit).observe($(".quick"));
    $("#events").onclick = () => events(); $("#news").onclick = () => newsDialog();
    update(v); if ((v.report?.years ?? 0) > 0) report();
    setInterval(tick, 1000);
  }
  /** Ô sự kiện dưới thanh trên cùng: hiện các sự kiện game đang có (giờ là Vượt thiên môn). */
  /** Một dòng nhiệm vụ hoặc cột mốc, có nút nhận thưởng. */
  const questRow = (type: "daily" | "quest") => (x: ClanView["quests"][number], k: number) => x.claimed ? "" : `<div class="man"><span><b>${esc(x.name)}</b><small>${[x.reward.gold && `${good(35)}${x.reward.gold} vàng`, x.reward.pulls && `${icon(4)}${x.reward.pulls} lượt quay`, x.reward.hero !== undefined && `${icon(1)}một ${HERO_GRADES[x.reward.hero]}`, x.reward.cards && `thẻ ${x.reward.cards.map((c) => `<img class="painted" alt="" src="${map.icon(c, 1)}">${BUILDINGS.get(c)!.name}`).join(" và ")}`].filter(Boolean).join(", ")}</small></span><button data-${type}="${k}" class="main"${x.done ? "" : " disabled"}>${x.done ? "Nhận" : "Chưa xong"}</button></div>`;
  function events() {
    const d = show(`<div class="head"><h2>Sự kiện</h2><button data-close aria-label="Đóng">×</button></div><div class="dlg-tabs"><h3 data-tab="Vượt thiên môn">Vượt thiên môn</h3>${v.bag ? festival(v) : "<p>Chưa có sự kiện.</p>"}<h3 data-tab="Nhiệm vụ hôm nay">Nhiệm vụ hôm nay</h3>${v.daily.map(questRow("daily")).join("") || "<p>Đã nhận hết. Sang ngày mới sẽ có tiếp.</p>"}</div>`);
    tabify(d.querySelector<HTMLElement>(".dlg-tabs")!, "Sự kiện", "events");
    const again = (ok: boolean) => { if (ok && d.open) events(); };
    on(d, "[data-festival]", () => void act({ type: "festival" }, "Đã nhận chìa Tử Kim.").then(again));
    on(d, "[data-daily]", (b) => void act({ type: "daily", index: Number(b.dataset.daily) }, "Đã nhận thưởng.").then(again));
  }
  /** Mở hộp thoại với nội dung mới; đang mở thì thay nội dung. */
  function show(html: string): HTMLDialogElement { const d = $<HTMLDialogElement>("dialog"); d.innerHTML = html; on(d, "[data-close]", () => d.close()); if (!d.open) d.showModal(); d.scrollTop = 0; return d; }
  function confirmReset() { const d = show(`<h2>Chơi lại từ đầu?</h2><p>Bộ lạc ${esc(v.name)} ở năm ${v.year} sẽ mất.</p><div class="row"><button id="yes" class="danger">Chơi lại</button><button data-close class="main">Giữ lại</button></div>`); on(d, "#yes", () => { (src as Source & { reset(): void }).reset(); location.reload(); }); }

  const when = () => { const m = Math.max(0, Math.floor((v.nextYearAt - (Date.now() + skew)) / 60000)); return m >= 60 ? `${Math.floor(m / 60)} giờ ${m % 60} phút` : `${m} phút`; };
  /** Bảng thông tin chung của bộ lạc, cài đặt và nút thoát. */
  function info() {
    const g = (k: number) => v.goods[k]!, p = v.population, row = (ic: string, name: string, value: string, note = "", warn = false) => `<div class="${warn ? "warn" : ""}">${ic}<span>${name}<small>${note}</small></span><b>${value}</b></div>`;
    const goods = v.goods.map((x, k) => ({ ...x, k })).filter((x) => x.have > 0 || x.k < 3), h = v.hands;
    const set = (id: string, name: string, note: string, checked: boolean) => `<label class="switch"><input type="checkbox" id="${id}"${checked ? " checked" : ""}><span>${name}<small>${note}</small></span></label>`;
    const d = show(`<div class="head"><span class="crest big" aria-hidden="true">${esc(v.name.trim().charAt(0).toUpperCase())}</span><div><h2>${esc(v.name)}</h2><small>${esc(v.tier.name)} · Năm ${v.year}</small></div><button data-close aria-label="Đóng">×</button></div>
      <div class="dlg-tabs"><h3 data-tab="Tổng quan">Tổng quan</h3><p>Năm mới sau <b id="info-when">${when()}</b>.</p>
      <div class="stats">${row(icon(1), "Dân", num(p.total), `${p.families}/${p.homes} nhà có gia đình`, p.families >= p.homes)}${row(good(RICE), "Lúa", num(g(RICE).have), `ăn ${num(v.foodPerYear)} mỗi năm`, g(RICE).have < v.foodPerYear)}${row(good(WOOD), "Gỗ", num(g(WOOD).have), `kho chứa ${num(g(WOOD).cap)}`)}${row(good(STONE), "Đá", num(g(STONE).have), `kho chứa ${num(g(STONE).cap)}`)}${row(good(34), "Bạc", num(v.money.silver), `dân tâm ${v.morale}%`, v.morale < 40)}${row(good(35), "Vàng", num(v.money.gold), v.gacha.free ? `${v.gacha.free} lượt quay miễn phí` : `đủ quay ${Math.floor(v.money.gold / v.gacha.cost)} lượt`)}</div>
      <h3>Chia nghề</h3><p>${num(h.all)} người đang tuổi lao động. Khả năng bị cướp mỗi năm: ${v.raidPct}%.</p>${set("auto", "Quản sự tự chia nghề", "Lo đủ ăn trước, luôn giữ người canh gác.", v.autoJobs)}${JOB_KEYS.map((k) => `<label class="job"><span>${JOBS[k]}</span><output id="o-${k}"></output><input type="range" min="0" max="100" id="j-${k}"></label>`).join("")}
      <h3 data-tab="Buôn bán">Chợ đen</h3><p>Mua bán với bộ lạc khác, giá tốt hơn cửa hàng chung.</p><button id="market" class="wide">Vào chợ đen</button><h3 data-join>${icon(27)} Hàng hóa</h3><p>Cửa hàng chung bán gấp đôi giá gốc và mua lại bằng một phần năm.</p>${goods.map((x) => `<button class="line" data-good="${x.k}">${good(x.k)}<span>${GOODS[x.k]!.name}<small>Kho chứa ${num(x.cap)}</small></span><em>${num(x.have)}</em></button>`).join("")}
      <h3>Cài đặt</h3>${set("doors", "Nhận người ngoài đến ở", "Mỗi ngày thật có khoảng 6 người tìm đến khi còn nhà.", v.settings.doors)}${set("autoRice", "Tự mua lúa khi thiếu ăn", "Mua ở cửa hàng chung bằng bạc.", v.settings.autoRice)}${set("autoStone", "Tự mua linh thạch cho người bế quan", `1 linh thạch giá ${v.stoneSilver} bạc.`, v.settings.autoStone)}${set("hintsOn", "Hiện giải thích trong các bảng", "Giống nút ? ở đầu mỗi bảng.", root.classList.contains("hints"))}</div>
      <div class="row"><button id="leave" class="danger">${src.trial ? "Chơi lại" : "Thoát"}</button><button data-close class="main">Đóng</button></div>`);
    d.classList.add("info"); tabify(d.querySelector<HTMLElement>(".dlg-tabs")!, "Tổng quan", "info");
    jobs = v.jobs ?? { farm: 0, gather: 0, build: 0, guard: 0 }; if (!v.jobs) { let left = 100; for (const k of ["farm", "gather", "build"] as const) { jobs[k] = Math.floor((h[k] * 100) / Math.max(1, h.all)); left -= jobs[k]; } jobs.guard = left; }
    on(d, "#market", () => void openMarket()); on(d, "[data-good]", (b) => trade(Number(b.dataset.good)));
    const showJobs = () => { for (const k of JOB_KEYS) { $<HTMLInputElement>("#j-" + k).value = String(jobs![k]); $("#o-" + k).textContent = `${jobs![k]}% · ${num(Math.floor((h.all * jobs![k]) / 100))} người`; } }, base = jobs; showJobs();
    for (const k of JOB_KEYS) { const el = $<HTMLInputElement>("#j-" + k); el.oninput = () => { held = k; jobs = balance(base, k, Number(el.value)); $<HTMLInputElement>("#auto").checked = false; showJobs(); }; el.onchange = () => { held = ""; void act({ type: "jobs", jobs: jobs! }, "Đã chia lại nghề."); }; }
    $<HTMLInputElement>("#auto").onchange = (e) => void act({ type: "jobs", jobs: (e.target as HTMLInputElement).checked ? null : base });
    for (const key of ["doors", "autoRice", "autoStone"] as const) d.querySelector<HTMLInputElement>(`#${key}`)!.onchange = (e) => void act({ type: "settings", [key]: (e.target as HTMLInputElement).checked });
    d.querySelector<HTMLInputElement>("#hintsOn")!.onchange = () => $("#tips").click();
    on(d, "#leave", () => src.trial ? confirmReset() : void signOut().then(() => location.reload()));
  }

  let skew = 0;
  function tick() {
    const left = v.nextYearAt - (Date.now() + skew), el = $("#year");
    const text = `${v.tier.name} · Năm ${v.year} · năm mới sau ${when()}`; if (el.title !== text) { el.title = text; el.setAttribute("aria-label", text); el.querySelector("b")!.textContent = String(v.year); }
    const iw = document.getElementById("info-when"); if (iw && iw.textContent !== when()) iw.textContent = when();
    if (left < -1000 && !timer && !document.hidden) timer = window.setTimeout(() => { timer = 0; }, 30000), void reload(async () => (await src.load()).clan ?? v);
  }
  function update(next: ClanView) {
    const tierUp = v.name === next.name && next.tier.index > v.tier.index;
    v = next; skew = v.now - Date.now();
    $("header h1").textContent = v.name; $("#crest span").textContent = v.name.trim().charAt(0).toUpperCase();
    const chip = (label: string, value: string, extra = "", warn = false) => `<div class="${warn ? "warn" : ""}" role="button" tabindex="0" title="${label}" aria-label="${label} ${value}" data-chip="${label}"><span>${label === "Dân" ? icon(1) : good(label === "Bạc" ? 34 : label === "Vàng" ? 35 : GOODS.findIndex(g => g.name === label))}<i class="lbl">${label}</i></span><b>${value}</b><small>${extra}</small></div>`, g = (k: number) => v.goods[k]!, p = v.population;
    $(".res").innerHTML = chip("Dân", brief(p.total), `${p.families}/${p.homes} nhà`, p.families >= p.homes) + chip("Lúa", brief(g(RICE).have), `ăn ${brief(v.foodPerYear)}<em> mỗi năm</em>`, g(RICE).have < v.foodPerYear) + chip("Gỗ", brief(g(WOOD).have), `<em>kho </em>${brief(g(WOOD).cap)}`) + chip("Đá", brief(g(STONE).have), `<em>kho </em>${brief(g(STONE).cap)}`) + chip("Bạc", brief(v.money.silver), `<em>dân tâm </em>${v.morale}%`, v.morale < 40) + chip("Vàng", brief(v.money.gold), `${v.gacha.free ? `${v.gacha.free} lượt miễn phí` : `<em>quay </em>${Math.floor(v.money.gold / v.gacha.cost)} lượt`}`);
    keepNews(); dot();
    const ev = v.bag && MILESTONES[v.bag.event]; $<HTMLElement>("#events i").hidden = !((ev && v.bag.stage >= ev) || v.daily.some((q) => q.done && !q.claimed));
    on($(".res"), "[data-chip]", (el) => toast(`${el.dataset.chip}: ${el.querySelector("b")!.textContent} · ${el.querySelector("small")!.textContent}`));
    const n = v.next, item = (ok: boolean, text: string) => `<li class="${ok ? "ok" : ""}">${text}</li>`;
    $(".goal").innerHTML = (n ? `<button class="goalhead" aria-expanded="${$(".goal").classList.contains("shut") ? "false" : "true"}"><b>Lên ${esc(n.name)}</b><em>${[p.total >= n.population, n.realmHave >= n.realmNeed, g(WOOD).have >= n.wood, g(STONE).have >= n.stone, n.trial].filter(Boolean).length}/5</em></button><ul>${item(p.total >= n.population, `${num(p.total)}/${num(n.population)} dân`)}${item(n.realmHave >= n.realmNeed, `${n.realmHave}/${n.realmNeed} ${esc(n.realm)}`)}${item(g(WOOD).have >= n.wood, `${num(n.wood)} gỗ`)}${item(g(STONE).have >= n.stone, `${num(n.stone)} đá`)}${item(n.trial, "thắng ải thăng cấp")}</ul>` : `<b>Tiên triều đã thành</b>`)
      + (v.todo.length ? `<div class="todo">${v.todo.slice(0, 4).map((t, k) => `<button data-todo="${k}">${esc(t.text)}</button>`).join("")}</div>` : "");
    on($(".goal"), ".goalhead", (b) => { const box = $(".goal"); box.classList.toggle("shut"); b.setAttribute("aria-expanded", String(!box.classList.contains("shut"))); });
    on($(".goal"), "[data-todo]", (b) => { const t = v.todo[Number(b.dataset.todo)]!; stop(); if ((t.code === "break" || t.code === "pill") && t.id) return void openPerson(t.id); tab = TODO_TAB[t.code] ?? "book"; panel(); });
    if (tab !== "build" && picked >= 0 && !v.land.cells[picked] && !queued(picked)) hideCard();
    if (brush && !stock(brush.id, brush.grade)) stop();
    const small = innerWidth <= 760; map.inset = { top: $("header").offsetHeight + (small ? 80 : 0), right: small || !tab ? 0 : 380, bottom: 96 };
    map.setState(v, v.year % 4); panel(); card(); bar(); tick();
    if (tierUp) toast(`Bộ lạc đã lên ${v.tier.name}! Nhận ${R.TIER_LAND_CARDS} thẻ mở đất trong túi đồ và mở thêm công trình mới.`);
  }

  // ── Bản đồ: đặt, xem, dời, dỡ ──
  const queued = (cell: number) => v.queue.find((q) => q.cell === cell), stock = (id: number, g: number) => v.cards.find((c) => c.id === id && c.grade === g)?.count ?? 0;
  const terrain = (cell: number) => v.land.parcels[Math.floor(cell / 100)]!.terrain[cell % 100]!;
  /** Ô đặt được công trình này: trống, đúng địa hình; riêng chung cư đè được lên nhà thường. */
  const can = (b: BuildingRow) => (k: number) => { const c = v.land.cells[k]; return !v.land.plots?.[k] && !queued(k) && fits(b, terrain(k)) && (!c || (b.id === B.apartment && cellId(c) !== B.apartment && isHome(BUILDINGS.get(cellId(c))!))); };
  let expanding=false;
  function expandMode(){
    if(!v.land.lots)return toast("Cần khởi động lại máy chủ để mở đất.");
    stop();tab=undefined;panel();expanding=true;map.startExpand();bar();
  }
  function expansionBar(el:HTMLElement){
    el.hidden=false;root.classList.add("placing");
    el.innerHTML='<div><b>Mở đất 5 × 5</b><small>Kéo mảnh vàng hoặc chạm một dấu + bên cạnh làng.</small></div><button id="abort-lot">Hủy</button><button id="buy-lot" class="main">Mở · 1 thẻ</button>';
    on(el,"#abort-lot",()=>{stop();map.fit();});
    on(el,"#buy-lot",()=>{
      const edge=map.selected;
      if(!edge)return toast("Chọn mảnh liền cạnh làng.");
      const [x,y]=edge;
      void act({type:"expand",x,y},"Đã mở thêm 25 ô đất.").then(ok=>{if(ok){stop();map.fit();}});
    });
  }
  function stop() { expanding=false; brush = undefined; moving = -1; hideCard(); map.setMode("tap"); bar(); }
  function hideCard() { picked = -1; wrecking = false; $(".card").hidden = true; }
  function tap(cell: number) {
    if (moving >= 0) { const from = moving; if (cell >= 0 && cell !== from) void act({ type: "move", from, to: cell }, "Đã dời công trình.").then((ok) => { if (ok) stop(); }); return; }
    if (brush) { if (cell >= 0) toast(v.land.cells[cell] || queued(cell) ? "Ô này đã có công trình." : `${siteText(BUILDINGS.get(brush.id)!)}. Chọn ô sáng.`); return; }
    hideCard(); picked = cell; map.setMode("tap", cell);
    if(tab){tab=undefined;panel();}
    card();
  }
  function choose(id: number, g: number) {
    const b = BUILDINGS.get(id)!, at = picked >= 0 && can(b)(picked) ? picked : -1; hideCard();tab=undefined;panel(); brush = { id, grade: g, facing: 0 }; map.setMode("place", id, can(b)); bar();
    if (at >= 0) void place([at]);
  }
  const price = (b: BuildingRow, level: number) => { const c = costOf(b, level); if(!c.wood&&!c.stone)return "Miễn vật liệu"; return `${num(c.wood)} gỗ${c.stone ? `, ${num(c.stone)} đá` : ""}${level > 1 ? `, ${num(c.work)} công` : ""}`; };
  async function place(cells: number[]) {
    if (!brush) return; const { id, grade: g } = brush, n = Math.min(cells.length, stock(id, g)), b = BUILDINGS.get(id)!;
    if(isHome(b)&&!v.land.lots)return toast("Máy chủ cũ vẫn tính phí nhà ở. Hãy khởi động lại máy chủ trước khi đặt.");
    await act({ type: "place", id, grade: g, facing: brush.facing, cells: cells.slice(0, n) }, n < cells.length ? `Kho chỉ còn ${n} thẻ, đã đặt ${n} ô.` : `Đã đặt ${n > 1 ? `${n} ` : ""}${b.name}.`);
  }
  function preview(count: number): boolean {
    if (!brush) return false;
    const cost = costOf(BUILDINGS.get(brush.id)!, 1), n = count || 1;
    const wood = cost.wood * n, stone = cost.stone * n;
    const ok = wood <= v.goods[WOOD]!.have && stone <= v.goods[STONE]!.have;
    const line = root.querySelector<HTMLElement>("#estimate");
    if (line) {
      line.classList.toggle("bad", !ok);
      line.textContent = wood+stone===0 ? n+" thẻ · Miễn vật liệu" : `${count ? n + " ô" : "Mỗi ô"} · ${num(wood)} gỗ · ${num(stone)} đá${ok ? "" : " · Thiếu vật liệu"}`;
    }
    return ok;
  }
  function bar() {
    if(expanding)return expansionBar($(".bar"));
    const el = $(".bar"), show = !!brush || moving >= 0; el.hidden = !show; root.classList.toggle("placing", show); if (!show) return;
    const b = BUILDINGS.get(brush ? brush.id : cellId(v.land.cells[moving]!))!;
    el.innerHTML = brush ? `<img class="painted" alt="" src="${map.icon(b.id, 1, brush.facing)}" style="transform:scaleX(${brush.facing % 2 ? -1 : 1})"><div><b>${esc(b.name)} ×${stock(brush.id, brush.grade)}</b><small id="estimate"></small></div><button id="turn" aria-label="Xoay trước khi đặt">↻ Xoay</button><button class="main">Xong</button>` : `<div><b>Dời ${esc(b.name)}</b><small>Chạm ô mới. Ô đã có công trình thì hai cái đổi chỗ.</small></div><button>Thôi</button>`;
    on(el, "button:not(#turn)", stop);
    if (brush) {
      preview(0);
      on(el, "#turn", () => {
        if (!brush) return;
        brush.facing = (brush.facing + 1) % 4;
        bar(); map.turnPreview(brush.facing);
      });
    }
  }
  function openBag(){
    if(!v.bag)return toast("Cần cập nhật máy chủ.");
    const items=inventory(v);
    for(const x of v.cards){
      if(!x.count)continue;
      const b=BUILDINGS.get(x.id)!,locked=b.tier>v.tier.index;
      items.push({group:"Thẻ công trình",name:b.name,count:x.count,
        image:`<img class="painted" src="${map.icon(x.id,1)}" alt="">`,
        note:[GRADES[x.grade],does(b),siteText(b),locked?"Mở ở "+TIER_NAMES[b.tier]:price(b,1)].join(" · "),
        action:"build",id:x.id,grade:x.grade,locked});
    }
    const tabOf=(g:string)=>BAG_TABS.findIndex(([,gs])=>gs.includes(g)),shown=(k:number)=>items.map((x,i)=>[x,i] as const).filter(([x])=>(tabOf(x.group)<0?BAG_TABS.length-1:tabOf(x.group))===k);
    const d=show(`<div class="pack"><div class="head"><h2>Túi đồ</h2><button data-close aria-label="Đóng">×</button></div>
      <div class="pack-tabs" role="tablist">${BAG_TABS.map(([n],k)=>`<button role="tab" data-bag-tab="${k}" aria-selected="${k===bagTab}">${n}<i>${shown(k).length}</i></button>`).join("")}</div>
      <div class="shelf"><div class="slots"></div>
      <section class="item-info" aria-live="polite"></section></div></div>`);
    const info=d.querySelector<HTMLElement>(".item-info")!,slots=d.querySelector<HTMLElement>(".slots")!;
    const fill=()=>{
      const list=shown(bagTab);
      d.querySelectorAll("[data-bag-tab]").forEach(b=>b.setAttribute("aria-selected",String(Number((b as HTMLElement).dataset.bagTab)===bagTab)));
      slots.innerHTML=list.length?list.map(([x,i])=>`<button data-slot="${i}" title="${esc(x.name)}" aria-label="${esc(x.name)} ×${x.count}">${x.image}<span>×${num(x.count)}</span></button>`).join(""):`<p class="empty">Chưa có món nào.</p>`;
      on(slots,"[data-slot]",b=>select(Number(b.dataset.slot))); // ô vừa vẽ lại nên gắn lại sự kiện bấm
      select(list[0]?.[1]??-1);
    };
    const select=(i:number)=>{
      const x=items[i];if(!x){info.textContent="Chưa có món nào trong mục này.";return;}
      d.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed","false");
      d.querySelector('[data-slot="'+i+'"]')?.setAttribute("aria-pressed","true");
      const label=x.action&&{expand:"Dùng",process:"Chế thuốc",build:"Xây",pull:"Đến Quay",teach:"Truyền cho tộc nhân"}[x.action];
      info.innerHTML=`<small>${esc(x.group)}</small><div class="item-art">${x.image}</div><h3>${esc(x.name)}</h3><b>Có ${num(x.count)}</b><p>${esc(x.note)}</p>${label&&!x.locked?`<button class="main" id="use-item">${label}</button>`:""}`;
      info.scrollTop=0;
      on(info,"#use-item",()=>{
        if(x.action==="process"){
          void act({type:"processHerb",herb:x.id!},"Đã chế thuốc vào kho.").then(ok=>{if(ok&&d.open&&info.isConnected)openBag();});return;
        }
        d.close();
        if(x.action==="teach"){const a=ARTS.get(x.id!)!;void pick("Truyền "+a.name+" cho ai? (chỉ hiện tộc nhân hợp)",{filter:"all",sort:"power",voc:0,page:0,art:a.id},()=>true,(q)=>{$<HTMLDialogElement>("dialog").close();void act({type:"teach",id:q.id,art:a.id},"Đã truyền "+a.name+" cho "+q.name+".");});}
        if(x.action==="expand")expandMode();
        if(x.action==="build")choose(x.id!,x.grade!);
        if(x.action==="pull"){tier=x.id??0;summoning=false;tab="pull";panel();}
      });
    };
    on(d,"[data-bag-tab]",b=>{bagTab=Number(b.dataset.bagTab);fill();});fill();
  }
  function plotCard(el:HTMLElement,at:number){
    const kind=terrain(at),mode=v.land.plots?.[at]??0;
    const vein=v.land.parcels[Math.floor(at/100)]!.veins.includes(at%100);
    const title=mode>=3?"Vườn "+HERBS[mode-3]:mode?"Cầu gỗ":TERRAINS[kind];
    el.innerHTML=`<div class="head"><h3>${title}</h3><button id="hide" aria-label="Đóng">×</button></div>
      <small>Ô ${at+1} · ${mode?TERRAINS[kind]:"Đất trống"}${vein?" · Linh mạch":""}</small>
      ${mode<3?`<p>${mode?"Cầu trang trí trên mặt nước.":kind===1?"Có thể bắc cầu hoặc xây công trình trên nước.":kind===2?"Có thể khai thác núi hoặc san bằng.":"Có thể xây nhà, trồng trọt hoặc đặt vườn thuốc."}</p>`:""}
      <div id="land-tools">${v.bag?landTools(v,at,kind):""}</div>
      ${mode?"":'<button class="main" id="build-here">Chọn công trình</button>'}`;
    on(el,"#hide",stop);
    on(el,"#build-here",()=>{filter.terrain=String(kind);el.hidden=true;tab="build";drawn=undefined;panel();});
    bindPlot(el);
  }
  function bindPlot(tools:HTMLElement){
    on(tools,"[data-plot]",b=>{
      const mode=Number(b.dataset.plot), cell=picked;
      const perform=()=>void act({type:"plot",mode,cell},"Đã cập nhật ô đất.").then(ok=>{if(ok&&picked===cell)card();});
      if(mode!==6)return perform();
      const d=show('<h2>San thành đồng bằng?</h2><p>Dùng một thẻ mở đất. Không thể hoàn tác.</p><div class="row"><button data-close>Hủy</button><button class="main" id="clear-land">San đất</button></div>');
      on(d,"#clear-land",()=>{d.close();perform();});
    });
  }
  const sittersOf = (at: number): number[] => { const h = v.land.halls ?? [], out: number[] = []; for (let k = 0; k < h.length; k += 2) if (h[k] === at) out.push(h[k + 1]!); return out; };
  /** Thẻ công trình hiện ngay lúc nhấc tay khỏi bản đồ; cú bấm trình duyệt gửi theo sau rơi đúng chỗ đó, trúng nút trên thẻ (Duc 29/12). Bỏ mọi cú bấm trên thẻ trong lúc mới hiện. */
  let cardAt = 0;
  const guarded = new WeakSet<HTMLElement>();
  function card() {
    const el = $(".card"); if (el.hidden) cardAt = performance.now();
    if (!guarded.has(el)) { guarded.add(el); el.addEventListener("click", (e) => { if (performance.now() - cardAt < 450) { e.stopPropagation(); e.preventDefault(); } }, true); }
    const cell = picked >= 0 ? v.land.cells[picked] ?? 0 : 0, q = picked >= 0 ? queued(picked) : undefined; el.hidden = picked<0 || !!tab; if(el.hidden)return; if (!cell && !q) return plotCard(el,picked);
    const id = cell ? cellId(cell) : q!.id, level = cell ? cellLevel(cell) : 1, g = cell ? cellGrade(cell) : q!.grade, b = BUILDINGS.get(id)!, home = isHome(b), run = v.land.runs[picked] ?? 0, keeper = v.land.keepers[picked] ?? 0, hall = isHall(b), seated = hall ? sittersOf(picked) : [], k = vocationOf(b), vein = v.land.parcels[Math.floor(picked / 100)]!.veins.includes(picked % 100);
    const max = home || level >= R.MAX_LEVEL || level > v.tier.index, same = cell && !home && !max ? v.land.cells.flatMap((x, i) => x && cellId(x) === id && cellLevel(x) === level && !queued(i) ? [i] : []) : [];
    el.innerHTML = `<div class="head"><img alt="" style="transform:scaleX(${cellFacing(cell) % 2 ? -1 : 1})" src="${map.icon(id, level, cellFacing(cell))}"><div><h3>${esc(b.name)}</h3><small>${cell ? `Cấp ${level}` : "Đang chờ xây"} · ${GRADES[g]}</small></div><button id="hide" aria-label="Đóng">×</button></div>
      <p>${esc(does(b))}.${vein ? " Đang ở trên linh mạch." : ""}</p>
      ${cell && hall ? `<div class="hall"><b>Đang tu ${seated.length}/${level} chỗ · nhanh thêm ${hallPct(level)}%${run || !seated.length ? "" : b.needs ? ` · chưa chạy vì kho hết ${b.needs.map((g) => GOODS[g]!.name.toLowerCase()).join(" hoặc ")}` : ""}</b>${seated.map((id) => `<div class="man"><span data-sitter="${id}">…</span><button data-out="${id}">Rút ra</button></div>`).join("")}${seated.length < level ? `<button id="sitin" class="main">Chọn người vào tu</button>` : `<small>Đã đủ chỗ. Nâng cấp để thêm người.</small>`}</div>`
      : cell && !home ? `<button id="keeper"><span id="kname">${keeper ? "Người quản lý" : "Chưa có người quản lý"}</span><small>${keeper ? `Đang chạy ${run}%` : "Công trình đang nghỉ"} · nghề hợp: ${k < 0 ? "ai cũng được" : VOCATIONS[k]!}</small></button>` : ""}
      ${q ? `<p class="note">${q.level > 1 ? `Đang chờ nâng lên cấp ${q.level}` : "Thợ xây theo thứ tự trong danh sách"}${q.left >= 0 ? `, còn ${num(q.left)} công` : ""}.</p><div class="row"><button id="first">Làm trước</button><button id="cancel">Hủy</button></div>`
        : wrecking ? `<p>Dỡ sẽ lấy lại thẻ và một nửa gỗ, đá.</p><div class="row"><button id="wreck" class="danger">Dỡ</button><button id="keep">Giữ lại</button></div>`
        : `${home ? "" : max ? `<p class="note">${level >= R.MAX_LEVEL ? "Đã đạt cấp cao nhất." : `Lên ${TIER_NAMES[level]} để nâng tiếp.`}</p>` : `<button id="up" class="main">Nâng lên cấp ${level + 1}<small>${price(b, level + 1)}</small></button>${same.length > 1 ? `<button id="upall">Nâng cả ${Math.min(100, same.length)} cái cùng loại</button>` : ""}`}<div class="row"><button id="rotate" title="Xoay 90°">↻ Xoay</button><button id="move">Dời</button><button id="ask">Dỡ</button></div>`}`;
    if (keeper) void src.person(keeper).then((p) => { const x = el.querySelector("#kname"); if (x) x.textContent = `${p.name}${k < 0 ? "" : ` · ${VOCATIONS[k]} ${p.vocations[k]!.value}`}`; }).catch(() => {});
    on(el, "#hide", stop); on(el, "#ask", () => { wrecking = true; card(); }); on(el, "#keep", () => { wrecking = false; card(); });
    on(el, "#up", () => void act({ type: "upgrade", cells: [picked] }, "Đã đưa vào danh sách chờ.")); on(el, "#upall", () => void act({ type: "upgrade", cells: same.slice(0, 100) }, "Đã đưa vào danh sách chờ."));
    on(el, "#first", () => void act({ type: "reorder", cell: picked, to: 0 }, "Thợ sẽ làm việc này trước.")); on(el, "#cancel", () => void act({ type: "cancel", cell: picked }, "Đã hủy, thẻ về kho."));
    on(el, "#rotate", () => void act({ type: "rotate", cell: picked }));
    on(el, "#move", () => { const from = picked; hideCard(); moving = from; tab = undefined; const b = BUILDINGS.get(cellId(v.land.cells[from]!))!; map.setMode("move", from, (k) => !v.land.plots?.[k] && !v.land.cells[k] && !queued(k) && fits(b, terrain(k))); panel(); bar(); });
    on(el, "#wreck", () => void act({ type: "demolish", cells: [picked] }, "Đã dỡ, thẻ về kho.").then((ok) => { if (ok) stop(); }));
    for (const s of el.querySelectorAll<HTMLElement>("[data-sitter]")) void src.person(Number(s.dataset.sitter)).then((p) => { s.textContent = `${p.name} · ${p.realmText}`; }).catch(() => {});
    on(el, "[data-out]", (x) => void act({ type: "sit", cell: picked, id: Number(x.dataset.out), on: false }, "Đã rút ra, người này đi làm lại từ năm sau."));
    on(el, "#sitin", () => { const at = picked; void pick(`Ai vào tu ở ${b.name}?`, { filter: "cultivators", sort: "realm", voc: 0, page: 0 }, (x) => x.age >= R.WAY_FROM && x.way >= 0 && (b.path === "all" || (Array.isArray(b.path) && b.path.includes(x.way))) && !x.secluded, (p) => void act({ type: "sit", cell: at, id: p.id, on: true }, `${p.name} vào tu ở ${b.name}, đang bế quan.`).then(() => $<HTMLDialogElement>("dialog").close())); });
    on(el, "#keeper", () => { const at = picked; void pick(`Ai quản lý ${b.name}?`, FURNACES.has(b.id) ? { filter: "cultivators", sort: "realm", voc: 0, page: 0 } : { filter: "free", sort: k < 0 ? "id" : "voc", voc: Math.max(0, k), page: 0 }, (x) => !FURNACES.has(b.id) || !x.secluded, (p) => void act({ type: "keeper", cell: at, id: p.id }, `${p.name} nhận việc. Công trình chạy từ năm sau.`).then(() => $<HTMLDialogElement>("dialog").close())); });
  }

  // ── Năm bảng ──
  let drawn: Tab | undefined, held = "";
  /** Mỗi nhóm chức năng nằm trong một thẻ ngang có vùng cuộn riêng. */
  /** Chia nội dung bảng thành các tab: mỗi tiêu đề h3 (không có data-join) mở một tab mới, tên tab lấy từ data-tab hoặc chữ của tiêu đề. */
  function sections(body:HTMLElement, first = "Chung"){ tabify(body, first, tab ?? ""); }
  function tabify(body:HTMLElement, first:string, key:string){
    const row=document.createElement("div");
    row.className="sections tabbed";
    const parts:HTMLElement[]=[];let part:HTMLElement|undefined;
    for(const child of Array.from(body.children)){
      if(!part||(child.tagName==="H3"&&!child.hasAttribute("data-join"))){
        part=document.createElement("section");row.append(part);parts.push(part);
      }
      part.append(child);
    }
    const name=(sec:HTMLElement)=>{const h=sec.firstElementChild;if(!(h instanceof HTMLElement)||h.tagName!=="H3")return first;return h.dataset.tab??(h.textContent??"").replace(/[,·].*$/,"").replace(/\s*\d+\s*\/\s*\d+.*$/,"").trim();};
    const bar=document.createElement("div");bar.className="sec-tabs";bar.setAttribute("role","tablist");
    const pick=(k:number)=>{k=Math.max(0,Math.min(parts.length-1,k));secTab[key]=k;parts.forEach((x,i)=>x.hidden=i!==k);bar.querySelectorAll("button").forEach((x,i)=>x.setAttribute("aria-selected",String(i===k)));};
    bar.innerHTML=parts.map((x,i)=>`<button role="tab" data-sec-tab="${i}">${esc(name(x))}</button>`).join("");
    bar.querySelectorAll<HTMLButtonElement>("button").forEach((x,i)=>{x.onclick=()=>pick(i);});
    body.replaceChildren(...(parts.length>1?[bar]:[]),row);pick(secTab[key]??0);
  }
  function slide(step:number){
    const tabs=$<HTMLElement>("aside .body").querySelector<HTMLElement>(".sec-tabs");
    if(tabs){const on=[...tabs.querySelectorAll<HTMLButtonElement>("button")],k=on.findIndex(x=>x.getAttribute("aria-selected")==="true");on[Math.max(0,Math.min(on.length-1,k+step))]?.click();return;}
    const rail=$<HTMLElement>("aside .body").querySelector<HTMLElement>(".people,.list,.sections");
    if(!rail)return;
    const card=rail.firstElementChild as HTMLElement|null;
    const width=(card?.offsetWidth??126)+10;
    rail.scrollBy({left:step*width*Math.max(1,Math.floor(rail.clientWidth/width)),behavior:"smooth"});
  }
  function panel() {
    if(tab==="bag"){tab=undefined;panel();openBag();return;}
    map.setPanel(false);
    $("aside").dataset.page=tab??"";
    const el = $("aside"); el.hidden = !tab; root.classList.toggle("open", !!tab);
    root.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
    if (!tab) { drawn = undefined; return; }
    const body = $("aside .body"), top = drawn === tab ? body.scrollTop : 0, first = drawn !== tab;
    $("aside h2").textContent = TABS[tab];
    // Đang kéo thanh nghề thì không dựng lại, để không mất chỗ đang làm.
    if (!first && held) return;
    drawn = tab;
    if (tab === "build") { if (first) buildShell(body); buildList(); } else if (tab === "people") { if (first) peopleShell(body); void peopleList(); } else if (tab === "cult") cultPanel(body); else if (tab === "war") warPanel(body); else if (tab === "pull") pullPanel(body); else bookPanel(body);
    body.scrollTop = top;
  }

  // Xây
  const all = [...BUILDINGS.values()], groups = [...new Set(all.map((b) => b.group))];
  function buildShell(body: HTMLElement) {
    body.innerHTML = `${v.bag?.items[3]?`<button class="wide" data-expand>Mở đất 5 × 5 · Còn ${v.bag.items[3]} thẻ</button>`:""}<div id="queue"></div><h3>Thẻ trong kho</h3><input type="search" id="find-card" aria-label="Tìm thẻ công trình" placeholder="Tìm tên, ngành hoặc sản phẩm…" value="${esc(filter.text)}"><div class="row"><select id="terrain" aria-label="Địa hình"><option value="">Mọi địa hình</option>${TERRAINS.map((t, k) => `<option value="${k}"${filter.terrain === String(k) ? " selected" : ""}>Hợp ${t.toLowerCase()}</option>`).join("")}</select><select id="group" aria-label="Ngành"><option value="">Mọi ngành</option>${groups.map((g) => `<option${g === filter.group ? " selected" : ""}>${esc(g)}</option>`).join("")}</select></div><div class="list"></div><button id="fuse">Ghép 3 thẻ thừa lấy 1 thẻ khác</button>`;
    on(body,"[data-expand]",expandMode);
    const change = () => { filter = { text: $<HTMLInputElement>("#find-card").value, group: $<HTMLSelectElement>("#group").value, terrain: $<HTMLSelectElement>("#terrain").value }; shown = PAGE; buildList(); };
    $("#find-card").oninput = change; $("#group").onchange = change; $("#terrain").onchange = change; on(body, "#fuse", () => fuse());
  }
  function buildList() {
    const q = v.queue, first = q[0], g = (k: number) => v.goods[k]!.have;
    let wait = ""; if (first && first.left < 0) { const c = costOf(BUILDINGS.get(first.id)!, first.level); if (c.wood > g(WOOD) || c.stone > g(STONE)) wait = `Việc đầu tiên đang chờ thêm ${[c.wood > g(WOOD) && `${num(c.wood - g(WOOD))} gỗ`, c.stone > g(STONE) && `${num(c.stone - g(STONE))} đá`].filter(Boolean).join(", ")}.`; }
    $("#queue").innerHTML = q.length ? `<h3>Hàng chờ: ${q.length} việc</h3><p>${v.hands.build} thợ làm được khoảng ${num(v.hands.build * R.BUILD_OUT)} công mỗi năm. ${wait}</p>${q.slice(0, 5).map((x) => `<button class="line" data-cell="${x.cell}"><span>${esc(BUILDINGS.get(x.id)!.name)}<small>${x.level > 1 ? `Nâng lên cấp ${x.level}` : "Xây mới"}</small></span><em>${num(x.left < 0 ? costOf(BUILDINGS.get(x.id)!, x.level).work : x.left)} công</em></button>`).join("")}` : "<p class=\"hint\">Chọn thẻ rồi chạm hoặc quét lên đất. Đủ gỗ và đá là đặt được ngay.</p>";
    on($("#queue"), "[data-cell]", (b) => { stop(); picked = Number(b.dataset.cell); map.setMode("tap", picked); tab = undefined;panel();card(); });
    const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replaceAll("đ", "d");
    const query = fold(filter.text.trim());
    const list = v.cards.map((c) => ({ ...c, b: BUILDINGS.get(c.id)! })).filter(({ b }) => (!query || fold(b.name + " " + b.group + " " + does(b)).includes(query)) && (!filter.group || b.group === filter.group) && (!filter.terrain || fits(b, Number(filter.terrain)))).sort((a, z) => (v.paths.open.length ? 0 : Number(z.b.effect === "cho_tu") - Number(a.b.effect === "cho_tu")) || Number(isHome(z.b)) - Number(isHome(a.b)) || Number(z.b.makes === RICE) - Number(a.b.makes === RICE) || z.grade - a.grade || a.id - z.id);
    $(".list").innerHTML = (list.slice(0, shown).map(({ b, count, grade: g }) => { const locked = b.tier > v.tier.index; return `<button class="item" data-id="${b.id}" data-grade="${g}" title="${esc(b.name)}: ${esc(does(b))}. ${locked ? `Mở ở ${TIER_NAMES[b.tier]}` : siteText(b)}"${locked ? " disabled" : ""}><img alt="" src="${map.icon(b.id, 1)}"><span><b>${esc(b.name)}</b>${isHome(b)?"<small>Miễn vật liệu</small>":""}${g ? ` ${grade(g)}` : ""}<small class="does">${esc(does(b))}</small>${locked ? `<small class="lock">Mở ở ${TIER_NAMES[b.tier]}</small>` : `<small class="site">${siteText(b)}</small>`}</span><em aria-label="Có ${count} thẻ">×${count}</em></button>`; }).join("") || (filter.text ? "<p>Không tìm thấy thẻ phù hợp.</p>" : "<p>Không có thẻ nào hợp. Mở rương hoặc quay ở bảng Quay để có thêm thẻ.</p>")) + (list.length > shown ? `<button id="more">Xem thêm ${list.length - shown} loại</button>` : "");
    on($(".list"), ".item:not(:disabled)", (b) => choose(Number(b.dataset.id), Number(b.dataset.grade))); on($(".list"), "#more", () => { shown += PAGE; buildList(); });
  }
  function fuse(g = 0, use = new Map<number, number>(), want = 0) {
    const have = v.cards.filter((c) => c.grade === g), total = [...use.values()].reduce((a, n) => a + n, 0), open = all.filter((b) => b.tier <= v.tier.index && isOpen(b) && (!b.path || b.path === "all" || b.path.some((p) => v.paths.chosen.includes(p)))).sort((a, b) => a.name.localeCompare(b.name, "vi"));
    want ||= open[0]!.id;
    const d = show(`<h2>Ghép thẻ</h2><p>Bỏ 3 thẻ cùng phẩm, nhận 1 thẻ cùng phẩm do bạn chọn. Đã chọn ${total}/3.</p><label>Phẩm<select id="fg">${GRADES.map((n, k) => `<option value="${k}"${k === g ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <div class="list tall">${have.map((c) => `<button class="line${use.get(c.id) ? " picked" : ""}" data-id="${c.id}"><span>${esc(BUILDINGS.get(c.id)!.name)}<small>Có ${c.count}</small></span><em>${use.get(c.id) ? `bỏ ${use.get(c.id)}` : ""}</em></button>`).join("") || "<p>Không có thẻ phẩm này.</p>"}</div>
      <label>Lấy thẻ<select id="fw">${open.map((b) => `<option value="${b.id}"${b.id === want ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select></label><div class="row"><button data-close>Đóng</button><button id="go" class="main"${total === 3 ? "" : " disabled"}>Ghép</button></div>`);
    const w = () => Number(d.querySelector<HTMLSelectElement>("#fw")!.value);
    d.querySelector<HTMLSelectElement>("#fg")!.onchange = (e) => fuse(Number((e.target as HTMLSelectElement).value), new Map(), w());
    on(d, "[data-id]", (b) => { const id = Number(b.dataset.id), n = use.get(id) ?? 0, y = d.querySelector(".tall")!.scrollTop; if (total < 3 && n < stock(id, g)) use.set(id, n + 1); else use.delete(id); fuse(g, use, w()); d.querySelector(".tall")!.scrollTop = y; });
    on(d, "#go", () => { const id = w(); void act({ type: "fuse", want: id, cards: [...use].map(([id, count]) => ({ id, grade: g, count })) }, `Đã nhận ${BUILDINGS.get(id)!.name}.`).then((ok) => { if (ok) fuse(g, new Map(), id); }); });
  }

  // Dân
  const FILTERS: [PeopleQuery["filter"], string][] = [["all", "Mọi người"], ["pinned", "Đang ghim"], ["rooted", "Có linh căn"], ["cultivators", "Đang tu luyện"], ["free", "Chưa có việc riêng"], ["fighters", "Ra trận được"], ["single", "Chưa cưới"], ["adults", "Người lớn"], ["children", "Trẻ con"]];
  const SORTS: [string, string][] = [["id", "Ngày đến"], ["realm", "Cảnh giới"], ["apt", "Tư chất"], ["age", "Tuổi"], ["power", "Lực chiến"], ...VOCATIONS.map((n, k): [string, string] => [`voc${k}`, n])];
  const options = (rows: readonly (readonly [string, string])[], now: string) => rows.map(([k, t]) => `<option value="${k}"${k === now ? " selected" : ""}>${t}</option>`).join("");
  const sub = (p: Pick<Row, "writes" | "soldier" | "hurt" | "sex" | "age" | "rooted" | "root" | "apt" | "realm" | "realmText">) => [p.sex ? "Nam" : "Nữ", `${p.age} tuổi`, p.realm ? p.realmText : "", p.soldier ? `lính ${p.soldier.toLowerCase()}` : "", p.hurt ? `${p.hurt > R.HEAVY_PCT ? "bị thương nặng" : "bị thương"}, máu ${100 - p.hurt}%` : "", p.writes ? `đang viết sách phẩm ${ART_GRADES[p.writes]}` : "", p.rooted ? p.root ? `${p.root}, tư chất ${p.apt}` : "có linh căn, chưa đo" : "không linh căn"].filter(Boolean).join(" · ");
  const manRow = (p: Row, extra = "") => `<button class="line" data-who="${p.id}">${p.voc.length?`<b class="card-power" title="Lực chiến ${num(p.power)}" aria-label="Lực chiến ${num(p.power)}">${power(p.power)}</b>`:""}${portrait(p)||icon(1)}<span>${p.pinned ? "★ " : ""}${esc(p.name)}${p.hero ? ` <i class="grade g${HERO_GRADES.indexOf(p.hero as never) + 1}">${esc(p.hero)}</i>` : ""}<small>${esc(sub(p))}</small></span><em>${extra}</em></button>`;
  const vocText = (p: Row, q: PeopleQuery) => {  const k = q.sort === "voc" ? q.voc : p.voc.indexOf(Math.max(...p.voc)); return `${VOCATIONS[k]} ${p.voc[k]}`; };
  function peopleShell(body: HTMLElement) {
    body.innerHTML = `<div id="life"></div><div class="row"><select id="pf" aria-label="Lọc">${options(FILTERS, people.filter)}</select><select id="ps" aria-label="Xếp theo">${options(SORTS, people.sort === "voc" ? `voc${people.voc}` : people.sort)}</select><select id="pd" aria-label="Thứ tự"><option value="0"${people.asc ? "" : " selected"}>Lớn đến nhỏ</option><option value="1"${people.asc ? " selected" : ""}>Nhỏ đến lớn</option></select></div><div class="people grid"></div>`;
    $("#pd").onchange = (e) => { people = { ...people, asc: (e.target as HTMLSelectElement).value === "1", page: 0 }; void peopleList(); };
    $("#pf").onchange = (e) => { people = { ...people, filter: (e.target as HTMLSelectElement).value as PeopleQuery["filter"], page: 0 }; void peopleList(); };
    $("#ps").onchange = (e) => { const s = (e.target as HTMLSelectElement).value; people = { ...people, sort: (s.startsWith("voc") ? "voc" : s) as PeopleQuery["sort"], voc: s.startsWith("voc") ? Number(s.slice(3)) : 0, page: 0 }; void peopleList(); };
  }
  const pager = (r: PeopleView) => r.pages > 1 ? `<div class="row pager"><button data-page="${r.page - 1}"${r.page ? "" : " disabled"}>Trước</button><span>${r.page + 1}/${r.pages}</span><button data-page="${r.page + 1}"${r.page + 1 < r.pages ? "" : " disabled"}>Sau</button></div>` : "";
  async function peopleList() {
    const p = v.population; $("#life").innerHTML = `<p>${num(p.total)} người, ${num(p.children)} trẻ con, ${num(p.rooted)} người có linh căn. ${num(p.families)} gia đình trong ${num(p.homes)} nhà${p.lodgers ? `, ${num(p.lodgers)} người ở nhờ` : ""}.</p>`;
    try {
      const q = people, r = await src.people(q); if (tab !== "people" || q !== people) return; if (q.page >= r.pages) { people = { ...q, page: 0 }; return void peopleList(); }
      $(".people").innerHTML = (r.people.map((x) => manRow(x, vocText(x, q))).join("") || "<p>Không có ai.</p>") + pager(r);
      on($(".people"), "[data-who]", (b) => void openPerson(Number(b.dataset.who))); on($(".people"), "[data-page]", (b) => { people = { ...people, page: Number(b.dataset.page) }; void peopleList(); $(".people").scrollLeft=0; $("aside .body").scrollTop = 0; });
    } catch (e) { toast(e instanceof Error ? e.message : String(e)); }
  }
  /** Chọn một người từ danh sách, dùng cho quản lý, cưới, dùng thẻ. */
  async function pick(title: string, q: PeopleQuery, ok: (p: Row) => boolean, use: (p: Row) => void): Promise<void> {
    try {
      const r = await src.people(q), list = r.people.filter(ok), d = show(`<h2>${esc(title)}</h2><div class="people">${list.map((x) => manRow(x, vocText(x, q))).join("") || "<p>Trang này không có ai phù hợp.</p>"}</div>${pager(r)}<button data-close>Đóng</button>`);
      on(d, "[data-who]", (b) => use(list.find((x) => x.id === Number(b.dataset.who))!)); on(d, "[data-page]", (b) => void pick(title, { ...q, page: Number(b.dataset.page) }, ok, use));
    } catch (e) { toast(e instanceof Error ? e.message : String(e)); }
  }
  let personTab = "stat";
  async function openPerson(id: number, slot = 0, relic = -1): Promise<void> {
    let p: PersonView; try { p = await src.person(id); } catch (e) { toast(e instanceof Error ? e.message : String(e)); return; }
    const c = p.cultivation, link = (x: { id: number; name: string } | null) => x ? `<button class="link" data-who="${x.id}">${esc(x.name)}</button>` : "không rõ", fam = [p.spouse && `${p.sex ? "Vợ" : "Chồng"}: ${link(p.spouse)}`, (p.father || p.mother) && `Cha mẹ: ${[p.father, p.mother].filter(Boolean).map((x) => link(x)).join(", ")}`, p.children.length && `Con: ${p.children.map((x) => link(x)).join(", ")}`].filter(Boolean);
    const open = v.paths.open, canWay = p.rooted && p.age >= R.WAY_FROM, tries = open.filter((w) => !p.tried.includes(w)), speeds = v.speedCards.filter((s) => s.count);
    const traits = traitTags(p.traits);
    const tabs: [string, string][] = [["stat", "Chỉ số"], ["cult", "Tu luyện"], ["gear", "Trang bị"], ["treasure", "Bảo vật"], ["life", "Đời sống"]];
    if (!tabs.some(([k]) => k === personTab)) personTab = "stat";
    const pane = (k: string, html: string) => `<section class="pane" data-pane="${k}"${k === personTab ? "" : " hidden"}>${html}</section>`;
    const statHtml = `${statGrid(p)}${p.stats.up.hp ? `<p class="small">Đột phá đã cộng: máu +${num(p.stats.up.hp)}, công +${num(p.stats.up.atk)}, thủ +${num(p.stats.up.def)} (theo căn cốt ${p.attrs[0]!.value}).</p>` : p.age >= R.WAY_FROM && p.rooted ? `<p class="small">Mỗi lần đột phá sẽ được cộng máu, công, thủ theo căn cốt.</p>` : ""}
      <h3>Tiềm năng</h3><div class="attrs">${p.attrs.map((x) => `<span>${x.name}<b>${num(x.value)}</b></span>`).join("")}</div>${p.drill ? `<p class="small">Đã luyện võ: Thể phách +${p.drill}, Căn cốt +${p.drill >> 1}.</p>` : ""}
      <dl class="facts"><dt>Linh căn</dt><dd>${p.roots ? esc(p.roots.join(", ")) : p.rooted ? "Có, chưa rõ loại" : "Không có"}</dd>${p.apt !== null ? `<dt>Tư chất</dt><dd>${p.apt}</dd>` : ""}${p.hero ? `<dt>Phẩm</dt><dd>${esc(p.hero)}</dd>` : ""}</dl>
      ${traits ? `<h3>Thể chất</h3>${traits}` : ""}${p.traitCount !== null && p.traitCount > p.traits.length ? `<p>Có ${p.traitCount} thể chất, chưa rõ là gì.</p>` : ""}${p.signs.length ? `<p class="signs">Dấu hiệu: ${p.signs.map(esc).join("; ")}.</p>` : ""}
      ${v.traitCards.length && p.rooted ? `<h3>Ban thẻ thể chất</h3>${traitTags(v.traitCards,true)}` : ""}`;
    const cultHtml = p.rooted ? `${p.away ? `<p class="good"><b>${esc(p.away)}.</b> Không làm việc, không bế quan, không ra trận cho tới khi về.</p>` : ""}<p>${p.way >= 0 ? `Đang tu hệ <b>${PATHS[p.way]}</b>. ` : c?.kid ? `Đang tu nhờ trưởng bối ${link(c.kid.elder)} hỗ trợ, nhanh bằng ${c.kid.pct}% người lớn. Đủ ${R.WAY_FROM} tuổi chọn hệ rồi mới đột phá lên cao được. ` : p.kidNote ? `${esc(p.kidNote)} ` : p.age < R.WAY_FROM ? `Đủ ${R.WAY_FROM} tuổi mới chọn hệ. ` : "Chưa chọn hệ. "}${p.suits ? `Hợp hệ ${p.suits.map((w) => PATHS[w]).join(", ")}.` : p.tried.length ? `Đã thử, không hợp: ${p.tried.map((w) => PATHS[w]).join(", ")}.` : ""}${p.rest ? ` Đang nghỉ ${p.rest} năm.` : ""}</p>
      ${c ? `<div class="meter"><span>${esc(p.realmText)}${c.ready ? c.canRise ? " · tới bình cảnh" : " · đã tới đỉnh" : ""}</span><i><u style="width:${Math.min(100, (c.exp / Math.max(1, c.need)) * 100)}%"></u></i><small>${c.perYear === null ? "Chưa rõ hợp hệ nên chưa tính được tốc độ" : c.ready ? "" : `Mỗi năm +${num(c.perYear)}, còn khoảng ${num(Math.ceil((c.need - c.exp) / Math.max(1, c.perYear)))} năm nữa lên tầng`}${c.chance === null ? "" : ` · đột phá ${c.chance}%`}</small></div>` : ""}
      ${c?.deathPct && c.canRise ? `<p>Đột phá hỏng thì ${c.deathPct}% chết vì thiên kiếp.</p>` : ""}<div class="acts">${p.rooted && p.realm && !p.away && p.way >= 0 ? `<button id="sec">${p.hall >= 0 ? `Rút khỏi ${esc(BUILDINGS.get(cellId(v.land.cells[p.hall] ?? 0))?.name ?? "chỗ tu")}` : p.secluded ? "Cho ra khỏi bế quan" : "Đưa vào bế quan"}</button>` : ""}${c?.ready && c.canRise && !p.rest && p.hurt ? `<p class="small">Đã tới bình cảnh, chờ hồi đầy máu (đang ${100 - p.hurt}%) rồi mới đột phá.</p>` : ""}${c?.ready && c.canRise && !p.rest && !p.hurt ? `<button id="brk" class="main">Đột phá ngay${c.chance === null ? "" : ` (${c.chance}%)`}</button>` : ""}${p.realm ? `<button id="man">${p.manual ? "Cho tự đột phá" : "Để tôi quyết lúc đột phá"}</button>` : ""}
        ${canWay && !p.pathKnown && tries.length ? `<label>Tu thử một năm để biết có hợp<span class="row"><select id="tw">${tries.map((w) => `<option value="${w}">${PATHS[w]}</option>`).join("")}</select><button id="try">Tu thử</button></span></label>` : ""}
        ${canWay && open.length ? `<label>${p.way >= 0 && p.realm > 0 ? "Đổi hệ, tu lại từ Luyện Khí tầng 1" : "Chọn hệ tu"}<span class="row"><select id="ww">${open.filter((w) => w !== p.way).map((w) => `<option value="${w}"${p.suits?.includes(w) ? " selected" : ""}>${PATHS[w]}${p.suits?.includes(w) ? " (hợp)" : ""}</option>`).join("")}</select><button id="way">Chọn</button></span></label>` : ""}
        ${speeds.length && p.realm && p.way >= 0 ? `<label>Thẻ tăng tốc, người này già đi bằng số năm tua<span class="row">${speeds.map((s) => `<button data-speed="${s.years}">${icon(29)}${s.years} năm ×${s.count}</button>`).join("")}</span></label>` : ""}
        ${p.pills.length ? `<label>Cho uống đan${p.aid ? `, đã uống sẵn ${p.aid} Phá Cảnh Đan` : ""}<span class="row pills">${p.pills.map((k) => `<button data-eat="${k}" title="${PILLS[k]!.note}">${icon(30+k%6)}${PILLS[k]!.name} ×${num(v.alchemy.pills[k]!)}<small>${PILLS[k]!.note}</small></button>`).join("")}</span></label>` : p.aid ? `<p>Đã uống ${p.aid} Phá Cảnh Đan, lần đột phá tới +${p.aid * R.PILL_BREAK}%.</p>` : ""}
        ${p.writes ? `<button id="unwrite">Dừng viết sách, còn ${p.writeYears} năm</button>` : p.canWrite.length && !p.secluded && v.writers.list.length < v.writers.max ? `<label>Viết sách cho bộ lạc. Trong lúc viết thì không tu, không đánh<span class="row"><select id="wg">${p.canWrite.map((g) => `<option value="${g}">Phẩm ${ART_GRADES[g]}, ${R.WRITE_YEARS[g]! / v.writers.speed} năm</option>`).join("")}</select><button id="write">Viết</button></span></label>` : ""}</div>
      <h3>${icon(25)} Công pháp</h3>${p.arts.length ? `<ul class="traits">${p.arts.map((a) => artRow(a.id, a)).join("")}</ul>` : `<p class="small">Chưa tu được công pháp nào. Phẩm Phàm đúng hệ có sẵn, cuốn khác phải truyền từ túi đồ.</p>`}${p.waiting.length ? `<p class="small">Đã nhận, chờ đủ cảnh giới mới tu: ${p.waiting.map((x) => esc(ARTS.get(x)!.name)).join(", ")}.</p>` : ""}${p.teachable.length ? `<label>Truyền công pháp từ túi, túi bớt 1 cuốn<span class="row"><select id="tb">${p.teachable.map((x) => { const a = ARTS.get(x)!; return `<option value="${x}">${esc(a.name)} · ${ART_KINDS[a.kind]} ${ART_GRADES[a.grade]} · còn ${v.army.books.filter((y) => y === x).length}</option>`; }).join("")}</select><button id="teach">Truyền</button></span></label>` : ""}` : `<p class="empty">Người này không có linh căn nên không tu luyện được.</p>`;
    const gearHtml = equipment(p, v.army.armoury, v.money.silver, slot);
    if (relic < 0) relic = Math.max(0, p.owners?.findIndex(o => o?.id === id) ?? 0);
    const treasureHtml = collection(p, v.money.silver, relic, esc);
    const d = show(`<div class="head">${portrait(p)}<div><h2>${esc(p.name)}</h2><small>${esc(sub(p))}${p.hero ? ` · ${esc(p.hero)}` : ""}</small></div><button data-close aria-label="Đóng">×</button></div>
      <div class="ptop"><div><b class="pw">${num(p.power)}</b><small>Lực chiến</small></div></div>
      <div class="ptabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-ptab="${k}" aria-selected="${k === personTab}">${n}</button>`).join("")}</div>
      ${pane("stat", statHtml)}${pane("cult", cultHtml)}${pane("gear", gearHtml)}${pane("treasure", treasureHtml)}${pane("life", `<h3>Nghề</h3><div class="bars">${p.vocations.map((x) => `<span>${x.name}</span><i><u style="width:${Math.min(100, x.value)}%"></u></i><b>${x.value}</b>`).join("")}</div>
      ${p.keeps === null ? "" : `<p>Đang quản lý ${esc(BUILDINGS.get(cellId(v.land.cells[p.keeps]!))?.name ?? "một công trình")}.</p>`}<h3>Gia đình</h3><p>${fam.join("<br>") || (p.housed ? "Ở cùng gia đình." : "Đang ở nhờ, chưa có gia đình.")}${p.lifeLeft ? `<br>Tuổi thọ còn: ${esc(p.lifeLeft.toLowerCase())}.` : ""}</p><div class="acts"><button id="pin">${p.pinned ? "Bỏ ghim" : `Ghim để theo dõi (${v.tier.pins.used}/${v.tier.pins.max})`}</button>${!p.spouse && p.age >= R.WED_FROM ? `<button id="wed">Chọn người để cưới</button>` : ""}${p.hero && !p.spouse ? `<button id="bye">Cho rời đi</button>` : ""}</div>`)}`);

    on(d, "[data-ptab]", (b) => { personTab = b.dataset.ptab!; d.querySelectorAll<HTMLElement>("[data-ptab]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); d.querySelectorAll<HTMLElement>(".pane").forEach((x) => { x.hidden = x.dataset.pane !== personTab; }); });
    const redrawGear = () => {
      const panel = d.querySelector<HTMLElement>(".gear-panel");
      if (!panel) return;
      panel.outerHTML = equipment(p, v.army.armoury, v.money.silver, slot);
      on(d, "[data-slot]", el => { slot = Number(el.dataset.slot); redrawGear(); });
      on(d, "[data-gear]", el => {
        const code = Number(el.dataset.code), op = el.dataset.gear as "forge" | "equip" | "remove";
        const scroll = d.scrollTop;
        void act({ type: "gear", id, code, op }).then(async ok => {
          if (!ok || !d.open || !d.contains(el)) return;
          await openPerson(id, slot);
          const details = d.querySelector<HTMLDetailsElement>(".gear-details");
          if (details) details.open = true;
          d.scrollTop = scroll;
        });
      });
    };
    redrawGear();
    const bindRelics = () => {
      on(d, "[data-relic]", el => {
        relic = Number(el.dataset.relic);
        const panel = d.querySelector<HTMLElement>(".relic-panel");
        if (panel) panel.outerHTML = collection(p, v.money.silver, relic, esc);
        bindRelics();
      });
      on(d, "[data-ract]", el => {
        const op = el.dataset.ract as "upgrade" | "bind" | "release", scroll = d.scrollTop;
        const code = relic;
        void act({ type: "relic", id, code, op, owner: p.owners[code]?.id ?? 0, level: p.relics[code]! }).then(async ok => {
          if (!ok || !d.open || !d.contains(el)) return;
          await openPerson(id, slot, code);
          const details = d.querySelector<HTMLDetailsElement>(".relic-details");
          if (details) details.open = true;
          d.scrollTop = scroll;
        });
      });
    };
    bindRelics();
    const again = (a: ClanAction, done?: string | ((r: ActionResult | null) => void)) => void act(a, done).then((ok) => { if (ok) void openPerson(id); }), val = (q: string) => Number(d.querySelector<HTMLSelectElement>(q)!.value);
    on(d, "[data-who]", (b) => void openPerson(Number(b.dataset.who)));
    on(d, "#sec", () => p.hall >= 0 ? again({ type: "sit", cell: p.hall, id, on: false }, "Đã rút khỏi chỗ tu.") : again({ type: "seclude", id, on: !p.secluded }, p.secluded ? "Đã ra khỏi bế quan." : "Đã vào bế quan.")); on(d, "#man", () => again({ type: "manual", id, on: !p.manual })); on(d, "#pin", () => again({ type: "pin", id, on: !p.pinned }));
    on(d, "#brk", () => void act({ type: "break", id }, (r) => { if (r?.broke === "up") void gained(p).then((x) => broke(p.name, "up", id, x)); else broke(p.name, r?.broke, id); }));
    on(d, "[data-art]", (b) => again({ type: "art", id, kind: Number(b.dataset.kind), art: Number(b.dataset.art) }, "Đã đổi.")); on(d, "#write", () => again({ type: "write", id, grade: val("#wg") }, `${p.name} bắt đầu viết sách.`)); on(d, "#unwrite", () => again({ type: "write", id, grade: 0 }, "Đã dừng viết.")); on(d, "#teach", () => { const art = val("#tb"); again({ type: "teach", id, art }, `Đã truyền ${ARTS.get(art)!.name} cho ${p.name}.`); });
    on(d, "[data-eat]", (b) => { const pill = Number(b.dataset.eat); again({ type: "pill", id, pill, count: 1 }, `${p.name} đã uống ${PILLS[pill]!.name}.`); });
    on(d, "#try", () => { const way = val("#tw"); again({ type: "trial", id, way }, (r) => toast(r?.match ? `${p.name} hợp hệ ${PATHS[way]}!` : `${p.name} không hợp hệ ${PATHS[way]}.`)); }); on(d, "#way", () => {
      const way = val("#ww");
      if (!(p.way >= 0 && p.realm > 0)) return again({ type: "way", id, way }, "Đã chọn hệ.");
      // Đổi hệ là tán công: mất hết tu vi, nên hỏi lại trước khi làm.
      const c = show(`<h2>Đổi hệ cho ${esc(p.name)}?</h2><p>${esc(p.name)} sẽ bỏ hệ ${PATHS[p.way]}, chuyển sang hệ <b>${PATHS[way]}</b>, tu lại từ Luyện Khí tầng 1 và phải nghỉ 1 năm. Tu vi hiện tại sẽ mất, không lấy lại được.</p><div class="row"><button id="yes" class="danger">Xác nhận đổi hệ</button><button id="no" class="main">Thôi</button></div>`);
      on(c, "#yes", () => again({ type: "way", id, way }, "Đã đổi sang hệ " + PATHS[way] + "."));
      on(c, "#no", () => void openPerson(id));
    });
    on(d, "[data-speed]", (b) => void act({ type: "speed", id, years: Number(b.dataset.speed), count: 1 }).then(async (ok) => { if (!ok) return; try { const n = await src.person(id); const up = n.realmText !== p.realmText && n.power > p.power ? ` Lực chiến +${num(n.power - p.power)}, máu +${num(Math.max(0, n.stats.hp - p.stats.hp))}, công +${num(Math.max(0, n.stats.atk - p.stats.atk))}.` : ""; toast(`${p.name}: ${p.realmText} → ${n.realmText}.${up}`); await openPerson(id); } catch { show(`<h2>${esc(p.name)} đã qua đời</h2><p>Người này gặp thiên kiếp khi đột phá.</p><button data-close class="main">Đóng</button>`); } }));
    on(d, "[data-give]", b => again({ type: "trait", id, trait: Number(b.dataset.give) }, "Đã ban thể chất.")); on(d, "#bye", () => void act({ type: "dismiss", id }, `${p.name} đã rời bộ lạc.`).then((ok) => { if (ok) d.close(); }));
    on(d, "#wed", () => void pick(`Chọn người cưới ${p.name}`, { filter: "single", sort: p.rooted ? "apt" : "age", voc: 0, page: 0 }, (x) => x.sex !== p.sex, (x) => again({ type: "wed", a: id, b: x.id }, "Đã thành gia lập thất.")));
  }
  const STAT_NAMES = [["hp", "Máu", "Sống được bao lâu trong trận"], ["atk", "Công", "Sát thương mỗi đòn"], ["def", "Thủ", "Giảm sát thương nhận vào"], ["eva", "Né", "Né đòn, so với chính xác của địch"], ["acc", "Chính xác", "Đánh trúng, so với né của địch"], ["haste", "Tốc độ", "Ra đòn nhanh, 100 là bình thường"]] as const;
  const statGrid = (p: PersonView) => `<div class="stats-grid">${STAT_NAMES.map(([k, n, t]) => `<span title="${t}"><i>${n}</i><b>${k === "hp" && p.stats.hpNow < p.stats.hp ? `<em class="${p.hurt > R.HEAVY_PCT ? "bad" : ""}">${num(p.stats.hpNow)}</em>/${num(p.stats.hp)}` : num(p.stats[k])}</b></span>`).join("")}</div>${p.hurt ? `<p class="small ${p.hurt > R.HEAVY_PCT ? "bad" : ""}">${p.hurt > R.HEAVY_PCT ? "Bị thương nặng: chưa lên kinh nghiệm, chưa ra trận được." : "Bị thương nhẹ: vẫn tu và ra trận với số máu đang có."} Hồi ${R.HEAL_PCT}% mỗi năm, đầy máu mới đột phá.</p>` : ""}`;
  /** Sau khi đột phá: báo được cộng bao nhiêu máu, công, thủ và lực chiến. */
  async function gained(before: PersonView): Promise<string> {
    try { const n = await src.person(before.id); const diff = ([["power", "Lực chiến"], ["hp", "Máu"], ["atk", "Công"], ["def", "Thủ"]] as const).map(([k, name]) => { const a = k === "power" ? before.power : before.stats[k], b = k === "power" ? n.power : n.stats[k]; return b > a ? `<span><i>${name}</i><b class="good">+${num(b - a)}</b></span>` : ""; }).join(""); return diff ? `<p>${esc(before.realmText)} → <b>${esc(n.realmText)}</b></p><div class="stats-grid">${diff}</div>` : ""; } catch { return ""; }
  }
  function broke(name: string, r: ActionResult["broke"], id: number, extra = "") {
    const text = { up: "Đột phá thành công!", fail: `Đột phá hỏng, mất ${R.FAIL_EXP_PCT}% kinh nghiệm và ${R.FAIL_HP_PCT}% máu. Hồi đầy máu sẽ thử lại, lần sau dễ hơn.`, death: "Thiên kiếp quá nặng, người này đã qua đời." }[r ?? "fail"];
    const d = show(`<h2>${esc(name)}</h2><p class="${r === "up" ? "good" : ""}">${text}</p>${extra}<button id="ok" class="main">Tiếp tục</button>`); on(d, "#ok", () => { if (r === "death") d.close(); else void openPerson(id); });
  }

  // Tu luyện
  function cultPanel(body: HTMLElement) {
    const p = v.paths, tu = v.population.realms, slot = p.slots;
    const sites = PATHS.map((n, k) => slot[k] ? `<div class="man">${icon(k+6)}<span><b>${n}</b><small>Chỗ tu cộng +${R.SITE_SPEED_PCT}% tốc độ cho ${slot[k]} người tu hệ này</small></span></div>` : "").join("");
    body.innerHTML = `<h3>${icon(6)} Hệ tu</h3><p class="hint">Người có linh căn từ ${R.WAY_FROM} tuổi tu được ngay, chọn một trong mười hệ ở hồ sơ từng người. Chùa, đạo quán và các chỗ tu khác chỉ cộng tốc độ tu cho người cùng hệ.</p>${sites}${slot[PATHS.length] ? `<p>Chỗ tu chung cộng +${R.SITE_SPEED_PCT}% cho thêm ${slot[PATHS.length]} người mọi hệ.</p>` : ""}
      <h3 data-join>${icon(29)} Bế quan</h3><p class="hint">Người bế quan tu nhanh gấp đôi khi đủ linh thạch, không làm việc khác.</p>${v.secluded.map((id) => `<button class="line" data-sec="${id}"><span id="sec-${id}">Đang bế quan</span><em>Xem</em></button>`).join("") || `<button id="secpick">Chọn người bế quan</button>`}
      ${brewHtml()}
      ${travelHtml()}
      ${v.proposals.length ? `<h3>Xin cưới</h3>${v.proposals.map((x, k) => `<div class="man"><span><b>${esc(x.a.name)} và ${esc(x.b.name)}</b><small>${esc(sub(x.a))}<br>${esc(sub(x.b))}</small></span><button data-yes="${k}" class="main">Cho cưới</button><button data-no="${k}">Không</button></div>`).join("")}` : ""}
      <h3>Đang ghim ${v.tier.pins.used}/${v.tier.pins.max}</h3>${v.pinned.map((x) => manRow({ ...x, voc: [], row: 0, power: 0 }, x.secluded ? "bế quan" : x.rest ? `nghỉ ${x.rest} năm` : x.way >= 0 ? PATHS[x.way]! : x.rooted ? "chưa có hệ" : "")).join("") || "<p class=\"hint\">Ghim người bạn muốn theo dõi. Người được ghim mới lên cao hơn Trúc Cơ, và chỉ cưới khi bạn đồng ý.</p>"}<button id="seek">Tìm người có linh căn để ghim</button>
      <h3>Cảnh giới</h3><div class="bars">${tu.map((n, k) => k ? `<span>${REALMS[k]}</span><i><u style="width:${(n / Math.max(1, ...tu.slice(1))) * 100}%"></u></i><b>${num(n)}</b>` : "").join("")}</div>`;
    sections(body); travelClicks(body);
    on(body, "[data-brew]", (b) => chooseBrew(Number(b.dataset.brew))); on(body, "[data-mats]", (b) => void buyFor(Number(b.dataset.mats))); on(body, "[data-post]", (b) => { const cell = Number(b.dataset.post); void pick("Ai làm đan sư?", { filter: "cultivators", sort: "realm", voc: 0, page: 0 }, (x) => !x.secluded, (x) => void act({ type: "keeper", cell, id: x.id }, `${x.name} làm đan sư.`).then((ok) => { if (ok) $<HTMLDialogElement>("dialog").close(); })); });
    on(body, "[data-who]", (b) => void openPerson(Number(b.dataset.who))); on(body, "[data-sec]", (b) => void openPerson(Number(b.dataset.sec)));
    for (const id of v.secluded) void src.person(id).then((x) => { const el = body.querySelector(`#sec-${id}`); if (el) el.innerHTML = `${esc(x.name)}<small>${esc(x.realmText)}</small>`; }).catch(() => {});
    on(body, "#secpick", () => void pick("Ai vào bế quan?", { filter: "cultivators", sort: "realm", voc: 0, page: 0 }, (x) => x.way >= 0, (x) => void act({ type: "seclude", id: x.id, on: true }, `${x.name} đã vào bế quan.`).then((ok) => { if (ok) $<HTMLDialogElement>("dialog").close(); })));
    on(body, "#seek", () => { people = { filter: "rooted", sort: "apt", voc: 0, page: 0 }; tab = "people"; panel(); });
    for (const [q, accept] of [["yes", true], ["no", false]] as const) on(body, `[data-${q}]`, (b) => { const x = v.proposals[Number(b.dataset[q])]!; void act({ type: "proposal", a: x.a.id, b: x.b.id, accept }, accept ? "Đã thành gia lập thất." : "Đã từ chối."); });
  }

  // Ra ngoài: lịch luyện, nhiệm vụ, hộ đạo giả (Duc 29/12)
  function travelHtml(): string {
    const x = v.travel, r = x.rules, stars = (n: number) => "★".repeat(n) + "☆".repeat(3 - n);
    const asks = x.asks.map((p) => `<div class="man"><span><button class="link" data-who="${p.id}"><b>${esc(p.name)}</b></button><small>${esc(p.realmText)} · ${p.age} tuổi · đi ${r.years[0]}–${r.years[1]} năm. Đi một mình: ${p.death}% mất mạng, ${p.hurt}% bị thương</small></span><button data-trip-yes="${p.id}" class="main">Cho đi</button><button data-trip-no="${p.id}">Không</button></div>`).join("");
    const trips = x.trips.map((t) => `<div class="man"><span><button class="link" data-who="${t.who.id}"><b>${esc(t.who.name)}</b></button><small>${esc(t.name)} · còn ${t.left} năm${t.guard ? ` · hộ đạo ${esc(t.guard.name)}` : " · đi một mình"}</small></span></div>`).join("");
    const board = x.board.map((m) => `<div class="man"><span><b>${esc(m.name)}</b><small>Cần ${esc(m.needText)} · ${m.years} năm · nguy hiểm ${stars(m.danger)} · ${esc(m.reward)}<br>Đi một mình: ${m.death}% mất mạng, ${m.hurt}% bị thương; hỏng thì bị thương nặng</small></span><button data-mission="${m.slot}" class="main">Cử người</button></div>`).join("");
    return `<h3 data-tab="Ra ngoài">${icon(12, "adventure")} Lịch luyện</h3><p class="hint">Người từ Luyện Khí, đủ ${r.from} tuổi thỉnh thoảng xin ra ngoài lịch luyện. Mỗi năm ở ngoài được thêm ${r.exp}% kinh nghiệm của tầng đang tu, ${r.luck}% gặp cơ duyên mang dược thảo hoặc linh thạch về.</p>${asks || `<p class="hint">Chưa ai xin đi.</p>`}
      <h3 data-join>Đang đi xa</h3>${trips || `<p class="hint">Không ai đang đi xa.</p>`}
      <h3 data-join>Bảng nhiệm vụ gia tộc</h3><p class="hint">Bảng đổi mỗi năm. Thành công ${r.base}%, mỗi cảnh giới cao hơn mức cần +${r.perRealm}%, mỗi bậc nguy hiểm trên một −${r.perDanger}%.</p>${board || `<p class="hint">Năm nay chưa có việc.</p>`}
      <h3 data-join>Hộ đạo giả</h3><p class="hint">Người cảnh giới cao hơn đi kèm để bảo vệ: không mất mạng, nửa phần bị thương, nhiệm vụ dễ thành thêm ${r.guardSuccess}%. Hộ đạo giả cũng vắng mặt suốt chuyến và được ${r.guardExp}% kinh nghiệm tầng của mình.</p>`;
  }
  /** Chọn hộ đạo giả cho người sắp đi, hoặc cho đi một mình. */
  function withGuard(p: { id: number; name: string; realm: number }, go: (guard: number) => void) {
    const d = show(`<h2>Hộ đạo cho ${esc(p.name)}?</h2><p>Hộ đạo giả có cảnh giới cao hơn đi kèm: không mất mạng, nửa phần bị thương, nhiệm vụ dễ thành thêm ${v.travel.rules.guardSuccess}%.</p><button id="gpick" class="main">Chọn hộ đạo giả</button><button id="alone">Đi một mình</button><button data-close>Thôi</button>`);
    on(d, "#alone", () => go(0));
    on(d, "#gpick", () => void pick(`Ai hộ đạo cho ${p.name}?`, { filter: "cultivators", sort: "realm", voc: 0, page: 0 }, (x) => x.realm > p.realm && !x.away && x.id !== p.id && x.age >= R.WORK_FROM, (g) => go(g.id)));
  }
  function travelClicks(body: HTMLElement) {
    const done = (ok: boolean) => { if (ok) $<HTMLDialogElement>("dialog").close(); };
    on(body, "[data-trip-no]", (b) => void act({ type: "ask", id: Number(b.dataset.tripNo), accept: false, guard: 0 }, "Đã từ chối."));
    on(body, "[data-trip-yes]", (b) => { const p = v.travel.asks.find((x) => x.id === Number(b.dataset.tripYes))!; withGuard(p, (guard) => void act({ type: "ask", id: p.id, accept: true, guard }, `${p.name} lên đường lịch luyện.`).then(done)); });
    on(body, "[data-mission]", (b) => { const m = v.travel.board.find((x) => x.slot === Number(b.dataset.mission))!;
      void pick(`Ai làm "${m.name}"? Cần ${m.needText}`, { filter: "cultivators", sort: "realm", voc: 0, page: 0 }, (x) => x.realm >= m.need && !x.away && x.age >= v.travel.rules.from,
        (p) => withGuard(p, (guard) => void act({ type: "mission", slot: m.slot, id: p.id, guard }, `${p.name} nhận nhiệm vụ ${m.name}.`).then(done))); });
  }

  // Luyện đan
  const hours = (years: number) => `${years * 2} giờ`, recipe = (needs: readonly (readonly [number, number])[]) => needs.map(([g, n]) => `${good(g)}${n} ${GOODS[g]!.name.toLowerCase()}`).join(", ");
  function brewHtml(): string {
    const a = v.alchemy, used = a.furnaces.filter((x) => x.brew).length, stock = PILLS.map((x, k) => a.pills[k] ? `<li>${icon(30+k%6)}<b>${x.name} ×${num(a.pills[k]!)}</b><small>${x.note}</small></li>` : "").join("");
    if (!a.furnaces.length && !stock) return `<h3>${icon(30)} Luyện đan</h3><p>${a.slots ? "Chưa có lò. Đặt Đan Phòng từ kho thẻ, rồi chọn loại đan ở đây." : "Mở khi lên Bộ lạc, lúc đó được tặng một Đan Phòng."}</p>`;
    return `<h3>${icon(30)} Luyện đan, ${used}/${a.slots} lò đang dùng</h3>${a.furnaces.map((x) => {
      const pill = x.brew ? PILLS[x.brew.pill]! : undefined, cost = x.lacking.reduce((n, l) => n + l.count * GOODS[l.good]!.price * (l.good === SPIRIT_STONE ? 1 : R.STORE_BUY_PCT / 100), 0);
      const state = !pill ? "Chưa luyện gì" : !x.alchemist ? "Thiếu đan sư nên lò đang nghỉ" : x.brew!.left > 0 ? `Xong sau khoảng ${hours(x.brew!.left)}, thành công ${x.chance}%` : x.lacking.length ? `Thiếu ${x.lacking.map((l) => `${l.count} ${GOODS[l.good]!.name.toLowerCase()}`).join(", ")}` : "Bắt đầu mẻ mới từ năm sau";
      return `<div class="man">${x.brew ? icon(30+x.brew.pill%6) : icon(23,"village")}<span><b>${BUILDINGS.get(x.id)!.name}${pill ? `: ${pill.name}` : ""}</b><small>${state}</small><button class="link" data-post="${x.cell}">${x.alchemist ? `Đan sư ${esc(x.alchemist.name)}, ${esc(x.alchemist.realmText)}` : "Chọn đan sư"}</button></span>${x.lacking.length ? `<button data-mats="${x.cell}">Mua ${num(cost)} bạc</button>` : ""}<button data-brew="${x.cell}"${x.brew ? "" : ' class="main"'}>${x.brew ? "Đổi" : "Chọn đan"}</button></div>`;
    }).join("")}${stock ? `<ul class="traits">${stock}</ul><p>Mở trang của một người để cho uống.</p>` : ""}`;
  }
  function chooseBrew(cell: number) {
    const x = v.alchemy.furnaces.find((f) => f.cell === cell)!, d = show(`<h2>${BUILDINGS.get(x.id)!.name} luyện gì?</h2><p>Lò luyện tiếp loại này tới khi bạn đổi. Hỏng thì mất thời gian và một nửa nguyên liệu. Chỉ hiện loại đan kho đang đủ dược liệu.</p>${PILLS.some((p, k) => p.at === x.id && (v.alchemy.ready.includes(k) || x.brew?.pill === k)) ? "" : `<p class="hint">Kho chưa đủ dược liệu cho loại đan nào của lò này. Chế biến dược thảo, mở rương hoặc mua ở chợ rồi quay lại.</p>`}${PILLS.map((p, k) => p.at === x.id && (v.alchemy.ready.includes(k) || x.brew?.pill === k) ? `<button class="line" data-pill="${k}"${x.brew?.pill === k ? " disabled" : ""}>${icon(30+k%6)}<span><b>${p.name}</b><small>${p.note}</small><small>${recipe(p.needs)} · ${hours(p.years)} một viên</small></span><em>${x.brew?.pill === k ? "Đang luyện" : "Luyện"}</em></button>` : "").join("")}<div class="row">${x.brew ? `<button data-pill="-1">Tắt lò</button>` : ""}<button data-close>Đóng</button></div>`);
    on(d, "[data-pill]", (b) => { const pill = Number(b.dataset.pill); void act({ type: "brew", cell, pill }, pill < 0 ? "Đã tắt lò." : `Lò chuyển sang ${PILLS[pill]!.name}.`).then((ok) => { if (ok) d.close(); }); });
  }
  async function buyFor(cell: number) { for (const l of v.alchemy.furnaces.find((f) => f.cell === cell)?.lacking ?? []) if (!await act(l.good === SPIRIT_STONE ? { type: "buyStone", count: l.count } : { type: "buy", good: l.good, count: l.count }, "Đã mua nguyên liệu.")) return; }

  // Đánh
  const artRow = (id: number, own?: PersonView["arts"][number]) => { const a = ARTS.get(id)!, next = own ? R.SKILL_POINTS[own.level + 1] : undefined, mark = !own ? "" : own.on !== null ? own.on ? " <em>đang vận</em>" : ` <button class="link" data-art="${id}" data-kind="${a.kind}">Vận cuốn này</button>` : ` <em>${SKILL_NAMES[own.level]}${next ? ` ${num(own.points)}/${num(next)}` : ""}</em>`; return `<li class="technique">${manual(a)}<b>${esc(a.name)}</b> <i class="grade g${a.grade}">${ART_KINDS[a.kind]} ${ART_GRADES[a.grade]}</i>${mark}<small>${a.pct ? `${a.pct}% sức, hồi ${a.cd} giây. ` : ""}${esc(a.note)}</small></li>`; };
  type Mate = ClanView["army"]["team"][number];
  /** Đội đang xếp; undefined là chưa mở bảng lần nào. */
  let squad: Mate[] | undefined, stage = 0, retreat = 0, guess = "", asked = "";
  const seats = (): Seat[] => (squad ?? []).map(({ id, row }) => ({ id, row }));
  async function autoSquad() { try { const r = await src.people({ filter: "fighters", sort: "power", voc: 0, page: 0 }); squad = r.people.slice(0, teamMaxOf(chapterOf(stage))); } catch (e) { toast(e instanceof Error ? e.message : String(e)); } if (tab === "war") panel(); }
  function meet(){
    const n=Math.min(v.army.stage,v.army.open-1);
    const enemies=foesOf(n);
    const d=show(`<div class="head"><h2>${esc(stageName(n))}</h2><button data-close>×</button></div>
      <div class="encounter">${[2*n,2*n+1].map(i=>{
        const f=enemies.find(x=>x.name===MONSTERS[i]);
        return `<div>${monsterIcon(i)}<b>${MONSTERS[i]}</b><small>${roleText(i)}</small>${f?`<small>Máu ${f.hp} · Công ${f.atk} · Thủ ${f.def}</small>`:""}</div>`;
      }).join("")}</div>
      <p>${enemies.length} địch · Lực chiến ${num(foePower(n))}</p>
      <button id="prepare-fight" class="main wide">Chọn đội xuất chiến</button>`);
    on(d,"#prepare-fight",()=>{d.close();stop();stage=n;tab="war";panel();});
  }
  function warPanel(body: HTMLElement) {
    const a = v.army, last = Math.min(a.stage, a.open - 1);
    if (squad === undefined) { stage = last; retreat = a.retreat; squad = a.team; if (!squad.length) void autoSquad(); }
    stage = Math.min(stage, last); const c = chapterRow(chapterOf(stage)), max = teamMaxOf(chapterOf(stage)), foes = new Map<string, number>(); for (const f of foesOf(stage)) foes.set(f.name, (foes.get(f.name) ?? 0) + 1);
    const again = stage < a.stage, mine = squad.reduce((n, p) => n + p.power, 0), locked = a.stage >= a.open, boss = isBoss(stage), ch = chapterOf(stage), times = again ? 1 / R.REPLAY_DIV : boss ? R.BOSS_TIMES : 1, gift = [!again && `${good(35)}${rewardOf(R.STAGE_GOLD, ch) * times} vàng`, `${good(34)}${num(Math.floor(rewardOf(R.STAGE_SILVER, ch) * times))} bạc`, `${good(16)}${Math.floor(rewardOf(R.STAGE_STONES, ch) * times)} linh thạch`, `${good(14)}${Math.floor(rewardOf(R.STAGE_HERBS, ch) * times)} dược liệu`, `${icon(25)}${again ? `${R.REPLAY_BOOK_PCT}% ra ` : ""}một cuốn công pháp`].filter(Boolean).join(", ");
    body.innerHTML = `${locked ? `<p class="note">Đã qua hết ải của cấp này. Lên ${TIER_NAMES[v.tier.index + 1] ?? "cấp tiếp theo"} để mở chương mới.</p>` : ""}
      <div class="row pager"><button id="prev"${stage ? "" : " disabled"} aria-label="Ải trước">‹</button><span><b>${esc(stageName(stage))}</b><small>${again ? "Đã thắng" : boss ? (isTierBoss(stage) ? "Ải thăng cấp" : "Ải trùm") : "Chưa đánh"}</small></span><button id="next"${stage < last ? "" : " disabled"} aria-label="Ải sau">›</button></div>
      <button class="scout-mobs" id="monster-book">${monsterIcon(stage*2)}<b>Sổ quái · 100 loài</b>${monsterIcon(stage*2+1)}</button>
      <button class="wide" id="effects">Diễn võ · Xem thử chiêu thức</button>
      <p>${esc(c.text)} Địch: ${[...foes].map(([n, k]) => `${k} ${esc(n)}`).join(", ")}. Lực chiến địch ${num(foePower(stage))}.</p><p class="loot">Thưởng: ${gift}, ${essenceReward(!again, isBoss(stage))} linh phách.${again ? "" : " Thêm một trang bị khi thắng lần đầu."}${again ? " Đánh lại bao nhiêu lần cũng được, miễn người ra trận còn đủ máu." : ""}</p>
      <h3 data-join>Đội ${squad.length}/${max}, lực chiến ${num(mine)}</h3>${squad.map((p, k) => `<div class="man">${portrait(p)}<span><button class="link" data-who="${p.id}">${esc(p.name)}</button><small>${armBadge(p)}${esc(p.way >= 0 && p.realm ? `${PATHS[p.way]} · ${p.realmText}` : p.soldier ? `Lính ${p.soldier.toLowerCase()}` : "Dân")} · lực chiến ${num(p.power)}</small></span><select data-row="${k}" aria-label="Chỗ đứng của ${esc(p.name)}">${ROWS.map((n, r) => `<option value="${r}"${r === p.row ? " selected" : ""}>${n}</option>`).join("")}</select><button data-drop="${k}" aria-label="Bỏ ${esc(p.name)}">×</button></div>`).join("") || "<p>Chưa có ai trong đội.</p>"}
      <div class="row acts"><button id="add"${squad.length < max ? "" : " disabled"}>Thêm người</button><button id="best">Chọn ${max} người lực chiến cao nhất</button></div>
      <label class="note">Tự lui khi máu còn dưới<select id="ret">${R.RETREATS.map((n) => `<option value="${n}"${n === retreat ? " selected" : ""}>${n ? `${n}%` : "Không lui, đánh tới cùng"}</option>`).join("")}</select></label>
      <p id="guess">${guess && asked === key() ? guess : squad.length ? "Đang đánh thử…" : ""}</p><button id="fight" class="main wide"${squad.length && squad.length <= max ? "" : " disabled"}>${squad.length > max ? `Ải này chỉ đi ${max} người` : "Xuất quân"}</button>
      <p>Đánh xong, ai mất máu thì giữ số máu còn lại và hồi ${R.HEAL_PCT}% mỗi năm. Mất trên ${R.HEAVY_PCT}% máu là bị thương nặng: không ra trận, không lên kinh nghiệm cho tới khi hồi lại. Người gục có ${R.FALL_DEATH_PCT}% chết thật, còn lại về với ${R.DOWN_LEFT_PCT}% máu. Nhân vật quay ra không chết.</p>
      <h3>${icon(25)} Công pháp</h3><p>Phẩm Phàm đúng hệ ai cũng có sẵn. Cuốn khác quay hũ, đánh ải hoặc do người từ Trúc Cơ viết, vào túi đồ; truyền cho ai thì túi bớt 1 cuốn, người đó tu khi đủ cảnh giới. Chiêu dùng nhiều trong trận thì mạnh dần, tối đa 150% sức.</p>${v.writers.list.map((x) => `<button class="line" data-who="${x.who.id}"><span>${esc(x.who.name)}<small>Viết sách ${PATHS[x.who.way]} phẩm ${ART_GRADES[x.grade]}, còn ${x.years} năm</small></span><em>Xem</em></button>`).join("")}${a.books.length ? `<details><summary>${a.books.length} cuốn trong túi</summary><ul class="traits">${[...new Set(a.books)].map((id) => artRow(id).replace("<b>", `<b>${PATHS[ARTS.get(id)!.path]} · `).replace("</b>", ` ×${a.books.filter((y) => y === id).length}</b>`)).join("")}</ul></details>` : ""}`;
    sections(body, "Ải");
    const go = (d: number) => { stage += d; squad = squad!.slice(0, teamMaxOf(chapterOf(stage))); panel(); };
    on(body, "#prev", () => go(-1)); on(body, "#next", () => go(1)); on(body, "#best", () => void autoSquad()); on(body, "[data-who]", (b) => void openPerson(Number(b.dataset.who)));
    on(body, "[data-drop]", (b) => { squad!.splice(Number(b.dataset.drop), 1); panel(); }); body.querySelectorAll<HTMLSelectElement>("[data-row]").forEach((s) => { s.onchange = () => { squad![Number(s.dataset.row)]!.row = Number(s.value); panel(); }; });
    $<HTMLSelectElement>("#ret").onchange = (e) => { retreat = Number((e.target as HTMLSelectElement).value); panel(); };
    on(body, "#add", () => void pick("Ai đi đánh ải?", { filter: "fighters", sort: "power", voc: 0, page: 0 }, (x) => !squad!.some((p) => p.id === x.id), (x) => { squad!.push(x); $<HTMLDialogElement>("dialog").close(); panel(); }));
    on(body, "#fight", () => {
      // Chụp đội hình trước khi nhận kết quả để cả người đã ngã xuống vẫn có đúng ảnh.
      const team=(squad??[]).slice();
      void act({type:"fight",stage,team:seats(),retreat},r=>{if(r?.battle)theatre(r.battle,r,team);});
    });
    on(body,"#effects",()=>{
      const d=show(`<div class="head"><h2>Diễn võ</h2><button data-close>×</button></div><canvas width="640" height="360" style="width:100%;border-radius:14px"></canvas>
        <select class="wide" aria-label="Nhóm chiêu thức"></select><div class="chests moves"></div><p class="effect-note"></p><a href="./dien-vo.html" target="_blank" rel="noopener">Xem toàn bộ 46 hiệu ứng ↗</a>`);
      rehearsal(d);
    });
    const openBook=(region:number)=>{
      const d=show(monsterBook(region,a.stage));
      on(d,"[data-region]",b=>openBook(Number(b.dataset.region)));
    };
    on(body,"#monster-book",()=>openBook(Math.floor(stage*2/25)));
    if (squad.length && asked !== key() && !root.querySelector("dialog[open]")) void tryOut();
  }
  const key = () => JSON.stringify([stage, retreat, v.version, seats()]);
  /** Lấy chỉ số hai bên rồi đánh thử trên máy này, để biết cơ hội trước khi xuất quân. */
  async function tryOut() {
    const mine = asked = key(); guess = "";
    try { const o = await odds(await src.scout(stage, seats(), retreat),20,()=>asked===mine && tab==="war" && !root.querySelector("dialog[open]")); if (asked !== mine || tab!=="war" || root.querySelector("dialog[open]")) { if (asked===mine) asked=""; return; } guess = `Đánh thử 20 trận: <b class="${o.win >= 60 ? "good" : "bad"}">thắng ${o.win}%</b>, mỗi trận khoảng ${o.hurt.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} người phải lui, ${o.fallen.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} người gục.`; }
    catch (e) { if (asked !== mine) return; guess = esc(e instanceof Error ? e.message : String(e)); }
    const el = root.querySelector("#guess"); if (el && tab === "war") el.innerHTML = guess;
  }
  function theatre(r: StageResult, all: ActionResult, team:Mate[]) {
    const d = show(`<h2>${esc(stageName(r.stage))}</h2><canvas class="arena" role="img" aria-label="Trận đánh đang diễn ra"></canvas><div class="row" id="ctl"><button data-speed="1" aria-pressed="true">×1</button><button data-speed="2">×2</button><button data-speed="4">×4</button><button id="skip" class="main">Xem kết quả</button></div><div id="end"></div>`); d.classList.add("fight");
    asked = ""; map.combat(true); let film: Show | undefined; after = () => { map.combat(false); film?.stop(); d.classList.remove("fight"); squad = undefined; panel(); };
    film = watch(d.querySelector<HTMLCanvasElement>(".arena")!, r.setup, team, () => {
      const fate = { hurt: (n: number) => `lui về, còn ${n}% máu`, down: (n: number) => `gục, về với ${n}% máu`, dead: () => "đã hy sinh" }, gifts = (all.prizes ?? []).flat().map((x) => x.kind === "essence" ? x.count + " linh phách" : x.kind === "gear" ? gearPrize(x.code) : x.kind === "gold" ? `${good(35)}${num(x.count)} vàng` : x.kind === "silver" ? `${good(34)}${num(x.count)} bạc` : x.kind === "goods" ? `${good(x.good)}${num(x.count)} ${GOODS[x.good]!.name.toLowerCase()}` : "").filter(Boolean), books = (all.prizes ?? []).flat().flatMap((x) => x.kind === "book" ? [x.id] : []);
      d.querySelector("#ctl")!.remove(); const end = d.querySelector<HTMLElement>("#end")!;
      end.innerHTML = `<h2 class="${r.win ? "good" : "bad"}">${r.win ? "Thắng trận" : "Phải rút về"}</h2>${r.win && r.first && isBoss(r.stage) ? `<p>Đã qua ải thăng cấp${v.next ? `. Đủ các điều kiện còn lại thì sang năm lên ${esc(v.next.name)}` : ""}.</p>` : ""}${gifts.length ? `<p>Nhận ${gifts.join(", ")}.</p>` : ""}${books.length ? `<ul class="traits">${books.map((id) => artRow(id)).join("")}</ul>` : ""}${r.losses.length ? `<ul class="plain">${r.losses.map((x) => `<li class="${x.fate === "dead" ? "bad" : ""}">${esc(x.name)} ${fate[x.fate](x.hp)}</li>`).join("")}</ul>` : "<p>Không ai bị thương.</p>"}${r.win ? "" : "<p>Thử thêm người tu cao hơn, đổi chỗ đứng, hoặc nuôi quân thêm vài năm.</p>"}<button data-close class="main">Tiếp tục</button>`;
      on(end, "[data-close]", () => d.close()); end.scrollIntoView({ block: "nearest" });
    });
    on(d, "[data-speed]", (b) => { film!.speed = Number(b.dataset.speed); d.querySelectorAll("[data-speed]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); }); on(d, "#skip", () => film!.skip());
  }

  // Quay
  let tier=0, summoning=false;
  /** Tỉ lệ trên mỗi lượt quay hũ: từng nhóm rồi chia tiếp theo phẩm, lấy thẳng từ cấu hình. */
  function huOdds(): string {
    const P = R.PULL_PERMILLE, pct = (x: number) => `${(Math.round(x * 100) / 100).toLocaleString("vi")}%`, split = (base: number, w: readonly number[], names: readonly string[]) => { const s = w.reduce((a, b) => a + b, 0); return w.map((x, i) => x ? `<li>${names[i]}<b>${pct((base * x) / s / 10)}</b></li>` : "").join(""); };
    const traits = [...TRAITS.values()].filter((t) => t.kind !== 2), tw = [traits.filter((t) => !t.holy).reduce((n, t) => n + t.weight, 0), traits.filter((t) => t.holy).reduce((n, t) => n + t.weight, 0)];
    const group = (name: string, k: number, inner = "") => `<h4>${name}<b>${pct(P[k]! / 10)}</b></h4>${inner ? `<ul class="odds-sub">${inner}</ul>` : ""}`;
    return `<div class="odds-list">${group("Hàng hóa", 0)}${group("Bạc", 1)}${group("Nguyên liệu đan", 2, `<li>Khai Ngộ Đan (Ngộ tính +${R.PILL_WIT})<b>${pct((P[2]! * R.WIT_PILL_PCT) / 1000)}</b></li><li>Dược liệu, linh dược, linh thạch<b>${pct((P[2]! * (100 - R.WIT_PILL_PCT)) / 1000)}</b></li>`)}${group("Thẻ công trình", 3, split(P[3]!, R.GRADE_PERMILLE, GRADES))}${group("Nhân vật", 4, split(P[4]!, R.HERO_PERMILLE, HERO_GRADES))}${group("Thẻ tăng tốc 1 năm", 5)}${group("Thẻ tăng tốc 5 năm", 6)}${group("Thẻ thể chất", 7, split(P[7]!, tw, ["Thể chất thường", "Thánh thể"]))}${group("Công pháp", 8, split(P[8]!, R.BOOK_PERMILLE, ART_GRADES))}${group("Chìa, thẻ vườn, linh phách", 9, split(P[9]!, R.HU_ITEMS.map((x) => x[2]), R.HU_ITEMS.map((x) => `${ITEMS[x[0]]} ×${x[1]}`)))}</div>`;
  }
  function pullPanel(body: HTMLElement) {
    const g = v.gacha, m = v.money, afford = g.free + Math.floor(m.gold / g.cost);
    body.innerHTML = `${v.bag?.draws?`<div class="row"><button data-altar="0" class="${summoning?"":"main"}">Vòng quay</button><button data-altar="1" class="${summoning?"main":""}">Triệu hồi</button></div>`:""}
      ${summoning?summonMenu(v):""}<div ${summoning?"hidden":""}>${v.bag?drawMenu(v,tier):""}<div ${tier?"hidden":""}><h3>${icon(27)} Quà trong hũ</h3><p class="sum"><b>${g.cost}</b> vàng/lượt · <b>${g.items}</b> món${g.free ? ` · <b class="good">${g.free}</b> lượt miễn phí` : ""}</p>
      <div class="row"><button data-pull="1" class="main"${afford ? "" : " disabled"}>Quay 1 lượt</button><button data-pull="10"${afford >= 10 ? "" : " disabled"}>Quay 10 lượt</button></div>
      <details><summary>Tỉ lệ từng món</summary>${huOdds()}</details>
      </div></div><h3>Rương miễn phí</h3><div class="man">${icon(27)}<span><b>Rương dân sinh ×${v.chests.home}</b><small class="hint">Nhà, ruộng và công trình cơ bản. Có thêm mỗi ${R.HOME_CHEST_YEARS} năm.</small></span><button id="home" class="main"${v.chests.home ? "" : " disabled"}>Mở</button></div>
      <div class="man">${icon(4)}<span><b>Rương nghề ×${v.chests.trade}</b><small class="hint">${R.TRADE_CHEST_CARDS} thẻ, ít nhất ${R.TRADE_CHEST_CHAIN} thẻ theo mặt hàng bạn chọn. Có thêm mỗi ngày thật.</small></span></div><div class="row"><select id="good" aria-label="Mặt hàng">${GOODS.map((x, k) => k > 2 ? `<option value="${k}">${x.name}</option>` : "").join("")}</select><button id="trade" class="main"${v.chests.trade ? "" : " disabled"}>Mở</button></div>
      <h3>Đổi bạc lấy vàng</h3><p>1 vàng giá ${m.goldPrice} bạc. Hôm nay còn đổi được ${m.goldLeftToday} vàng.</p><button id="gold"${Math.min(m.goldLeftToday, Math.floor(m.silver / m.goldPrice)) ? "" : " disabled"}>Đổi ${Math.min(m.goldLeftToday, Math.floor(m.silver / m.goldPrice))} vàng</button>
      <h3 data-join>${icon(29)} Thẻ đang có</h3><p>${v.speedCards.map((s) => `${icon(29)}Tăng tốc ${s.years} năm ×${s.count}`).join(", ")}. Mở một người đang tu để dùng.</p>${traitTags(v.traitCards)}`;
    sections(body, "Quay");
    on(body,"[data-altar]",b=>{summoning=b.dataset.altar==="1";pullPanel(body);body.scrollTop=0;});
    on(body,"[data-summon]",b=>{
      const pool=b.dataset.summon==="0"?0:1, times=b.dataset.times==="1"?1:5;
      void act({type:"summon",pool,times},r=>prizes(pool?"Trang bị nhận được":"Nhân tài gia nhập",r));
    });
    on(body,"[data-tier]", b=>{tier=Number(b.dataset.tier);pullPanel(body);body.scrollTop=0;});
    on(body,"[data-festival]",()=>void act({type:"festival"},"Đã nhận chìa Tử Kim."));
    const turn = (times:number) => {
      const chosen=tier;
      void act(chosen?{type:"chest",tier:chosen}:{type:"pull",times},r=>{
        // Quay hũ 1 lượt mà trúng ô vòng quay thì cho xem vòng quay; còn lại hiện danh sách quà, mỗi lượt 1 món.
        const sectors=chosen?r?.sectors:undefined;
        if(!sectors?.length) return prizes("Quay được",r);
        const d=show(spinResult(chosen,sectors));
        const disc=d.querySelector<HTMLElement>(".disc")!;
        const angle=1440-45*sectors[0]!;
        disc.style.transform="rotate("+angle+"deg)";
        const anim=disc.animate([{transform:"rotate(0deg)"},{transform:disc.style.transform}],{duration:matchMedia("(prefers-reduced-motion: reduce)").matches?1:1450,easing:"cubic-bezier(.14,.63,.15,1)"});
        const won=d.querySelector<HTMLElement>(".won")!;
        won.hidden=true;
        anim.onfinish=()=>{won.hidden=false;};
        on(d,"#collect",()=>d.close());
      });
    };
    on(body,"[data-chest]",()=>turn(1));
    on(body,"[data-pull]",b=>turn(Number(b.dataset.pull))); on(body, "#home", () => void act({ type: "homeChest" }, (r) => prizes("Rương dân sinh", r)));
    on(body, "#trade", () => void act({ type: "tradeChest", good: Number($<HTMLSelectElement>("#good").value) }, (r) => prizes("Rương nghề", r))); on(body, "#gold", () => void act({ type: "buyGold", count: Math.min(m.goldLeftToday, Math.floor(m.silver / m.goldPrice)) }, "Đã đổi vàng."));
  }
  function prizes(title: string, r: ActionResult | null) {
    const list = (r?.prizes ?? []).flat(), white = new Map<string, number>(); if (!list.length) return;
    // Hàng hóa và bạc gộp lại một dòng, món đáng xem hiện riêng.
    for (const x of list) if (x.kind === "goods") white.set(GOODS[x.good]!.name, (white.get(GOODS[x.good]!.name) ?? 0) + x.count); else if (x.kind === "silver") white.set("Bạc", (white.get("Bạc") ?? 0) + x.count);
    const item = (cls: string, img: string, name: string, small: string, who = "") => `<div class="prize ${cls}"${who}>${img}<b>${esc(name)}</b><small>${esc(small)}</small></div>`;
    const d = show(`<h2>${title}</h2><div class="prizes">${list.map((x) => {
      if(x.kind==="gear"){
        const info=gearInfo(x.code);
        return item((info.fine?"g4":"g2")+" summoned",icon(info.image,"gear"),info.name,info.text);
      }
      if (x.kind === "building") { const b = BUILDINGS.get(x.id)!; return item(`g${x.grade}`, `<img alt="" src="${map.icon(b.id, 1)}">`, b.name, GRADES[x.grade]!); }
      if (x.kind === "hero") return `<button class="prize g${x.grade + 1}" data-who="${x.id}"><span class="glyph">…</span><b>Người mới</b><small>${HERO_GRADES[x.grade]}</small></button>`;
      if (x.kind === "speed") return item("g2", icon(29), `Tăng tốc ${x.years} năm`, "Thẻ tăng tốc"); if (x.kind === "trait") return traitTags([x]);
      if (x.kind === "pill") return item("g3", icon(30 + x.pill % 6), PILLS[x.pill]!.name, `×${num(x.count)} · ${PILLS[x.pill]!.note.split(".")[0]}`);
      if (x.kind === "item") { const w = itemPrize(x.id); return item(x.id === 1 || x.id === 6 ? "g2" : "g1", w.image, w.name, `×${num(x.count)}`); }
      if (x.kind === "book") { const a = ARTS.get(x.id)!; return item(`g${a.grade}`, manual(a), a.name, `Công pháp ${ART_GRADES[a.grade]} · ${PATHS[a.path]}, vào túi`); } return "";
    }).join("")}${[...white].map(([n,k]) => item("",good(n === "Bạc" ? 34 : GOODS.findIndex(g => g.name === n)),n,`×${num(k)}`)).join("")}</div><button data-close class="main">Nhận</button>`);
    d.querySelectorAll<HTMLElement>("[data-who]").forEach((b) => { b.onclick = () => void openPerson(Number(b.dataset.who)); void src.person(Number(b.dataset.who)).then((p) => { b.querySelector("b")!.textContent = p.name; b.querySelector(".glyph")!.outerHTML = portrait(p) || icon(1); b.querySelector("small")!.textContent = `${p.hero} · ${p.root}, tư chất ${p.apt}`; }).catch(() => {}); });
  }

  // Sổ: việc cần làm, nhiệm vụ, nghề, hàng hóa, cài đặt
  let jobs: Record<JobKey, number> | undefined;
  function bookPanel(body: HTMLElement) {
    body.innerHTML = `<h3 data-tab="Thành tựu">Thành tựu · ${v.quests.filter(q=>q.done).length}/${v.quests.length}</h3><h3 data-join>Cột mốc</h3>${v.quests.map(questRow("quest")).join("") || "<p>Đã nhận hết.</p>"}<h3 data-join>Đã đạt</h3><div class="achieved">${v.quests.filter(q=>q.claimed).map(q=>`<span>✓ ${esc(q.name)}</span>`).join("")}</div>${v.todo.length ? `<h3>Việc cần bạn</h3><ul class="plain">${v.todo.map((t) => `<li>${esc(t.text)}</li>`).join("")}</ul>` : ""}`;
    sections(body, "Thành tựu");
    on(body, "[data-quest]", (b) => void act({ type: "quest", index: Number(b.dataset.quest) }, (r) => r?.prizes ? prizes("Phần thưởng", r) : toast("Đã nhận thưởng.")));
  }
  // Chợ đen
  const quote = (o: { price: number; count: number; merchant: boolean } | null) => o ? `${num(o.price)} bạc<small>${num(o.count)} món${o.merchant ? ", thương nhân" : ""}</small>` : "–";
  async function openMarket(m?: MarketView): Promise<void> {
    try { m ??= await src.market(); } catch (e) { toast(e instanceof Error ? e.message : String(e)); return; }
    const board = m, rows = m.goods.map((x) => ({ ...x, have: v.goods[x.good]!.have })).sort((a, b) => Number(b.have > 0) - Number(a.have > 0) || a.good - b.good);
    const d = show(`<div class="head"><h2>Chợ đen</h2><button data-close aria-label="Đóng">×</button></div>${m.closed ? `<p class="note">${esc(m.closed)}</p>` : `<p>Hôm nay mua bán được thêm ${num(m.left)}/${num(m.quota)} bạc. Người bán chịu phí ${m.fee}%.${m.players ? "" : " Bản chơi thử chỉ có thương nhân của game."}</p>
      ${m.players ? `<h3>Lệnh của bạn ${m.orders.length}/${m.slots}</h3>${m.orders.map((o) => `<div class="man"><span><b>${o.side === "sell" ? "Bán" : "Mua"} ${num(o.amount)} ${GOODS[o.good]!.name.toLowerCase()}</b><small>Giá ${num(o.price)} bạc, còn ${Math.max(1, Math.ceil((o.expiresAt - v.now) / 3600000))} giờ</small></span><button data-cancel="${o.id}">Hủy</button></div>`).join("") || "<p>Chưa treo lệnh nào.</p>"}` : ""}
      <table class="board"><thead><tr><th>Hàng</th><th>Mua vào</th><th>Bán ra</th></tr></thead><tbody>${rows.map((x) => `<tr data-trade="${x.good}"><td><button class="link">${good(x.good)}${GOODS[x.good]!.name}</button><small>có ${num(x.have)}</small></td><td>${quote(x.ask)}</td><td>${quote(x.bid)}</td></tr>`).join("")}</tbody></table>`}`);
    on(d, "[data-trade]", (b) => haggle(board, Number(b.dataset.trade)));
    on(d, "[data-cancel]", (b) => void deal({ type: "cancel", id: Number(b.dataset.cancel) }));
  }
  const deal = (a: MarketAction) => run(() => src.deal(a), (r) => {
    update(r.clan); const x = r.result, silver = x ? num(Math.floor(x.silver / 100)) : "";
    toast(!x ? "Đã xong." : [x.done && (x.side === "buy" ? `Đã mua ${num(x.done)}, trả ${silver} bạc` : `Đã bán ${num(x.done)}, nhận ${silver} bạc`), x.posted && `treo ${num(x.posted)} chờ người ${x.side === "buy" ? "bán" : "mua"}`].filter(Boolean).join(", ") + "."); void openMarket(r.market);
  });
  function haggle(m: MarketView, good: number) {
    const x = m.goods.find((g) => g.good === good)!, have = v.goods[good]!.have;
    const d = show(`<h2>${icon(good, "goods")}${GOODS[good]!.name}</h2><p>Đang có ${num(have)}, kho chứa ${num(v.goods[good]!.cap)}. Giá được đặt từ ${num(x.low)} tới ${num(x.high)} bạc.</p><p>${x.ask ? `Rẻ nhất đang bán: ${num(x.ask.price)} bạc, ${num(x.ask.count)} món.` : "Chưa có ai bán."} ${x.bid ? `Trả cao nhất: ${num(x.bid.price)} bạc, ${num(x.bid.count)} món.` : "Chưa có ai hỏi mua."}</p>
      <label>Số lượng<input id="mn" type="number" inputmode="numeric" min="1" value="${Math.max(1, Math.min(have || 10, x.bid?.count ?? 10))}"></label><label>Giá mỗi món<input id="mp" type="number" inputmode="numeric" min="${x.low}" max="${x.high}" value="${(have ? x.bid : x.ask)?.price ?? GOODS[good]!.price}"></label>
      ${m.players ? `<label class="switch"><input type="checkbox" id="mq" checked><span>Treo phần chưa khớp<small>Chờ tối đa ${R.MARKET_DAYS} ngày, bạn vắng vẫn chạy.</small></span></label>` : ""}<p>Giá bạn đặt là mức mua cao nhất hoặc bán thấp nhất. Có giá tốt hơn thì khớp giá đó trước.</p>
      <div class="row"><button id="mbuy">Mua</button><button id="msell" class="main">Bán</button></div><button id="mback">Quay lại</button>`);
    const read = (q: string) => Number(d.querySelector<HTMLInputElement>(q)!.value); on(d, "#mback", () => void openMarket(m));
    for (const side of ["buy", "sell"] as const) on(d, `#m${side}`, () => { const count = read("#mn"), price = read("#mp"); if (!Number.isInteger(count) || count < 1 || !Number.isInteger(price) || price < 1) return toast("Nhập số lượng và giá là số nguyên từ 1 trở lên."); void deal({ type: "trade", side, good, count, price, post: d.querySelector<HTMLInputElement>("#mq")?.checked ?? false }); });
  }
  function trade(k: number) {
    const g = GOODS[k]!, x = v.goods[k]!, buy = (g.price * R.STORE_BUY_PCT) / 100, sell = (g.price * R.STORE_SELL_PCT) / 100;
    const d = show(`<h2>${good(k)}${g.name}</h2><p>Đang có ${num(x.have)}, kho chứa ${num(x.cap)}. Mua ${num(buy)} bạc, bán ${sell.toLocaleString("vi-VN")} bạc mỗi đơn vị.</p><label>Số lượng<input id="n" type="number" inputmode="numeric" min="1" value="${Math.max(1, Math.floor(x.have / 2))}"></label><div class="row"><button id="buy">Mua</button><button id="sell" class="main">Bán</button></div><button data-close>Đóng</button>`);
    for (const type of ["buy", "sell"] as const) on(d, "#" + type, () => { const count = Number(d.querySelector<HTMLInputElement>("#n")!.value); if (!Number.isInteger(count) || count < 1) return toast("Nhập số lượng từ 1 trở lên."); void act({ type, good: k, count }, type === "buy" ? "Đã mua." : "Đã bán.").then((ok) => { if (ok) trade(k); }); });
  }

  // Thông báo: chia chuyện theo nhóm để mở theo tab.
  const NEWS_TABS: [string, readonly string[]][] = [["Dân", ["birth", "wedding", "propose", "death", "lapse"]], ["Tu luyện", ["realm", "failed", "genius", "sign", "found", "book"]], ["Ra ngoài", ["ask", "back", "fell", "luck"]], ["Chiến đấu", ["fallen", "stage", "summon"]], ["Làng", ["tier", "hunger", "drought", "raid"]]];
  type News = { year: number; kind: string; text: string; id?: number | null };
  const newsKey = () => "gq-tin-" + v.name;
  /** Lưu chuyện mới vào máy để icon thông báo xem lại được, giữ 200 chuyện gần nhất. */
  function keepNews(): void {
    const r = v.report; if (!r?.events.length) return;
    let old: News[] = []; try { old = JSON.parse(localStorage.getItem(newsKey()) ?? "[]") as News[]; } catch { old = []; }
    const seen = new Set(old.map((e) => e.year + "|" + e.text)), add = r.events.filter((e) => !seen.has(e.year + "|" + e.text)).map((e) => ({ year: e.year, kind: e.kind, text: e.text, id: e.id }));
    if (!add.length) return;
    // Tin mới nhất lên đầu: chuyện mới thêm đứng trước chuyện cũ cùng năm.
    const all = [...add.reverse(), ...old].sort((x, y) => y.year - x.year).slice(0, 200);
    localStorage.setItem(newsKey(), JSON.stringify(all)); localStorage.setItem(newsKey() + "-moi", "1");
  }
  const readNews = (): News[] => { try { return JSON.parse(localStorage.getItem(newsKey()) ?? "[]") as News[]; } catch { return []; } };
  const newsList = (list: readonly News[], kinds?: readonly string[]) => { const xs = kinds ? list.filter((e) => kinds.includes(e.kind)) : list; return xs.length ? `<ol class="news news-box">${xs.map((e) => `<li class="${e.kind}"${e.id ? ` data-news-who="${e.id}" role="button" tabindex="0" title="Mở hồ sơ"` : ""}><b>Năm ${e.year}</b> ${esc(e.text)}</li>`).join("")}</ol>` : `<p class="news-box">Chưa có chuyện gì.</p>`; };
  /** Màn thông báo từ icon: các tab Tất cả, Dân, Tu luyện, Chiến đấu, Làng. */
  /** Bấm một tin có gắn người thì mở hồ sơ người đó (Duc 29/12). */
  const newsClicks = (d: HTMLElement) => d.querySelectorAll<HTMLElement>("[data-news-who]").forEach((li) => { li.onclick = () => void openPerson(Number(li.dataset.newsWho)); li.onkeydown = (e) => { if (e.key === "Enter") li.click(); }; });
  /** Chấm đỏ trên icon thông báo khi có chuyện chưa xem. */
  function dot(): void { const i = document.querySelector<HTMLElement>("#news i"); if (i) i.hidden = !localStorage.getItem(newsKey() + "-moi"); }
  function newsDialog(): void {
    keepNews(); localStorage.removeItem(newsKey() + "-moi"); dot();
    const list = readNews();
    const d = show(`<div class="head news-dlg"><h2>Thông báo</h2><button data-close aria-label="Đóng">×</button></div><div class="dlg-tabs"><h3 data-tab="Tất cả">Tất cả</h3>${newsList(list)}${NEWS_TABS.map(([n, kinds]) => `<h3 data-tab="${n}">${n}</h3>${newsList(list, kinds)}`).join("")}</div>`);
    tabify(d.querySelector<HTMLElement>(".dlg-tabs")!, "Tất cả", "news"); newsClicks(d);
  }
  function report() {
    const r = v.report; if (!r || !r.years || $<HTMLDialogElement>("dialog").open) return;
    const art: Record<string,string> = { Lúa:good(0), Gỗ:good(1), Đá:good(2), Bạc:good(34), "Đan luyện được":icon(34) };
    const c = r.change, fact = (name: string, value: string, small = "") => `<div><dt>${art[name] ?? ""}${name}</dt><dd>${value}</dd>${small ? `<small>${small}</small>` : ""}</div>`; seenYear = r.toYear;
    const d = show(`<h2>${r.years} năm đã trôi qua</h2><p>Năm ${r.fromYear} đến năm ${r.toYear}${r.tier.from === r.tier.to ? "" : ` · từ ${esc(r.tier.from)} lên ${esc(r.tier.to)}`}</p>
      <div class="dlg-tabs"><h3 data-tab="Tổng quan">Tổng quan</h3><dl class="facts">${fact("Dân", num(r.population.to), signed(r.population.to - r.population.from))}${fact("Sinh ra", num(r.births))}${fact("Qua đời", num(r.deaths), r.starved ? `<span class="bad">${num(r.starved)} vì đói</span>` : "")}${fact("Người mới đến", num(r.settlers))}${fact("Đám cưới", num(r.weddings))}${fact("Xây xong", num(r.built))}${r.market ? fact("Bán ở chợ đen", `${num(r.market)} bạc`) : ""}${r.pills || r.burst ? fact("Đan luyện được", num(r.pills), r.burst ? `${num(r.burst)} mẻ hỏng` : "") : ""}${fact("Lúa", signed(c.food))}${fact("Gỗ", signed(c.wood))}${fact("Đá", signed(c.stone))}${fact("Bạc", signed(c.silver))}</dl>
      ${NEWS_TABS.map(([n, kinds]) => `<h3 data-tab="${n}">${n}</h3>${newsList([...r.events].reverse(), kinds)}`).join("")}</div><button data-close class="main">Tiếp tục</button>`);
    secTab.report = 0; tabify(d.querySelector<HTMLElement>(".dlg-tabs")!, "Tổng quan", "report"); newsClicks(d);
  }


  try { await enter(); } catch (e) { if (src.trial) throw e; login(); if (!(e instanceof ApiError) || e.status !== 401) $(".error").textContent = e instanceof Error ? e.message : String(e); }
}

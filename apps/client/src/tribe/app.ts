/** Màn hình chơi bộ lạc: bản đồ, thanh tài nguyên và bốn bảng Xây, Nghề, Dân, Nhân vật. */
import "./tribe.css";
import { PATHS } from "../../../server/src/tribe/catalog.js";
import { BUILDINGS, cellId, cellLevel, costOf, describe, isOpen } from "../../../server/src/tribe/land.js";
import { forecast, type TribeView } from "../../../server/src/tribe/play.js";
import { HOME_CAP, TIERS } from "../../../server/src/tribe/rules.js";
import { ApiError, api, apiBase, native, setApiServer, signOut } from "../api.js";
import { JOB_KEYS, balance, type JobKey } from "./layout.js";
import { TribeMap } from "./map.js";
import type { LandInput, Source } from "./source.js";

const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const num = (n: number) => Math.round(n).toLocaleString("vi-VN");
const signed = (n: number) => `<span class="${n < 0 ? "bad" : "good"}">${n > 0 ? "+" : ""}${num(n)}</span>`;
const JOBS: Record<JobKey, string> = { farm: "Làm ruộng", gather: "Khai thác", build: "Xây dựng", guard: "Canh gác" };
const TABS = { build: "Xây", jobs: "Nghề", people: "Dân", named: "Nhân vật" } as const;
type Tab = keyof typeof TABS;
const PAGE = 24;

const root = document.createElement("div"); root.className = "tribe";
const $ = <T extends HTMLElement = HTMLElement>(q: string) => root.querySelector<T>(q)!;

export async function play(src: Source): Promise<void> {
  document.body.append(root);
  let v: TribeView, map: TribeMap, testTools = false, busy = false, tab: Tab | undefined, picked = -1, seenYear = -1, timer = 0, toastTimer = 0;
  let brush = -1, moving = -1, wrecking = false, shown = PAGE, filter = { text: "", group: "", state: "now" };

  function toast(text: string) { const t = root.querySelector<HTMLElement>(".toast"); if (!t) return; t.textContent = text; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = window.setTimeout(() => t.classList.remove("on"), 3600); }
  async function run(work: () => Promise<TribeView>, done?: string): Promise<boolean> {
    if (busy) return false;
    busy = true; root.classList.add("busy");
    try { update(await work()); if (done) toast(done); return true; }
    catch (e) { if (e instanceof ApiError && e.status === 401) location.reload(); toast(e instanceof Error ? e.message : String(e)); return false; }
    finally { busy = false; root.classList.remove("busy"); }
  }
  const land = (a: LandInput, done?: string) => run(() => src.land(a), done);

  // ── Vào game ──
  function login() {
    root.innerHTML = `<main class="gate"><form><h1>Bộ lạc tu tiên</h1><p>Dẫn dắt một thôn trại vài trăm người thành Tiên triều năm vạn dân.</p>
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
    root.innerHTML = `<main class="gate"><form><h1>Lập bộ lạc</h1><p>200 người theo bạn đến vùng đất mới. Đặt cho nơi này một cái tên.</p><label>Tên bộ lạc<input id="tribe-name" name="name" minlength="2" maxlength="40" value="Thanh Vân" required></label><p class="error" role="alert"></p><button class="main">Dựng trại</button>${src.trial ? "<small>Bản chơi thử lưu ngay trong trình duyệt này.</small>" : ""}</form></main>`;
    $<HTMLFormElement>("form").onsubmit = async (e) => { e.preventDefault(); try { await start(await src.create($<HTMLInputElement>("#tribe-name").value.trim())); tab = "build"; panel(); } catch (err) { $(".error").textContent = err instanceof Error ? err.message : String(err); } };
  }
  async function enter() { const r = await src.load(); testTools = r.testTools; if (r.tribe) await start(r.tribe); else found(); }

  async function start(first: TribeView) {
    v = first;
    root.innerHTML = `<div class="map"><div class="zoom"><button id="out" aria-label="Thu nhỏ">−</button><button id="in" aria-label="Phóng to">+</button></div></div>
      <header><div class="who"><h1></h1><span id="when"></span></div><div class="res"></div>${testTools ? `<div class="skip"><span>Tua thử</span>${[1, 5, 20].map((n) => `<button data-skip="${n}">${n} năm</button>`).join("")}</div>` : ""}<button id="leave">${src.trial ? "Chơi lại" : "Thoát"}</button></header>
      <section class="goal"></section><nav>${Object.entries(TABS).map(([k, t]) => `<button data-tab="${k}">${t}</button>`).join("")}</nav>
      <aside hidden><div class="head"><h2></h2><button id="close" aria-label="Đóng bảng">×</button></div><div class="body"></div></aside>
      <div class="card" hidden></div><div class="bar" hidden></div><div class="toast" role="status"></div><dialog></dialog>`;
    root.classList.add("playing");
    map = new TribeMap($(".map"), { tap, paint: (cells) => void place(cells) }); await map.init();
    Object.assign(window, { __map: map });
    $("#in").onclick = () => map.zoomBy(1.35); $("#out").onclick = () => map.zoomBy(1 / 1.35);
    $("#close").onclick = () => { tab = undefined; panel(); };
    $("#leave").onclick = () => src.trial ? confirmReset() : void signOut().then(() => location.reload());
    root.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => b.onclick = () => { stop(); tab = tab === b.dataset.tab ? undefined : b.dataset.tab as Tab; panel(); });
    root.querySelectorAll<HTMLElement>("[data-skip]").forEach((b) => b.onclick = () => void run(() => src.skip(Number(b.dataset.skip))).then((ok) => { if (ok) report(); }));
    $<HTMLDialogElement>("dialog").addEventListener("close", () => { if (v.report && seenYear === v.report.toYear) void run(() => src.seen(seenYear)); seenYear = -1; });
    update(v); if ((v.report?.years ?? 0) > 0) report();
    setInterval(tick, 1000);
  }
  function confirmReset() {
    const d = $<HTMLDialogElement>("dialog"); d.innerHTML = `<h2>Chơi lại từ đầu?</h2><p>Bộ lạc ${esc(v.name)} ở năm ${v.year} sẽ mất.</p><div class="row"><button id="yes" class="danger">Chơi lại</button><button id="no" class="main">Giữ lại</button></div>`;
    $("#no").onclick = () => d.close(); $("#yes").onclick = () => { (src as Source & { reset(): void }).reset(); location.reload(); }; d.showModal();
  }
  let skew = 0;
  function tick() {
    const left = v.nextYearAt - (Date.now() + skew), m = Math.max(0, Math.floor(left / 60000)), el = $("#when");
    const text = `${v.tier.name} · Năm ${v.year} · năm mới sau ${m >= 60 ? `${Math.floor(m / 60)} giờ ${m % 60} phút` : `${m} phút`}`; if (el.textContent !== text) el.textContent = text;
    if (left < -1000 && !timer && !document.hidden) timer = window.setTimeout(() => { timer = 0; }, 30000), void run(async () => (await src.load()).tribe ?? v);
  }
  function update(next: TribeView) {
    const tierUp = v.name === next.name && next.tier.index > v.tier.index;
    v = next; skew = v.now - Date.now();
    const f = forecast(v.plan, v.jobs);
    $("header h1").textContent = v.name;
    const chip = (label: string, value: string, extra = "", warn = false) => `<div class="${warn ? "warn" : ""}"><span>${label}</span><b>${value}</b><small>${extra}</small></div>`;
    $(".res").innerHTML = chip("Dân", num(v.population), `chỗ ở ${num(v.homes)}`, v.population > v.homes) + chip("Lương thực", num(v.food), `${signed(f.food - v.plan.eat)}<em> mỗi năm</em>`, v.food < v.plan.eat) + chip("Gỗ", num(v.wood), `+${num(f.wood)}<em> · kho ${num(v.store.wood)}</em>`) + chip("Đá", num(v.stone), `+${num(f.stone)}<em> · kho ${num(v.store.stone)}</em>`) + chip("Công xây", num(v.work.now), `+${num(f.work)}<em> · tối đa ${num(v.work.max)}</em>`);
    const n = v.next, item = (ok: boolean, text: string) => `<li class="${ok ? "ok" : ""}">${text}</li>`;
    $(".goal").innerHTML = n ? `<b>Lên ${esc(n.name)}</b><ul>${item(v.population >= n.population, `${num(Math.min(v.population, n.population))}/${num(n.population)} dân`)}${item(n.hasRealm, `Một người ${esc(n.realm)}`)}${item(v.wood >= n.wood, `${num(Math.min(v.wood, n.wood))}/${num(n.wood)} gỗ`)}${item(v.stone >= n.stone, `${num(Math.min(v.stone, n.stone))}/${num(n.stone)} đá`)}</ul>` : `<b>Tiên triều đã thành</b>`;
    if (f.food < v.plan.eat && v.food < v.plan.eat * 2) $(".goal").insertAdjacentHTML("beforeend", `<p class="bad">Sắp thiếu ăn. Tăng Làm ruộng ở bảng Nghề, hoặc giao quản sự chia nghề.</p>`);
    if (picked >= 0 && !v.land.cells[picked]) hideCard();
    const small = innerWidth <= 760; map.inset = { top: $("header").offsetHeight + (small ? 90 : 0), right: small ? 0 : 380, bottom: 76 };
    map.setState(v, v.year % 4); panel(); card(); bar(); tick();
    if (tierUp) toast(`Bộ lạc đã lên ${v.tier.name}! Có thêm đất và công trình mới.`);
  }

  // ── Chạm bản đồ và đặt công trình ──
  function stop() { brush = moving = -1; hideCard(); map.setMode("tap"); bar(); }
  function hideCard() { picked = -1; wrecking = false; $(".card").hidden = true; }
  function tap(cell: number) {
    if (moving >= 0) { const from = moving; if (cell >= 0 && cell !== from) void land({ type: "move", from, to: cell }, "Đã dời công trình.").then((ok) => { if (ok) stop(); }); return; }
    if (brush >= 0) { if (cell >= 0 && v.land.cells[cell]) toast("Ô này đã có công trình. Chọn ô trống."); return; }
    hideCard(); picked = cell; map.setMode("tap", cell);
    if (cell >= 0 && !v.land.cells[cell]) { tab = "build"; panel(); }
    card();
  }
  function choose(id: number) {
    const at = picked >= 0 && !v.land.cells[picked] ? picked : -1; hideCard(); brush = id; map.setMode("place", id); root.classList.add("placing"); bar();
    if (at >= 0) void place([at]);
  }
  const price = (id: number, from = 0, to = 1) => costOf(BUILDINGS.get(id)!, from, to);
  const enough = (c: { wood: number; stone: number; work: number }) => Math.max(0, Math.min(c.wood ? Math.floor(v.wood / c.wood) : 1e9, c.stone ? Math.floor(v.stone / c.stone) : 1e9, c.work ? Math.floor(v.work.now / c.work) : 1e9));
  const costText = (c: { wood: number; stone: number; work: number }) => [c.wood && `${num(c.wood)} gỗ`, c.stone && `${num(c.stone)} đá`, c.work && `${num(c.work)} công`].filter(Boolean).join(", ");
  const lacking = (c: { wood: number; stone: number; work: number }) => "Còn thiếu " + [c.wood > v.wood && `${num(c.wood - v.wood)} gỗ`, c.stone > v.stone && `${num(c.stone - v.stone)} đá`, c.work > v.work.now && `${num(c.work - v.work.now)} công`].filter(Boolean).join(", ") + ".";
  /** Quét nhiều ô mà không đủ tiền thì đặt được bao nhiêu hay bấy nhiêu. */
  async function place(cells: number[]) {
    const c = price(brush), n = Math.min(cells.length, enough(c)), b = BUILDINGS.get(brush)!;
    if (!n) { toast(lacking(c) + (c.work > v.work.now ? " Tăng thợ ở bảng Nghề rồi chờ năm mới." : "")); return; }
    await land({ type: "place", id: brush, cells: cells.slice(0, n) }, n < cells.length ? `Đủ vật liệu cho ${n} trong ${cells.length} ô.` : `Đã dựng ${n > 1 ? `${n} ` : ""}${b.name}.`);
  }
  function bar() {
    const el = $(".bar"), on = brush >= 0 || moving >= 0; el.hidden = !on; root.classList.toggle("placing", on); if (!on) return;
    const b = BUILDINGS.get(brush >= 0 ? brush : cellId(v.land.cells[moving]!))!;
    el.innerHTML = brush >= 0 ? `<div><b>${esc(b.name)}</b><small>${costText(price(b.id))} mỗi ô · đủ cho ${num(Math.min(enough(price(b.id)), 999))} ô. Chạm hoặc quét lên ô trống.</small></div><button class="main">Xong</button>` : `<div><b>Dời ${esc(b.name)}</b><small>Chạm ô mới. Ô đã có công trình thì hai cái đổi chỗ.</small></div><button>Thôi</button>`;
    el.querySelector("button")!.onclick = stop;
  }
  function card() {
    const el = $(".card"), cell = picked >= 0 ? v.land.cells[picked] ?? 0 : 0; el.hidden = !cell; if (!cell) return;
    const id = cellId(cell), level = cellLevel(cell), b = BUILDINGS.get(id)!, max = level > v.tier.index || level >= HOME_CAP.length, c = max ? undefined : price(id, level, level + 1);
    const same = max ? [] : v.land.cells.flatMap((x, k) => x === cell ? [k] : []).sort((a, z) => Number(z === picked) - Number(a === picked)), many = c ? Math.min(100, same.length, enough(c)) : 0, back = price(id, 0, level);
    el.innerHTML = `<div class="head"><img alt="" src="${map.icon(id, level)}"><div><h3>${esc(b.name)}</h3><small>Cấp ${level} · ${esc(b.group)}</small></div><button id="hide" aria-label="Đóng">×</button></div>
      <p>${esc(b.note || describe(b))}. ${b.effect === "cho_o" ? `${HOME_CAP[level - 1]} chỗ ở.` : `${esc(describe(b))}.`}</p>
      ${wrecking ? `<p>Dỡ sẽ lấy lại một nửa: ${num(Math.floor(back.wood / 2))} gỗ, ${num(Math.floor(back.stone / 2))} đá.</p><div class="row"><button id="wreck" class="danger">Dỡ</button><button id="keep">Giữ lại</button></div>` : `
      ${c ? `<button id="up" class="main">Nâng lên cấp ${level + 1}<small>${costText(c)}</small></button>${same.length > 1 ? `<button id="upall">Nâng cả loại này<small>được ${many} trong ${same.length} cái</small></button>` : ""}` : `<p class="note">${level >= HOME_CAP.length ? "Đã đạt cấp cao nhất." : `Lên ${TIERS[level]!.name} để nâng tiếp.`}</p>`}
      <div class="row"><button id="move">Dời</button><button id="ask">Dỡ</button></div>`}`;
    const on = (q: string, f: () => void) => { const x = el.querySelector<HTMLElement>(q); if (x) x.onclick = f; };
    on("#hide", stop); on("#ask", () => { wrecking = true; card(); }); on("#keep", () => { wrecking = false; card(); });
    on("#up", () => enough(c!) ? void land({ type: "upgrade", cells: [picked] }, "Đã nâng cấp.") : toast(lacking(c!)));
    on("#upall", () => many ? void land({ type: "upgrade", cells: same.slice(0, many) }, `Đã nâng ${many} công trình.`) : toast(lacking(c!)));
    on("#move", () => { const from = picked; hideCard(); moving = from; tab = undefined; map.setMode("move", from); panel(); bar(); });
    on("#wreck", () => void land({ type: "demolish", cells: [picked] }, "Đã dỡ.").then((ok) => { if (ok) stop(); }));
  }

  // ── Bốn bảng ──
  let drawn: Tab | undefined, held = "";
  function panel() {
    const el = $("aside"); el.hidden = !tab; root.classList.toggle("open", !!tab);
    root.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === tab)));
    if (!tab) { drawn = undefined; return; }
    const body = $("aside .body"), top = drawn === tab ? body.scrollTop : 0;
    $("aside h2").textContent = TABS[tab];
    // Đang gõ ô tìm hay kéo thanh thì không dựng lại, để không mất chỗ đang làm.
    if (drawn === tab && tab === "jobs" && body.contains(document.activeElement) && held) return;
    if (tab === "build") { if (drawn !== "build") buildShell(body); buildList(); } else body.innerHTML = tab === "jobs" ? jobsHtml() : tab === "people" ? peopleHtml() : namedHtml();
    if (tab === "jobs") wireJobs(body);
    if (tab === "named") body.querySelectorAll<HTMLElement>("[data-pick]").forEach((b) => b.onclick = () => void run(() => src.appoint(v.candidates[Number(b.dataset.pick)]!), "Đã có thêm một nhân vật."));
    drawn = tab; body.scrollTop = top;
  }
  const all = [...BUILDINGS.values()], groups = [...new Set(all.map((b) => b.group))];
  function buildShell(body: HTMLElement) {
    body.innerHTML = `<input id="find" type="search" placeholder="Tìm trong ${num(all.length)} công trình" aria-label="Tìm công trình" value="${esc(filter.text)}"><div class="row"><select id="group" aria-label="Ngành"><option value="">Mọi ngành</option>${groups.map((g) => `<option${g === filter.group ? " selected" : ""}>${esc(g)}</option>`).join("")}</select><select id="state" aria-label="Tình trạng">${[["now", "Xây được ngay"], ["tier", "Mở khi lên cấp"], ["later", "Có ở bản sau"]].map(([k, t]) => `<option value="${k}"${k === filter.state ? " selected" : ""}>${t}</option>`).join("")}</select></div><div class="list"></div>`;
    const change = () => { filter = { text: $<HTMLInputElement>("#find").value, group: $<HTMLSelectElement>("#group").value, state: $<HTMLSelectElement>("#state").value }; shown = PAGE; buildList(); };
    $("#find").oninput = change; $("#group").onchange = change; $("#state").onchange = change;
  }
  function buildList() {
    const text = filter.text.trim().toLocaleLowerCase("vi"), list = all.filter((b) => (filter.state === "later" ? !isOpen(b) : isOpen(b) && (filter.state === "now") === (b.tier <= v.tier.index)) && (!filter.group || b.group === filter.group) && (!text || `${b.name} ${b.group} ${describe(b)}`.toLocaleLowerCase("vi").includes(text)));
    const counts = new Map<number, number>(); for (const c of v.land.cells) if (c) counts.set(cellId(c), (counts.get(cellId(c)) ?? 0) + 1);
    $(".list").innerHTML = (list.slice(0, shown).map((b) => {
      const c = price(b.id), have = counts.get(b.id), open = filter.state === "now";
      return `<button class="item${open && !enough(c) ? " poor" : ""}" data-id="${b.id}"${open ? "" : " disabled"}><img alt="" src="${map.icon(b.id, 1)}"><span><b>${esc(b.name)}</b>${have ? ` <i>có ${have}</i>` : ""}<small>${esc(b.note || b.group)}</small><small class="does">${esc(describe(b))}${b.path ? ` · hệ ${PATHS[b.path]}` : ""}</small></span><em>${open ? costText(c).replaceAll(", ", "<br>") : filter.state === "tier" ? esc(TIERS[b.tier]!.name) : "bản sau"}</em></button>`;
    }).join("") || `<p>Không có công trình nào khớp.</p>`) + (list.length > shown ? `<button id="more">Xem thêm ${num(list.length - shown)} loại</button>` : "");
    root.querySelectorAll<HTMLElement>(".item:not(:disabled)").forEach((b) => b.onclick = () => choose(Number(b.dataset.id)));
    const more = root.querySelector<HTMLElement>("#more"); if (more) more.onclick = () => { shown += PAGE; buildList(); };
  }
  const guess = (jobs: TribeView["jobs"]) => {
    const f = forecast(v.plan, jobs);
    return `<dl class="facts"><div><dt>Lương thực</dt><dd>${signed(f.food - v.plan.eat)}</dd><small>làm ra ${num(f.food)}, ăn ${num(v.plan.eat)}</small></div><div><dt>Gỗ và đá</dt><dd>+${num(f.wood)} · +${num(f.stone)}</dd></div><div><dt>Công xây</dt><dd>+${num(f.work)}</dd></div><div><dt>Khả năng bị cướp</dt><dd class="${f.raid ? "bad" : ""}">${f.raid}%</dd></div></dl>`;
  };
  function jobsHtml() {
    return `<p>${num(v.workers)} người đang tuổi lao động. Kéo một nghề, ba nghề kia tự co giãn.</p>${JOB_KEYS.map((k) => `<label class="job"><span>${JOBS[k]}</span><output id="o-${k}"></output><input type="range" min="0" max="100" id="j-${k}" value="${v.jobs[k]}"></label>`).join("")}
      <h3>Dự tính mỗi năm được mùa thường</h3><div id="guess"></div>
      <label class="switch"><input type="checkbox" id="auto"${v.autoJobs ? " checked" : ""}><span>Quản sự tự chia nghề<small>Lo đủ ăn trước, luôn giữ người canh gác.</small></span></label>
      <label class="switch"><input type="checkbox" id="steward"${v.steward ? " checked" : ""}><span>Quản sự tự dựng nhà ở<small>Dùng gỗ và công để dựng, nâng nhà khi thiếu chỗ.</small></span></label>`;
  }
  function wireJobs(body: HTMLElement) {
    let jobs = v.jobs; const show = () => { for (const k of JOB_KEYS) { $<HTMLInputElement>("#j-" + k).value = String(jobs[k]); $("#o-" + k).textContent = `${jobs[k]}% · ${num(Math.floor((v.workers * jobs[k]) / 100))} người`; } $("#guess").innerHTML = guess(jobs); };
    show();
    for (const k of JOB_KEYS) { const el = body.querySelector<HTMLInputElement>("#j-" + k)!; el.oninput = () => { held = k; jobs = balance(v.jobs, k, Number(el.value)); show(); }; el.onchange = () => { held = ""; void run(() => src.jobs(jobs)); }; }
    $<HTMLInputElement>("#auto").onchange = (e) => void run(() => src.jobs((e.target as HTMLInputElement).checked ? null : v.jobs));
    $<HTMLInputElement>("#steward").onchange = (e) => void land({ type: "steward", on: (e.target as HTMLInputElement).checked });
  }
  function peopleHtml() {
    const bars = (rows: { label: string; count: number }[]) => { const top = Math.max(1, ...rows.map((r) => r.count)); return `<div class="bars">${rows.map((r) => `<span>${esc(r.label)}</span><i><u style="width:${(r.count / top) * 100}%"></u></i><b>${num(r.count)}</b>`).join("")}</div>`; };
    return `<h3>Công trình đang phục vụ</h3>${v.services.length ? `<div class="serve">${v.services.map((s) => `<div><b>${esc(s.label)}</b><span>${s.need ? `${num(s.served)}/${num(s.need)} người · thưởng ${s.bonus}%` : `thêm sức chứa cho ${num(s.served)} người`}</span>${s.need ? `<i><u style="width:${Math.min(100, (s.served / s.need) * 100)}%"></u></i>` : ""}</div>`).join("")}</div>` : "<p>Chưa có công trình nào ngoài nhà ở. Mở bảng Xây để dựng ruộng, mỏ và kho.</p>"}
      <h3>Tu vi</h3><p>Chỗ tu luyện: ${num(v.tier.spirit)} người cùng lúc.</p>${bars(v.realms)}<h3>Linh căn</h3>${bars(v.roots)}<h3>Tuổi</h3>${bars(v.bands)}`;
  }
  function namedHtml() {
    const full = v.named.length >= v.tier.named;
    return `<p>${v.named.length}/${v.tier.named} suất. Nhân vật được theo dõi riêng từng người, còn dân thường tính theo nhóm.</p>
      <h3>Người nổi bật để bổ nhiệm</h3>${v.candidates.map((c, k) => `<div class="man"><span><b>${esc(c.realmName)}</b><small>${c.root ? `Linh căn ${esc(c.rootName.toLowerCase())}` : "Không có linh căn"} · ${esc(c.age)} tuổi · ${num(c.count)} người</small></span><button data-pick="${k}"${full ? " disabled" : ""}>Bổ nhiệm</button></div>`).join("")}
      <h3>Nhân vật của bộ lạc</h3>${[...v.named].reverse().map((p) => `<div class="man"><span><b>${esc(p.name)}</b><small>${esc(p.realm)} · ${p.element ? `${esc(p.root)} hệ ${esc(p.element)}` : "không có linh căn"} · ${p.age} tuổi</small></span></div>`).join("") || "<p>Chưa có ai. Bổ nhiệm người đầu tiên ở trên.</p>"}`;
  }

  function report() {
    const r = v.report, d = $<HTMLDialogElement>("dialog"); if (!r || d.open) return;
    const c = r.change, up = r.ascended.filter((a) => a.count); seenYear = r.toYear;
    d.innerHTML = `<h2>${r.years} năm đã trôi qua</h2><p>Năm ${r.fromYear} đến năm ${r.toYear}${r.tier.from === r.tier.to ? "" : ` · từ ${esc(r.tier.from)} lên ${esc(r.tier.to)}`}</p>
      <dl class="facts"><div><dt>Dân</dt><dd>${num(r.population.to)}</dd><small>${signed(r.population.to - r.population.from)}</small></div><div><dt>Sinh ra</dt><dd>${num(r.births)}</dd></div><div><dt>Qua đời</dt><dd>${num(r.died)}</dd>${r.starved ? `<small class="bad">${num(r.starved)} vì đói</small>` : ""}</div><div><dt>Lương thực</dt><dd>${signed(c.food)}</dd></div><div><dt>Gỗ</dt><dd>${signed(c.wood)}</dd></div><div><dt>Đá</dt><dd>${signed(c.stone)}</dd></div></dl>
      ${up.length ? `<p>Đột phá: ${up.map((a) => `${num(a.count)} ${esc(a.label)}`).join(", ")}.</p>` : ""}${r.events.length ? `<h3>Chuyện đáng nhớ</h3><ol>${r.events.map((e) => `<li class="${e.kind}"><b>Năm ${e.year}</b> ${esc(e.text)}</li>`).join("")}</ol>` : ""}<button class="main">Tiếp tục</button>`;
    d.querySelector<HTMLElement>(".main")!.onclick = () => d.close(); d.showModal();
  }

  try { await enter(); } catch (e) { if (src.trial) throw e; login(); if (!(e instanceof ApiError) || e.status !== 401) $(".error").textContent = e instanceof Error ? e.message : String(e); }
}

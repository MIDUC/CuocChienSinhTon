/** Hai nguồn chơi cùng một giao diện: máy chủ thật, và bản chơi thử chạy ngay trong trình duyệt bằng đúng code mô phỏng. */
import type { ActionResult, ClanAction } from "../../../server/src/clan/actions.js";
import { prepare, type Seat } from "../../../server/src/clan/army.js";
import type { BattleSetup } from "../../../server/src/clan/battle.js";
import { marketView, trade, type MarketView, type TradeResult } from "../../../server/src/clan/market.js";
import type { MarketAction } from "../../../server/src/clan/market-service.js";
import { newClan } from "../../../server/src/clan/clan.js";
import { decode, encode } from "../../../server/src/clan/codec.js";
import { catchUp, clanView, markSeen, peopleView, perform, personView, runYears, type ClanView, type PeopleQuery, type StoredClan } from "../../../server/src/clan/play.js";
import { startReport } from "../../../server/src/clan/report.js";
import { api } from "../api.js";
import { nameSeed } from "./layout.js";

export type PersonView = ReturnType<typeof personView>;
export type PeopleView = ReturnType<typeof peopleView>;
export interface Source {
  /** Chơi thử không cần tài khoản. */
  trial: boolean;
  load(): Promise<{ clan: ClanView | null; testTools: boolean }>;
  create(name: string): Promise<ClanView>;
  act(action: ClanAction): Promise<{ clan: ClanView; result: ActionResult | null }>;
  people(q: PeopleQuery): Promise<PeopleView>;
  person(id: number): Promise<PersonView>;
  /** Chỉ số hai bên để đánh thử trước, không đổi gì. */
  scout(stage: number, team: Seat[], retreat: number): Promise<BattleSetup>;
  market(): Promise<MarketView>;
  deal(action: MarketAction): Promise<{ clan: ClanView; market: MarketView; result: TradeResult | null }>;
  seen(year: number): Promise<ClanView>;
  skip(years: number): Promise<ClanView>;
}

const once = () => ({ requestId: crypto.randomUUID() });
export const remote: Source = {
  trial: false, load: () => api("/clan"), create: async (name) => (await api("/clan", { name })).clan, act: (action) => api("/clan/act", { ...once(), action }),
  people: (q) => api(`/clan/people?${new URLSearchParams({ filter: q.filter, sort: q.sort, voc: String(q.voc), page: String(q.page), asc: q.asc ? "1" : "0", art: String(q.art ?? 0) })}`), person: async (id) => (await api(`/clan/person/${id}`)).person,
  scout: async (stage, team, retreat) => (await api("/clan/scout", { stage, team, retreat })).setup,
  market: () => api("/clan/market"), deal: (action) => api("/clan/market", { ...once(), action }),
  seen: async (year) => (await api("/clan/seen", { year })).clan, skip: async (years) => (await api("/clan/skip", { ...once(), years })).clan,
};

const KEY = "bo-lac-dan-choi-thu";
interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
/** Dãy byte ↔ chữ để cất vào localStorage. */
const toText = (b: Uint8Array): string => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
const toBytes = (s: string): Uint8Array => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
/** Bản lưu nằm trong trình duyệt; trình duyệt chặn lưu thì vẫn chơi được tới khi đóng trang. */
export function local(store?: Store, clock: () => number = Date.now): Source & { reset(): void } {
  let s: StoredClan | undefined;
  try { const text = store?.getItem(KEY); if (text) { const { name, lastYearAt, version, state } = JSON.parse(text); s = { name, lastYearAt, version, ...decode(toBytes(state)) }; } } catch { s = undefined; }
  const run = <T>(work: (s: StoredClan) => T, save = true): T => {
    if (!s) throw new Error("Bạn chưa lập bộ lạc.");
    const years = catchUp(s, clock()), before = save ? encode(s.clan, s.report) : undefined; let out: T;
    // Thao tác lỗi giữa chừng thì quay về trước đó, như máy chủ bỏ giao dịch.
    try { out = work(s); } catch (e) { if (before) Object.assign(s, decode(before)); throw e; }
    if (save || years) { s.version++; try { store?.setItem(KEY, JSON.stringify({ name: s.name, lastYearAt: s.lastYearAt, version: s.version, state: toText(encode(s.clan, s.report)) })); } catch { /* hết chỗ hoặc bị chặn */ } }
    return out;
  };
  const view = () => clanView(s!, clock());
  return {
    trial: true,
    load: async () => { if (s) run(() => {}, false); return { clan: s ? view() : null, testTools: true }; },
    create: async (name) => { const now = clock(), clan = newClan((nameSeed(name) ^ now) >>> 0); s = { name: name.trim(), clan, lastYearAt: now, report: startReport(clan), version: 0 }; run(() => {}); return view(); },
    act: async (action) => { const result = run((s) => perform(s, action)); return { clan: view(), result }; },
    people: async (q) => run((s) => peopleView(s.clan, q), false), person: async (id) => run((s) => personView(s.clan, id), false),
    scout: async (stage, team, retreat) => run((s) => prepare(s.clan, stage, team, retreat, 0), false),
    // Chơi thử chỉ có một mình nên chợ chỉ có thương nhân của game, không treo lệnh được.
    market: async () => run((s) => marketView(s.clan, [], [], 100, false), false),
    deal: async (a) => { const result = a.type === "trade" ? run((s) => trade(s.clan, { ...a, post: false }, [], 100, 0)) : null; return { clan: view(), market: marketView(s!.clan, [], [], 100, false), result }; },
    seen: async (year) => { run((s) => markSeen(s, year)); return view(); }, skip: async (years) => { run((s) => runYears(s, years)); return view(); },
    reset: () => { s = undefined; try { store?.removeItem(KEY); } catch { /* bị chặn */ } },
  };
}
/** Chỉ đọc `localStorage` cũng có thể bị trình duyệt từ chối. */
export function browserStore(): Store | undefined { try { return window.localStorage; } catch { return undefined; } }

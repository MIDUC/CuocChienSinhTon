/** Hai nguồn chơi cùng một giao diện: máy chủ thật, và bản chơi thử chạy ngay trong trình duyệt bằng đúng code mô phỏng. */
import { appointOne, catchUp, changeJobs, freeze, landAction, markSeen, skipYears, thaw, tribeView, type StoredTribe, type TribeView } from "../../../server/src/tribe/play.js";
import { startReport } from "../../../server/src/tribe/report.js";
import { newTribe, type Jobs, type LandAction } from "../../../server/src/tribe/tribe.js";
import { api } from "../api.js";
import { nameSeed } from "./layout.js";

export type LandInput = LandAction | { type: "steward"; on: boolean };
export interface Source {
  /** Chơi thử không cần tài khoản. */
  trial: boolean;
  load(): Promise<{ tribe: TribeView | null; testTools: boolean }>;
  create(name: string): Promise<TribeView>;
  jobs(jobs: Jobs | null): Promise<TribeView>;
  appoint(who: { band: number; root: number; realm: number }): Promise<TribeView>;
  land(action: LandInput): Promise<TribeView>;
  seen(year: number): Promise<TribeView>;
  skip(years: number): Promise<TribeView>;
}

const post = async (path: string, body: object) => (await api<{ tribe: TribeView }>("/tribe" + path, body)).tribe;
const once = () => ({ requestId: crypto.randomUUID() });
export const remote: Source = {
  trial: false, load: () => api("/tribe"), create: (name) => post("", { name }), jobs: (jobs) => post("/jobs", { jobs }), appoint: (who) => post("/appoint", { ...once(), ...who }),
  land: (action) => post("/land", { ...once(), ...action }), seen: (year) => post("/seen", { year }), skip: (years) => post("/skip", { ...once(), years }),
};

const KEY = "bo-lac-choi-thu";
interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
/** Bản lưu nằm trong trình duyệt; trình duyệt chặn lưu thì vẫn chơi được tới khi đóng trang. */
export function local(store?: Store, clock: () => number = Date.now): Source & { reset(): void } {
  let s: StoredTribe | undefined;
  try { const text = store?.getItem(KEY); if (text) s = thaw(text); } catch { s = undefined; }
  const act = async (run: (s: StoredTribe) => void): Promise<TribeView> => {
    const now = clock(); if (!s) throw new Error("Bạn chưa lập bộ lạc.");
    catchUp(s, now); run(s); s.version++;
    try { store?.setItem(KEY, freeze(s)); } catch { /* hết chỗ hoặc bị chặn */ }
    return tribeView(s, now);
  };
  return {
    trial: true,
    load: async () => ({ tribe: s ? await act(() => {}) : null, testTools: true }),
    create: (name) => { const now = clock(), tribe = newTribe((nameSeed(name) ^ now) >>> 0); s = { accountId: "", name: name.trim(), tribe, lastYearAt: now, report: startReport(tribe), version: 0 }; return act(() => {}); },
    jobs: (jobs) => act((s) => changeJobs(s, jobs ?? undefined)), appoint: (w) => act((s) => { appointOne(s, w.band, w.root, w.realm); }),
    land: (a) => act((s) => { if (a.type === "steward") s.tribe.steward = a.on; else landAction(s, a); }),
    seen: (year) => act((s) => { markSeen(s, year); }), skip: (years) => act((s) => skipYears(s, years)),
    reset: () => { s = undefined; try { store?.removeItem(KEY); } catch { /* bị chặn */ } },
  };
}
/** Chỉ đọc `localStorage` cũng có thể bị trình duyệt từ chối. */
export function browserStore(): Store | undefined { try { return window.localStorage; } catch { return undefined; } }

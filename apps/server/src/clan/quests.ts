/** Nhiệm vụ: mỗi ngày ba việc, và vài mốc đầu game. Thứ tự được lưu trong DB: chỉ thêm vào cuối. */
import { soldiers } from "./army.js";
import { B } from "./catalog.js";
import { COUNTERS, type Clan, type Counter } from "./clan.js";
import * as R from "./rules.js";

export interface Reward { gold?: number; pulls?: number; hero?: number; /** Thẻ công trình Phàm phẩm. */ cards?: number[] }
export interface Quest { name: string; done: boolean; claimed: boolean; reward: Reward }
const today = (t: Clan, key: Counter): number => { const i = COUNTERS.indexOf(key); return t.counters[i]! - t.dayStart[i]!; };
export const dailyQuests = (t: Clan): Quest[] => ([["Mở một rương dân sinh", "homeChests"], ["Xây hoặc nâng xong một công trình", "built"], ["Quay một lượt", "pulls"]] as const)
  .map(([name, key], i) => ({ name, done: today(t, key) > 0, claimed: (t.dailyClaimed & (1 << i)) !== 0, reward: { gold: R.DAILY_GOLD } }));

const total = (t: Clan, key: Counter) => t.counters[COUNTERS.indexOf(key)]!;
const realm = (t: Clan, r: number) => t.people.some((p) => p.realm >= r);
export const quests = (t: Clan): Quest[] => ([
  ["Có người bắt đầu tu luyện", t.people.some((p) => p.realm > 0), { gold: 100 }],
  ["Xây xong 3 công trình", total(t, "built") >= 3, { gold: 100 }],
  ["Có người lên Luyện Khí", realm(t, 1), { gold: 100 }],
  ["Qua ngày đầu tiên", t.year >= R.YEARS_PER_DAY, { pulls: 50, hero: 1 }],
  ["Lên Bộ lạc", t.tier >= 1, { gold: 300 }],
  ["Có người lên Trúc Cơ", realm(t, 2), { gold: 300 }],
  ["Qua bảy ngày", t.year >= R.YEARS_PER_DAY * 7, { pulls: 25 }],
  ["Lên Đại bộ lạc", t.tier >= 2, { gold: 500 }],
  ["Có người lên Kim Đan", realm(t, 3), { gold: 1000 }],
  ["Thắng ải đầu tiên", total(t, "stages") >= 1, { gold: 100 }],
  ["Có 4 lính", soldiers(t) >= 4, { gold: 100 }],
  ["Lên Bộ lạc, nhận lò luyện đan", t.tier >= 1, { cards: [B.pillRoom, B.herbGarden] }],
  ["Lên Đại bộ lạc, nhận Đan Các", t.tier >= 2, { cards: [B.pillHall] }],
  ["Luyện được viên đan đầu tiên", total(t, "pills") >= 1, { gold: 100 }],
] as [string, boolean, Reward][]).map(([name, done, reward], i) => ({ name, done, claimed: (t.questClaimed & (1 << i)) !== 0, reward }));

/** Hằng số thời gian (mục 0b trong bảng quy tắc). */
export const TICK_MS = 5 * 60 * 1000; // 1 nhịp = 5 phút thật
export const TICKS_PER_YEAR = 72; // 1 năm game = 6 giờ thật
export const TICKS_PER_QUARTER = 18; // đơn vị của chỉ số LIF
export const ADULT_AGE_TICKS = TICKS_PER_YEAR; // trưởng thành ~1 năm game
export const DAY_NIGHT_MS = 60 * 60 * 1000; // ngày đêm 1 giờ thật
export const SEASON_MS = 24 * 60 * 60 * 1000; // mùa đổi mỗi ngày thật
export const MAX_CATCHUP_TICKS = (7 * 24 * 60 * 60 * 1000) / TICK_MS; // bù tối đa 7 ngày

export type Season = "xuan" | "ha" | "thu" | "dong";
const SEASONS: Season[] = ["xuan", "ha", "thu", "dong"];

export function seasonAt(ms: number): Season {
  return SEASONS[Math.floor(ms / SEASON_MS) % 4]!;
}

export function isNight(ms: number): boolean {
  return ms % DAY_NIGHT_MS >= DAY_NIGHT_MS / 2;
}

/** Số nhịp bị lỡ kể từ lần tính cuối, có giới hạn. */
export function missedTicks(lastTickMs: number, nowMs: number): number {
  return Math.min(MAX_CATCHUP_TICKS, Math.max(0, Math.floor((nowMs - lastTickMs) / TICK_MS)));
}

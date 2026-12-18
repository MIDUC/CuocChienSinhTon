import { ADULT_AGE_TICKS, DAY_NIGHT_MS, TICK_MS, TICKS_PER_QUARTER } from "./time.js";

/** Giai đoạn đời: sơ sinh, non, trưởng thành, già (T27 §1). */
export const STAGE = { NEWBORN: 0, JUVENILE: 1, ADULT: 2, ELDER: 3 } as const;
export const STAGE_NAMES = ["Sơ sinh", "Non", "Trưởng thành", "Già"];
/** Già từ 80% tuổi thọ; chỉ số chiến đấu giảm dần tới −30% khi chạm tuổi thọ. */
export const ELDER_PERCENT = 80;
export const ELDER_MAX_LOSS = 30;

/** Tuổi thọ tính bằng nhịp từ LIF (×100, đơn vị quý game). */
export const lifespanTicks = (lif: number): number => Math.floor((lif * TICKS_PER_QUARTER) / 100);
/**
 * Tuổi trưởng thành: 20% tuổi thọ nhưng không muộn hơn ADULT_AGE_TICKS (luật cũ, giữ để cân bằng không vỡ)
 * và không sớm hơn nửa mức đó.
 */
export function adultAge(lif: number): number {
  return Math.max(ADULT_AGE_TICKS >> 1, Math.min(ADULT_AGE_TICKS, Math.floor((lifespanTicks(lif) * 20) / 100)));
}
export function lifeStage(age: number, lif: number): number {
  const adult = adultAge(lif);
  if (age < adult >> 1) return STAGE.NEWBORN;
  if (age < adult) return STAGE.JUVENILE;
  if (age * 100 >= lifespanTicks(lif) * ELDER_PERCENT) return STAGE.ELDER;
  return STAGE.ADULT;
}
/** Hệ số ×100 cho ATK/DEF/SPD theo tuổi: già giảm tuyến tính 100 → 70; sơ sinh 50, non 80. */
export function ageFactor(age: number, lif: number): number {
  const stage = lifeStage(age, lif);
  if (stage === STAGE.NEWBORN) return 50;
  if (stage === STAGE.JUVENILE) return 80;
  if (stage === STAGE.ADULT) return 100;
  const life = Math.max(1, lifespanTicks(lif)), start = Math.floor((life * ELDER_PERCENT) / 100);
  const span = Math.max(1, life - start), into = Math.min(span, age - start);
  return 100 - Math.floor((ELDER_MAX_LOSS * into) / span);
}

/** Mùa theo nhịp, khớp với mùa trên bản đồ: 288 nhịp (1 ngày thật) một mùa. 0 xuân, 1 hạ, 2 thu, 3 đông. */
export const SEASON_TICKS = 288;
export const seasonOfTick = (tick: number): number => Math.floor(tick / SEASON_TICKS) % 4;
/** Đêm theo nhịp: nửa sau mỗi chu kỳ ngày đêm 1 giờ thật (12 nhịp). */
const DAY_TICKS = DAY_NIGHT_MS / TICK_MS;
export const isNightTick = (tick: number): boolean => tick % DAY_TICKS >= DAY_TICKS / 2;
/** Mùa sinh sản: loài ăn thịt cuối đông và xuân, loài khác xuân và hạ (T27 §2). */
export const inBreedingSeason = (season: number, carnivore: boolean): boolean =>
  carnivore ? season === 3 || season === 0 : season === 0 || season === 1;

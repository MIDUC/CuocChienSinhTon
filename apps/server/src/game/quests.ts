/**
 * Hệ thống nhiệm vụ (thiết kế 02-vong-lap §4, §7):
 * - Nhiệm vụ ngày: 3 nhiệm vụ đổi lúc 0 giờ giờ Việt Nam, chọn theo seed lãnh thổ + số ngày, thưởng nhỏ;
 *   xong cả 3 nhận thêm Quà Thiên Giới.
 * - Điểm danh 7 ngày: điểm danh ngày liên tiếp thì tăng chuỗi, bỏ một ngày thì về ngày 1; ngày 7 là mẫu gene Hiếm.
 * - Chuỗi nhiệm vụ cốt truyện: dẫn người mới qua 7 ngày đầu và 6 chương PvE.
 * Tiến độ nhiệm vụ ngày = chỉ số hiện tại − chỉ số lúc đầu ngày (lưu ở quest.base), nên không cần lưu từng sự kiện.
 */
import { Rng } from "@gameque/shared";
import { config as cfg } from "../config.js";
import { FLAG } from "../sim/index.js";
import { GameError, type PlayerGame, type QuestState } from "./model.js";
import { stageInfo } from "./chapters.js";

/** Bộ đếm trọn đời. Thứ tự chỉ được THÊM VÀO CUỐI (là chỉ mục mảng int[] trong DB). */
export const PROGRESS_KEYS = ["roll", "pveWin", "pveFight", "upgrade", "build", "useItem", "species", "move", "buy", "feed", "pvpWin", "equip", "gene", "rename", "breedToggle", "demolish", "sculpt", "release", "craft"] as const;
export type ProgressKey = (typeof PROGRESS_KEYS)[number];

export function bump(g: PlayerGame, key: ProgressKey, n = 1): void {
  const p = (g.progress ??= []);
  const k = PROGRESS_KEYS.indexOf(key);
  while (p.length <= k) p.push(0);
  p[k] = Math.min(2_000_000_000, p[k]! + n);
}
const count = (g: PlayerGame, key: ProgressKey) => g.progress?.[PROGRESS_KEYS.indexOf(key)] ?? 0;

/** Chỉ số đo được từ trạng thái hiện tại; dùng cho cả nhiệm vụ ngày (lấy hiệu) và cốt truyện (lấy giá trị). */
const MEASURES = {
  ...Object.fromEntries(PROGRESS_KEYS.map((k) => [k, (g: PlayerGame) => count(g, k)])) as Record<ProgressKey, (g: PlayerGame) => number>,
  births: (g: PlayerGame) => [...g.world.species.values()].reduce((n, s) => n + s.born, 0),
  population: (g: PlayerGame) => g.world.individuals.length,
  tiles: (g: PlayerGame) => g.world.tiles.length,
  speciesAlive: (g: PlayerGame) => new Set(g.world.individuals.map((i) => i.speciesId)).size,
  pveLevel: (g: PlayerGame) => g.pveLevel,
  playerLevel: (g: PlayerGame) => g.world.playerLevel,
  buildings: (g: PlayerGame) => g.world.tiles.reduce((n, t) => n + (t.plots ?? []).filter((p) => p.kind === 0).length, 0),
  heroes: (g: PlayerGame) => g.world.individuals.filter((i) => i.flags & FLAG.HERO).length + g.souls.length,
  topLevel: (g: PlayerGame) => g.world.individuals.reduce((n, i) => Math.max(n, i.level), 0),
  maxTileLevel: (g: PlayerGame) => g.world.tiles.reduce((n, t) => Math.max(n, t.level ?? 1), 1),
  materials: (g: PlayerGame) => (g.world.stash.get("WOOD") ?? 0) + (g.world.stash.get("STONE") ?? 0),
  stash: (g: PlayerGame) => [...g.world.stash.values()].reduce((n, v) => n + v, 0),
  biggestGroup: (g: PlayerGame) => g.world.social?.groups.reduce((n, x) => Math.max(n, x.count), 0) ?? 0,
};
export type Measure = keyof typeof MEASURES;
// Giữ nguyên vị trí các chỉ số phụ trong quest_base của tài khoản cũ.
const MEASURE_KEYS: Measure[] = [...(Object.keys(MEASURES) as Measure[]).filter(k => k !== "craft"), "craft"];
const measure = (g: PlayerGame, m: Measure) => MEASURES[m](g);

export interface Reward { faith?: number; items?: [string, number][]; gene?: "Hiếm" | "Ít gặp" }
export interface QuestDef { id: string; title: string; desc: string; measure: Measure; target: number; reward: Reward }

/** Bể nhiệm vụ ngày (đo theo hiệu trong ngày). */
const DAILY: QuestDef[] = [
  { id: "d-pve", title: "Đẩy lùi Tử Địa", desc: "Thắng 2 trận viễn chinh.", measure: "pveWin", target: 2, reward: { faith: 30, items: [["DNA", 1]] } },
  { id: "d-fight", title: "Rèn bầy qua thử thách", desc: "Tham gia 3 trận viễn chinh, thắng hay thua đều tính.", measure: "pveFight", target: 3, reward: { faith: 20, items: [["FOOD", 3]] } },
  { id: "d-roll", title: "Dâng tín ngưỡng", desc: "Quay 1 lần ở Đền Thiên Giới.", measure: "roll", target: 1, reward: { faith: 10, items: [["INSURANCE", 1]] } },
  { id: "d-birth", title: "Thế hệ mới", desc: "Đón 5 con non ra đời trong lãnh thổ.", measure: "births", target: 5, reward: { faith: 25, items: [["FOOD", 3]] } },
  { id: "d-birth2", title: "Mùa sinh nở", desc: "Đón 12 con non ra đời trong lãnh thổ.", measure: "births", target: 12, reward: { faith: 40, items: [["SPEED6", 1]] } },
  { id: "d-feed", title: "Chăm đàn", desc: "Dùng 2 khẩu phần đa năng.", measure: "feed", target: 2, reward: { faith: 15, items: [["WOOD", 15]] } },
  { id: "d-use", title: "Ban phép lành", desc: "Dùng 3 vật phẩm bất kỳ.", measure: "useItem", target: 3, reward: { faith: 20, items: [["STONE", 15]] } },
  { id: "d-move", title: "Dẫn đàn di cư", desc: "Chuyển đàn sang ô khác 1 lần.", measure: "move", target: 1, reward: { faith: 15, items: [["FOOD", 2]] } },
  { id: "d-upgrade", title: "Vun đất", desc: "Nâng cấp 1 ô lãnh thổ.", measure: "upgrade", target: 1, reward: { faith: 40, items: [["DNA", 2]] } },
  { id: "d-buy", title: "Ghé chợ muôn loài", desc: "Mua 1 món ở chợ.", measure: "buy", target: 1, reward: { faith: 10, items: [["WOOD", 10]] } },
  { id: "d-equip", title: "Trang bị cho chiến binh", desc: "Đeo trang bị cho 1 cá thể.", measure: "equip", target: 1, reward: { faith: 15, items: [["STONE", 10]] } },
  { id: "d-care", title: "Định luật cho lúc vắng", desc: "Bật hoặc tắt sinh sản / bảo vệ cho đàn 1 lần.", measure: "breedToggle", target: 1, reward: { faith: 10, items: [["FOOD", 2]] } },
  { id: "d-craft", title: "Lò rèn đỏ lửa", desc: "Rèn 1 món trang bị.", measure: "craft", target: 1, reward: { faith: 20 } },
];
const FORGE_BONUS: QuestDef = { id: "b-craft", title: "Thợ rèn lành nghề", desc: "Rèn 5 món trong ngày.", measure: "craft", target: 5, reward: { faith: 50 } };
export const DAILY_BONUS: Reward = { faith: 30, items: [["DNA", 2], ["SPEED6", 1]] };

/** Điểm danh 7 ngày (theo chuỗi ngày liên tiếp). */
export const CHECKIN: Reward[] = [
  { faith: 20 }, { items: [["FOOD", 5]] }, { items: [["SPEED6", 2]] }, { faith: 50 },
  { items: [["DNA", 5]] }, { items: [["SPEED72", 1]] }, { gene: "Hiếm", faith: 50 },
];

/** Chuỗi cốt truyện / hướng dẫn: mục tiêu đo theo giá trị tuyệt đối. */
export const STORY: (QuestDef & { text: string })[] = [
  { id: "s1", title: "Hơi thở đầu tiên", measure: "rename", target: 1, desc: "Mở Sinh vật, chọn một cá thể và đặt tên cho nó.",
    text: "Ngươi là một vị thần cần tín ngưỡng. Thế giới này vừa thức dậy, và những sinh linh đầu tiên đang chờ được gọi tên.", reward: { faith: 20 } },
  { id: "s2", title: "Bữa ăn đầu tiên", measure: "feed", target: 1, desc: "Ở Lãnh thổ, bấm \"Dùng một khẩu phần\" cho một ô có đàn.",
    text: "Đàn no thì sinh con. Đàn đói thì tản đi và quên mất ngươi.", reward: { items: [["FOOD", 5]] } },
  { id: "s3", title: "Dẫn lối", measure: "move", target: 1, desc: "Chọn vài cá thể, chuyển sang một ô bên cạnh còn trống.",
    text: "Một ô đầy quá thì cỏ cạn. Hãy dẫn đàn tới nơi rộng rãi hơn.", reward: { faith: 20 } },
  { id: "s4", title: "Bầy Gặm ở bìa rừng", measure: "pveLevel", target: 1, desc: "Vào Viễn chinh, thắng ải 1-1.",
    text: "Ở mép thế giới có những con thú mắt đỏ. Chúng là tàn dư của một thế giới đã bị lãng quên.", reward: { items: [["SPEED6", 2]] } },
  { id: "s5", title: "Thế hệ mới", measure: "births", target: 20, desc: "Có tổng cộng 20 con non ra đời trong lãnh thổ (dùng Tua 6 nhịp nếu muốn nhanh).",
    text: "Mỗi con non mang một chút của cha mẹ, và đôi khi một điều chưa từng có.", reward: { items: [["DNA", 5]] } },
  { id: "s6", title: "Trao vũ khí", measure: "equip", target: 1, desc: "Mở một cá thể, đeo Gậy gỗ hoặc Rìu đá từ kho.",
    text: "Bầy của ngươi không cần giống ai. Chúng chỉ cần sống sót.", reward: { faith: 30 } },
  { id: "s7", title: "Dâng lễ Thiên Giới", measure: "roll", target: 1, desc: "Vào Chợ, quay 1 lần ở Đền Thiên Giới (bể 10 điểm).",
    text: "Các vị thần khác ở Thiên Giới nhận tín ngưỡng và trả lại quà. Đừng dâng hết: đàn con mới là gốc rễ.", reward: { items: [["INSURANCE", 1], ["FOOD", 3]] } },
  { id: "s8", title: "Đất lành", measure: "upgrade", target: 1, desc: "Nâng cấp một ô (cần gỗ, đá và tín ngưỡng).",
    text: "Ô được vun xới chứa thêm nhiều sinh linh và hồi cỏ nhanh hơn.", reward: { items: [["WOOD", 40], ["STONE", 30]] } },
  { id: "s9", title: "Đẩy lùi bìa rừng", measure: "pveLevel", target: 3, desc: "Thắng tới ải 1-3.",
    text: "Mỗi ải thắng là một mảnh đất giành lại từ Tử Địa và một Bia Đá Cổ để đọc.", reward: { faith: 50, items: [["CHALLENGE", 1]] } },
  { id: "s10", title: "Công trình đầu tiên", measure: "buildings", target: 1, desc: "Xây Cây Thần (có sẵn trong kho) trên một ô.",
    text: "Cây Thần nuôi đàn ngay cả khi ngươi vắng mặt.", reward: { faith: 50 } },
  { id: "s11", title: "Loài thứ tư", measure: "species", target: 1, desc: "Gieo một loài mới ở Lãnh thổ (thử chế độ ăn khác).",
    text: "Một thế giới chỉ có một loài thì mong manh. Nhiều loài thì có chuỗi thức ăn, có cạnh tranh, có cộng sinh.", reward: { items: [["FOOD", 10]] } },
  { id: "s12", title: "Lãnh thổ 12 ô", measure: "tiles", target: 12, desc: "Mở rộng lãnh thổ lên 12 ô (thắng ải hoặc dùng vé ô).",
    text: "Đất rộng thì đàn có chỗ tỏa ra, và Tử Địa lùi xa thêm một bước.", reward: { items: [["SPEED72", 1]] } },
  { id: "s13", title: "Trùm chương 1: Vua Bầy Gặm", measure: "pveLevel", target: 6, desc: "Thắng ải 1-6, hạ Vua Bầy Gặm.",
    text: "Kẻ đứng đầu Bầy Gặm từng là con cưng của một vị thần. Giờ nó chỉ còn biết đói.", reward: { faith: 100, items: [["HERO", 1]] } },
  { id: "s14", title: "Anh hùng thức tỉnh", measure: "heroes", target: 1, desc: "Có 1 anh hùng (dùng Dấu ấn anh hùng vừa nhận, hoặc chờ cá thể tự thức tỉnh khi lên cấp).",
    text: "Anh hùng mang linh hồn. Khi chết, linh hồn ở lại chờ được hồi sinh.", reward: { items: [["REVIVE", 1]] } },
  { id: "s15", title: "Cấp Thần 3", measure: "playerLevel", target: 3, desc: "Lên cấp người chơi 3 (kinh nghiệm từ trận, công trình, năm game).",
    text: "Tín ngưỡng tích tụ thành uy danh. Uy danh cho phép xây thêm công trình và giữ thêm anh hùng.", reward: { faith: 60, items: [["DNA", 5]] } },
  { id: "s16", title: "Gene mới", measure: "gene", target: 1, desc: "Tiêm một mẫu gene cho một cá thể (mẫu gene có từ vé quay hoặc Kho Gene).",
    text: "Tiến hóa không chỉ chờ may rủi. Một vị thần có thể ban một món quà.", reward: { faith: 40, items: [["SPEED6", 2]] } },
  { id: "s17", title: "Quần thể 60 con", measure: "population", target: 60, desc: "Nuôi lãnh thổ tới 60 cá thể.",
    text: "Mỗi sinh linh sống là một lời cầu nguyện nhỏ gửi về ngươi.", reward: { items: [["SPEED2", 1]] } },
  { id: "s18", title: "Trùm chương 2: Mẹ Nhớt", measure: "pveLevel", target: 12, desc: "Thắng ải 2-6 ở Đầm Sương.",
    text: "Trong sương có một người mẹ vẫn ấp những quả trứng không bao giờ nở.", reward: { faith: 150, gene: "Ít gặp" } },
  { id: "s19", title: "Thách đấu thần láng giềng", measure: "pvpWin", target: 1, desc: "Thắng 1 trận thách đấu với người chơi khác.",
    text: "Các vị thần tranh đất vì đất là nơi tín ngưỡng mọc lên.", reward: { faith: 100, items: [["CHALLENGE", 1]] } },
  { id: "s20", title: "Trùm chương 3: Rùa Núi Cổ", measure: "pveLevel", target: 18, desc: "Thắng ải 3-6 ở Núi Xám.",
    text: "Kẻ không bao giờ thay đổi sẽ hóa đá. Hãy để đàn của ngươi tiến hóa.", reward: { faith: 200, items: [["TILE_HIGH", 1]] } },
  { id: "s21", title: "Trùm chương 4: Bọ Cạp Than", measure: "pveLevel", target: 24, desc: "Thắng ải 4-6 ở Sa Mạc Lửa.",
    text: "Mạnh nhất chưa chắc sống lâu nhất.", reward: { faith: 250, gene: "Hiếm" } },
  { id: "s22", title: "Trùm chương 5: Đại Bàng Tuyết", measure: "pveLevel", target: 30, desc: "Thắng ải 5-6 ở Băng Nguyên.",
    text: "Đôi cánh đưa đi xa, nhưng tổ mới là nơi trở về.", reward: { faith: 300, items: [["HERO", 1]] } },
  { id: "s23", title: "Sứ Giả Bị Lãng Quên", measure: "pveLevel", target: 36, desc: "Thắng ải 6-6 ở đáy Hố Sao.",
    text: "Anh hùng cuối cùng của vị thần đầu tiên vẫn chờ. Hãy cho nó được nghỉ ngơi.", reward: { faith: 500, gene: "Hiếm", items: [["TILE_HIGH", 1]] } },
];

/** Ngày theo giờ Việt Nam (UTC+7), đổi lúc 0 giờ. */
export const questDay = (now: number) => Math.floor((now + 7 * 3_600_000) / 86_400_000);

function emptyQuest(): QuestState { return { day: -1, base: [], claimed: 0, story: 0, checkinDay: -1, streak: 0 }; }

/** Sang ngày mới thì chốt chỉ số đầu ngày. Trả về true nếu trạng thái đổi (cần lưu). */
export function syncQuestDay(g: PlayerGame, now: number): boolean {
  const q = (g.quest ??= emptyQuest()), day = questDay(now);
  // Giữ bộ nhiệm vụ đang làm và các phần thưởng đã nhận tới hết ngày chuyển phiên bản.
  if (q.day === day && q.base.length >= MEASURE_KEYS.length - 1) return false;
  q.day = day; q.claimed = 0; q.base = MEASURE_KEYS.map((m) => measure(g, m));
  return true;
}

export function dailyQuests(g: PlayerGame): QuestDef[] {
  const day = g.quest?.day ?? 0, rng = new Rng((g.world.seed ^ Math.imul(day + 1, 0x2c1b3c6d)) >>> 0);
  const legacy = g.quest?.base.length === MEASURE_KEYS.length - 1;
  const pool = legacy ? DAILY.filter(d => d.measure !== "craft") : [...DAILY], out: QuestDef[] = [];
  // Ba nhiệm vụ khác nhau; không lấy hai nhiệm vụ cùng chỉ số (vd hai cái "con non").
  while (out.length < 3 && pool.length) { const q = pool.splice(rng.int(pool.length), 1)[0]!; if (!out.some((x) => x.measure === q.measure)) out.push(q); }
  return out;
}
function dailyProgress(g: PlayerGame, q: QuestDef): number {
  const base = g.quest?.base[MEASURE_KEYS.indexOf(q.measure)] ?? (q.measure === "craft" ? 0 : measure(g, q.measure));
  return Math.max(0, measure(g, q.measure) - base);
}

function giveReward(g: PlayerGame, r: Reward, seed: number): string[] {
  const got: string[] = [];
  if (r.faith) { g.world.faith += r.faith * 100; got.push(`${r.faith} tín ngưỡng`); }
  for (const [code, qty] of r.items ?? []) { g.world.stash.set(code, (g.world.stash.get(code) ?? 0) + qty); got.push(`${qty} ${code}`); }
  if (r.gene) {
    const list = [...cfg.genes.values()].filter((d) => d.rarity === r.gene && d.heritable !== "Không" && d.code !== "HY038");
    const pick = new Rng(seed >>> 0).pick(list);
    g.world.stash.set("GENE:" + pick.code, (g.world.stash.get("GENE:" + pick.code) ?? 0) + 1);
    got.push(`mẫu gene ${pick.name}`);
  }
  return got;
}

export function claimQuest(g: PlayerGame, action: "daily" | "bonus" | "forgeBonus" | "story" | "checkin", index: number | undefined, now: number, names: (code: string) => string): string {
  syncQuestDay(g, now);
  const q = g.quest!;
  const say = (title: string, got: string[]) => `${title}: nhận ${got.map((x) => x.replace(/^(\d+) ([A-Z_:0-9]+)$/, (_m, n, code) => `${n} ${names(code)}`)).join(", ")}.`;
  if (action === "daily") {
    const list = dailyQuests(g), k = index ?? -1, def = list[k];
    if (!def) throw new GameError("Nhiệm vụ ngày không tồn tại.");
    if (q.claimed & (1 << k)) throw new GameError("Đã nhận thưởng nhiệm vụ này hôm nay.");
    if (dailyProgress(g, def) < def.target) throw new GameError("Nhiệm vụ chưa hoàn thành.");
    q.claimed |= 1 << k;
    return say(def.title, giveReward(g, def.reward, g.world.seed ^ q.day ^ k));
  }
  if (action === "forgeBonus") {
    if (q.claimed & 16) throw new GameError("Đã nhận thưởng rèn hôm nay.");
    if (dailyProgress(g, FORGE_BONUS) < FORGE_BONUS.target) throw new GameError("Cần rèn đủ 5 món hôm nay.");
    q.claimed |= 16;
    return say(FORGE_BONUS.title, giveReward(g, FORGE_BONUS.reward, g.world.seed ^ q.day));
  }
  if (action === "bonus") {
    if (q.claimed & 8) throw new GameError("Đã nhận Quà Thiên Giới hôm nay.");
    if ((q.claimed & 7) !== 7) throw new GameError("Cần nhận thưởng đủ 3 nhiệm vụ ngày trước.");
    q.claimed |= 8;
    return say("Quà Thiên Giới", giveReward(g, DAILY_BONUS, g.world.seed ^ q.day));
  }
  if (action === "checkin") {
    if (q.checkinDay === q.day) throw new GameError("Hôm nay đã điểm danh.");
    q.streak = q.checkinDay === q.day - 1 ? (q.streak % 7) + 1 : 1;
    q.checkinDay = q.day;
    return say(`Điểm danh ngày ${q.streak}`, giveReward(g, CHECKIN[q.streak - 1]!, g.world.seed ^ q.day ^ 0x7777));
  }
  const def = STORY[q.story];
  if (!def) throw new GameError("Đã hoàn thành toàn bộ cốt truyện hiện có.");
  if (measure(g, def.measure) < def.target) throw new GameError("Nhiệm vụ cốt truyện chưa hoàn thành.");
  q.story++;
  g.xp += 20;
  return say(def.title, giveReward(g, def.reward, g.world.seed ^ (q.story * 0x9e37)));
}

const rewardView = (r: Reward) => ({ faith: r.faith ?? 0, items: r.items ?? [], gene: r.gene });

export function questView(g: PlayerGame, now: number) {
  const q = g.quest ?? emptyQuest(), day = questDay(now), fresh = q.day === day;
  const daily = dailyQuests(g).map((d, k) => {
    const progress = fresh ? Math.min(d.target, dailyProgress(g, d)) : 0;
    return { index: k, id: d.id, title: d.title, desc: d.desc, progress, target: d.target, done: progress >= d.target, claimed: fresh && !!(q.claimed & (1 << k)), reward: rewardView(d.reward) };
  });
  const forged = fresh ? Math.min(FORGE_BONUS.target, dailyProgress(g, FORGE_BONUS)) : 0;
  const story = STORY[q.story];
  const next = stageInfo(g.pveLevel + 1);
  return {
    day, resetsAt: (day + 1) * 86_400_000 - 7 * 3_600_000,
    forgeBonus: { ...FORGE_BONUS, progress: forged, done: forged >= FORGE_BONUS.target, claimed: fresh && !!(q.claimed & 16), reward: rewardView(FORGE_BONUS.reward) },
    daily, bonus: { done: fresh && (q.claimed & 7) === 7, claimed: fresh && !!(q.claimed & 8), reward: rewardView(DAILY_BONUS) },
    checkin: { streak: q.streak, today: q.checkinDay === day, next: q.checkinDay === day - 1 ? (q.streak % 7) + 1 : 1, rewards: CHECKIN.map(rewardView) },
    story: story ? { index: q.story, total: STORY.length, title: story.title, text: story.text, desc: story.desc, progress: Math.min(story.target, measure(g, story.measure)), target: story.target, reward: rewardView(story.reward) } : null,
    storyDone: q.story, storyTotal: STORY.length,
    pve: next,
  };
}
export type QuestView = ReturnType<typeof questView>;

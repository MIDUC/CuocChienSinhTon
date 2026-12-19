/**
 * Chương PvE (thiết kế 01-cot-truyen §6–7): 6 chương × 6 ải, ải thứ 6 là trùm.
 * Mỗi ải thắng lần đầu mở một Bia Đá Cổ (một dòng ghi chép của vị thần bị lãng quên).
 * Sau chương 6, ải tiếp tục ở "Hố Sao sâu" với độ khó tăng dần, không còn bia mới.
 */
export const STAGES_PER_CHAPTER = 6;

export interface Chapter { name: string; region: string; faction: string; boss: string; body: string[]; terrain: string[]; lore: string[] }

// Mỗi phần tử là một vé đồng xác suất. Hố Sao có một vé Đất Thiêng trên 20.
export const CHAPTERS: Chapter[] = [
  { name: "Đồng Cỏ Khởi Nguyên", region: "Đồng cỏ, Rừng", faction: "Bầy Gặm", boss: "Vua Bầy Gặm", body: ["HT039", "HT038"], terrain: ["DONG_CO", "DONG_CO", "DONG_CO", "DONG_CO", "DONG_CO", "DONG_CO", "RUNG", "RUNG", "RUNG", "HO"],
    lore: [
      "Bia 1: Ta từng có một thế giới. Đồng cỏ của ta xanh đến tận chân trời.",
      "Bia 2: Muông thú của ta sinh sôi, và tín ngưỡng dâng lên như sương sớm.",
      "Bia 3: Rồi ta mải mê Thiên Giới, đổi tín ngưỡng lấy những món quà lấp lánh.",
      "Bia 4: Ta quên mất đàn con. Chúng đói, chúng tản đi, chúng không còn gọi tên ta.",
      "Bia 5: Bầy Gặm là những gì còn lại: đói, đông, và không còn nhớ mình là ai.",
      "Bia 6: Nếu ngươi đọc được dòng này, hãy nhớ: thần sống nhờ muông thú, không phải ngược lại.",
    ] },
  { name: "Đầm Sương", region: "Hồ, Đầm lầy", faction: "Bóng Sương", boss: "Mẹ Nhớt", body: ["HT038", "HT055"], terrain: ["HO", "HO", "HO", "DAM_LAY", "DAM_LAY", "DAM_LAY", "DAM_LAY", "RUNG_NAM", "RUNG_NAM", "BAI_BIEN"],
    lore: [
      "Bia 7: Vị thần thứ hai yêu sương mù. Thế giới của nàng là những mặt hồ phẳng lặng.",
      "Bia 8: Nàng giấu đàn con trong sương để không thần nào cướp được.",
      "Bia 9: Nhưng sương dày đến mức chính nàng cũng không còn thấy chúng.",
      "Bia 10: Những con thú gầy đi, trong suốt dần, học cách đánh lén để sống.",
      "Bia 11: Khi tín ngưỡng cạn, hồ đặc lại thành nhớt.",
      "Bia 12: Mẹ Nhớt vẫn ấp những quả trứng không bao giờ nở.",
    ] },
  { name: "Núi Xám", region: "Núi đá, Hang tối", faction: "Khổng Thạch", boss: "Rùa Núi Cổ", body: ["HT055", "CB014"], terrain: ["NUI_DA", "NUI_DA", "NUI_DA", "NUI_DA", "NUI_DA", "HANG_TOI", "HANG_TOI", "HANG_TOI", "HANG_PHA_LE", "NUI_CAO"],
    lore: [
      "Bia 13: Thần Đá không tin vào thay đổi. Muông thú của ngài không bao giờ tiến hóa.",
      "Bia 14: Mai đá mỗi đời một dày, nhưng chân mỗi đời một chậm.",
      "Bia 15: Khi mùa đông dài đến, không loài nào kịp thích nghi.",
      "Bia 16: Chúng đứng yên, hóa đá, chờ một mệnh lệnh không bao giờ tới.",
      "Bia 17: Thần Đá ngồi giữa đàn tượng của mình và gọi đó là vĩnh cửu.",
      "Bia 18: Rùa Núi Cổ là con cuối cùng còn thở. Nó chậm, nhưng chưa từng ngừng đi.",
    ] },
  { name: "Sa Mạc Lửa", region: "Sa mạc, Núi lửa", faction: "Nhớt Độc", boss: "Bọ Cạp Than", body: ["CB014", "HT039"], terrain: ["SA_MAC", "SA_MAC", "SA_MAC", "SA_MAC", "SA_MAC", "NUI_LUA", "NUI_LUA", "NUI_LUA", "DAT_DOC", "DAT_DOC"],
    lore: [
      "Bia 19: Thần Lửa muốn đàn con mạnh nhất, nên chỉ giữ lại những con sống sót qua lửa.",
      "Bia 20: Mỗi mùa ngài đốt cháy một nửa thế giới để thử thách chúng.",
      "Bia 21: Những con còn lại cứng như than, nhưng không còn sinh nổi con non.",
      "Bia 22: Thế giới mạnh nhất cũng là thế giới vắng nhất.",
      "Bia 23: Ngài cầu tín ngưỡng, nhưng không còn ai đủ sống để cầu nguyện.",
      "Bia 24: Bọ Cạp Than giữ cát nóng như giữ một lời hứa đã nguội.",
    ] },
  { name: "Băng Nguyên", region: "Băng giá, Núi cao", faction: "Hồng Huyết", boss: "Đại Bàng Tuyết", body: ["HT038", "HT055"], terrain: ["BANG_GIA", "BANG_GIA", "BANG_GIA", "BANG_GIA", "BANG_GIA", "NUI_CAO", "NUI_CAO", "NUI_CAO", "BIEN_SAU", "BIEN_SAU"],
    lore: [
      "Bia 25: Thần Gió cho muông thú đôi cánh, để chúng bay khỏi mọi hiểm nguy.",
      "Bia 26: Chúng bay xa đến mức quên đường về tổ.",
      "Bia 27: Không có tổ, không có con non. Không có con non, không có ngày mai.",
      "Bia 28: Băng phủ lên những ngọn núi không còn ai làm tổ.",
      "Bia 29: Hồng Huyết là những kẻ săn ở lại, ăn cả những gì còn sót.",
      "Bia 30: Đại Bàng Tuyết vẫn lượn vòng, tìm một tổ đã tan từ lâu.",
    ] },
  { name: "Hố Sao", region: "Tử Địa", faction: "Thú Tử Địa", boss: "Sứ Giả Bị Lãng Quên", body: ["HT039", "CB014", "HT055"], terrain: ["DONG_CO", "RUNG", "HO", "DAM_LAY", "RUNG_NAM", "BAI_BIEN", "NUI_DA", "HANG_TOI", "HANG_PHA_LE", "NUI_CAO", "SA_MAC", "NUI_LUA", "DAT_DOC", "BANG_GIA", "BIEN_SAU", "DONG_CO", "RUNG", "HO", "NUI_DA", "DAT_THIENG"],
    lore: [
      "Bia 31: Ở đáy Hố Sao là nơi các thế giới bị lãng quên rơi xuống.",
      "Bia 32: Vị thần đầu tiên không để thế giới chết. Ngài chỉ ngừng nhìn nó.",
      "Bia 33: Anh hùng cuối cùng của ngài vẫn canh giữ, chờ ngài quay lại.",
      "Bia 34: Tử Địa không ác. Tử Địa chỉ đói, như mọi thứ bị bỏ quên.",
      "Bia 35: Ngươi đã đi qua sáu thế giới đổ nát. Thế giới của ngươi vẫn còn sống.",
      "Bia 36: Hãy nhìn đàn con của ngươi. Chừng nào ngươi còn nhìn, chúng còn nhớ tên ngươi.",
    ] },
];
export const LORE_COUNT = CHAPTERS.reduce((n, c) => n + c.lore.length, 0);

export interface StageInfo { stage: number; chapter: number; chapterName: string; inChapter: number; boss: boolean; enemy: string; deep: boolean }

/** Thông tin ải thứ `stage` (đếm từ 1). */
export function stageInfo(stage: number): StageInfo {
  const index = Math.floor((stage - 1) / STAGES_PER_CHAPTER);
  const deep = index >= CHAPTERS.length;
  const c = CHAPTERS[Math.min(index, CHAPTERS.length - 1)]!;
  const inChapter = ((stage - 1) % STAGES_PER_CHAPTER) + 1;
  const boss = inChapter === STAGES_PER_CHAPTER;
  return {
    stage, chapter: index + 1, chapterName: deep ? `Hố Sao sâu ${index - CHAPTERS.length + 1}` : c.name, inChapter, boss, deep,
    enemy: boss ? (deep ? `Bóng của ${c.boss}` : c.boss) : `${c.faction} ${deep ? "lạc lối" : ""}`.trim(),
  };
}

/** Các Bia Đá Cổ đã mở theo số ải đã thắng. */
export function unlockedLore(pveLevel: number): string[] {
  return CHAPTERS.flatMap((c) => c.lore).slice(0, Math.min(pveLevel, LORE_COUNT));
}

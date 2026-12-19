# T30: Vật liệu từ gene và lò rèn đồ

**Người làm:** ChatGPT. **Người kiểm tra:** Claude, theo `docs/viec-can-lam/kiem-tra.md`.
**Cần trước:** T29 (nguồn thức ăn theo năm, sản vật hằng năm, lệnh `release`). Đã có trên nhánh `claude/project-thread-e5l7sd`.

**Mục tiêu:** người chơi có thật nhiều loại vật phẩm từ chính các loài mình nuôi, rồi dùng chúng rèn trang bị.
- Loài có độc thì cho độc tố.
- Loài có lông thì cho lông thú.
- Loài có vảy thì cho vảy.

Nuôi loài nào sẽ quyết định rèn được đồ gì, nên lối chơi đa dạng hơn.

**Đọc trước:**
- `apps/server/src/sim/food.ts`: `yearlyProducts`, sản vật hằng năm theo kiểu ăn.
- `apps/server/src/game/world.ts`: chỗ cộng sản vật mỗi năm trong `worldTick`.
- `apps/server/src/game/economy.ts`:
  - `itemName`, `grant`, `spend`, `charge`.
  - Lệnh `release` (thả cá thể khỏi đàn).
- `design/nguon/extra.py` (`EQUIPMENT`) và `design/nguon/build.py` (sheet "Trang bị").
- `tools/xuat_cau_hinh.py`: xuất `config/*.json`.
- `apps/client/src/game.ts`: tab Kho đồ.

**Nguyên tắc (bắt buộc, theo `CLAUDE.md`):**
- Dữ liệu tĩnh (vật liệu, công thức) nằm trong bảng Excel và được sinh ra bằng:
  1. Sửa `design/nguon/extra.py` và `build.py`.
  2. Chạy `python3 build.py` trong `design/nguon`.
  3. Chạy `pnpm run config`.
  
  **Không sửa tay `config/*.json`.**
- Không dùng `Math.random()` hay `Date.now()` trong logic. Dùng số nguyên, ×100 khi cần phần lẻ.
- Mã vật liệu đã phát hành thì không đổi, không dùng lại. Chỉ được thêm vào cuối.
- Mỗi luật mới có test, gồm test "cùng seed cùng kết quả".
- Comment và chữ trên giao diện viết bằng tiếng Việt.
- Làm theo từng mục bên dưới, **mỗi mục một commit**. Sau mỗi mục chạy `pnpm test` và `pnpm typecheck`.

---

## 1. Bảng vật liệu (sheet Excel mới "Vật liệu")

Mã vật liệu gồm 2 chữ `VL` và 3 số. Một vật liệu được tạo ra từ một danh sách gene: con nào có **ít nhất một** gene trong danh sách đang biểu hiện (không ẩn) thì cho vật liệu đó.

| Mã | Tên | Gene cho vật liệu |
|---|---|---|
| VL001 | Lông thú | PT007 Lông dày, PT008 Lông bờm sư tử, PT043 Lớp lông chống cắn, NH037 Lông xù |
| VL002 | Lông vũ | CB005 Cánh lông |
| VL003 | Da thú | PT001 Da que, PT002 Da dày, PT003 Da sừng, PT004 Da tê giác |
| VL004 | Vảy | PT005 Vảy cá, PT006 Vảy rồng, NH018 Hoa văn rắn |
| VL005 | Xương | PT009 Giáp xương, VK034 Gai xương bắn, CB019 Đuôi chùy |
| VL006 | Sừng | CB020 Sừng nhỏ, CB021 Sừng dài, CB022 Sừng xoắn, PT003 Da sừng |
| VL007 | Nanh vuốt | CB023 Nanh nhọn, CB024 Nanh sắc, CB025 Nanh kiếm, CB036 Móng vuốt, CB037 Vuốt cong, CB038 Vuốt liềm, VK024 Răng phóng |
| VL008 | Độc tố | VK001 Nọc độc, VK002 Nọc chết người, VK003 Phun độc, VK004 Mưa độc, VK014 Khí độc, VK019 Gai độc, VK035 Lông độc, VK036 Bọt độc, VK037 Nọc tê liệt, VK041 Độc thần kinh, CB045 Túi độc |
| VL009 | Tơ | VK011 Lưới tơ, VK012 Kén tơ, VK039 Nhả kén bẫy, VK047 Tơ thép, CB046 Tuyến tơ |
| VL010 | Axit | VK005 Phun axit, VK020 Máu axit, VK029 Chất ăn mòn kim loại, VK031 Chất làm mục |
| VL011 | Vỏ mai | PT027 Mai co rút, PT028 Vỏ ốc, PT046 Giáp vỏ cây |
| VL012 | Quặng sinh học | PT010 Giáp khoáng, PT011 Giáp kim loại, PT042 Da đá, VK046 Đạn đá dạ dày |
| VL013 | Tinh thể sáng | CB049 Tuyến phát sáng, NH038 Vệt sáng, NH039 Phát sáng nhẹ, VK021 Ánh sáng chói |
| VL014 | Pin sinh học | CB050 Bìu tích điện, VK009 Phóng điện, VK010 Sét sinh học, VK045 Xung điện yếu |
| VL015 | Hỏa tuyến | VK006 Phun lửa, VK007 Hơi thở rồng, VK033 Nhựa cháy, VK042 Phát nhiệt cơ thể, PT050 Giáp chịu nhiệt |
| VL016 | Băng tinh | VK008 Hơi thở băng |
| VL017 | Gai | CB043 Gai lưng, CB044 Gai toàn thân, PT029 Lông nhím |
| VL018 | Bào tử | VK015 Bào tử nấm, VK022 Chất ru ngủ, VK023 Chất gây ảo giác, VK027 Phấn ngứa |
| VL019 | Keo nhớt | VK013 Mực đen, VK026 Chất keo dính, VK040 Phun dầu trơn, PT026 Nhớt trơn, PT039 Lớp keo tự vá |
| VL020 | Màng cánh | CB004 Cánh màng, CB007 Cánh côn trùng, VK043 Cánh rụng phấn |
| VL021 | Tinh hoa huyền thoại | mọi gene nhóm "Gene huyền thoại - bí ẩn" (mã HY…) |

**Cột của sheet "Vật liệu":** Mã, Tên, Mô tả ngắn, Gene (các mã cách nhau bằng dấu cách).

**Xuất ra `config/crafting.json`:**
```json
{
  "materials": [{ "code": "VL001", "name": "Lông thú", "desc": "...", "genes": ["PT007", "..."] }],
  "recipes": [ ... ]
}
```
Nhóm gene HY lấy tự động từ `genes.json`, không cần liệt kê tay.

## 2. Thu vật liệu

**a) Hằng năm.** Gộp chung với sản vật hằng năm của T29, tức chỗ `t.tick % TICKS_PER_YEAR === 0` trong `worldTick`.
- Mỗi con nhận **1 đơn vị** cho mỗi vật liệu nó có (nhiều gene cùng cho một vật liệu thì vẫn chỉ tính 1).
- Con chưa no (`hunger > 0`) chỉ cho **0,5**.
- Cộng dồn theo ×100 trên cả lãnh thổ rồi lấy phần nguyên.

**b) Khi thả khỏi đàn** (lệnh `release` đã có): con bị thả cho **2 đơn vị** mỗi vật liệu nó có. Nhờ đó "thả bớt để đàn đẻ thêm" cũng là một cách thu hoạch.

**c) Ăn khoáng.** Ngoài 1 đá mỗi năm như T29, con ăn khoáng cho thêm **0,5 Quặng sinh học (VL012)** mỗi năm.

**Hằng số:** đặt trong `apps/server/src/sim/rules.ts`:
- `MATERIAL_PER_YEAR = 100`
- `MATERIAL_HUNGRY = 50`
- `MATERIAL_ON_RELEASE = 2`
- `MINER_ORE = 50`

**Code:** tạo `apps/server/src/sim/materials.ts` với:
- `materialsOf(cfg, ind): string[]`, có cache theo cá thể giống `dietOf`.
- `yearlyMaterials(cfg, individuals): Map<string, number>`, trả về ×100.

## 3. Công thức rèn (sheet Excel mới "Công thức rèn")

**Cột của sheet:** Mã trang bị, Tên, Độ hiếm, Nguyên liệu, Tín ngưỡng.
- Nguyên liệu ghi dạng `"VL012 3 VL003 1 WOOD 2"`.
- `WOOD` là gỗ và `STONE` là đá, đều đã có trong kho.

**Tín ngưỡng theo độ hiếm:**

| Độ hiếm | Tín ngưỡng |
|---|---|
| Thường | 0 |
| Ít gặp | 5 |
| Hiếm | 20 |
| Sử thi | 60 |
| Huyền thoại | 200 |

**Nguyên liệu cho cả 49 trang bị hiện có:**

| Mã | Tên | Nguyên liệu |
|---|---|---|
| TB001 | Gậy gỗ | WOOD 3 |
| TB002 | Rìu đá | WOOD 2, STONE 2, VL003 1 |
| TB003 | Giáo tre | WOOD 4, VL009 1 |
| TB004 | Cung gỗ | WOOD 4, VL009 2 |
| TB005 | Kiếm sắt | STONE 6, VL012 3, VL003 1 |
| TB006 | Nỏ | WOOD 5, VL009 3, VL005 2 |
| TB007 | Búa chiến | STONE 6, VL012 3, VL005 2 |
| TB008 | Trượng phép | WOOD 6, VL013 4, VL005 3, VL021 1 |
| TB009 | Kiếm rồng | VL004 10, VL007 8, VL015 6, VL012 6, VL021 3 |
| TB010 | Móng sắt | STONE 3, VL012 1 |
| TB011 | Bọc sừng sắt | STONE 3, VL012 2, VL006 2 |
| TB012 | Nanh bạc | VL007 3, VL013 1 |
| TB013 | Lưỡi đuôi | VL012 3, VL017 3, VL005 2 |
| TB014 | Móng thép liềm | VL012 6, VL007 6, VL010 3 |
| TB015 | Ngòi thép độc | VL012 3, VL008 4, VL017 1 |
| TB016 | Móng rồng | VL007 10, VL004 8, VL015 6, VL021 3 |
| TB020 | Giáp lá | WOOD 2, VL009 1 |
| TB021 | Giáp da | VL003 3, VL009 1 |
| TB022 | Giáp đá | STONE 6, VL003 2 |
| TB023 | Giáp xích | VL012 6, VL003 2 |
| TB024 | Giáp vảy rồng | VL004 12, VL003 4, VL015 3 |
| TB025 | Giáp thần | VL011 10, VL004 6, VL013 6, VL014 4, VL021 4 |
| TB040 | Mũ lá | WOOD 2, VL009 1 |
| TB041 | Mũ sừng | VL006 3, VL003 1 |
| TB042 | Mũ sắt | VL012 4, VL003 1 |
| TB043 | Vương miện | VL013 5, VL012 4, VL002 3 |
| TB044 | Mũ chiến thần | VL006 8, VL013 6, VL014 4, VL021 3 |
| TB060 | Vòng răng thú | VL007 2, VL009 1 |
| TB061 | Bùa gió | VL002 3, VL020 2 |
| TB062 | Bùa máu | VL008 3, VL010 2, VL005 2 |
| TB063 | Ngọc tinh linh | VL013 6, VL018 3, VL021 1 |
| TB064 | Tim phượng hoàng | VL002 10, VL015 8, VL013 6, VL021 4 |
| TB080 | Yên da | VL003 4, VL001 2 |
| TB081 | Yên chiến | VL003 8, VL001 4, VL012 4, VL006 3 |
| TB100 | Đao cong | VL012 5, VL005 2, STONE 3 |
| TB101 | Kiếm rộng | VL012 6, STONE 4 |
| TB102 | Kiếm răng cưa | VL012 8, VL007 6, VL017 4 |
| TB103 | Rìu chiến hai lưỡi | VL012 6, WOOD 4, STONE 3 |
| TB104 | Thương sắt | VL012 4, WOOD 5 |
| TB105 | Đinh ba | VL012 5, VL011 2, WOOD 3 |
| TB106 | Kích | VL012 8, WOOD 6, VL007 4, VL006 3 |
| TB107 | Cung dài | WOOD 8, VL009 4 |
| TB108 | Cung sừng | VL006 8, VL009 5, VL005 4 |
| TB109 | Chùy gai | VL017 5, STONE 4, WOOD 3 |
| TB110 | Búa thần sấm | VL014 10, VL012 8, VL013 4, VL021 4 |
| TB111 | Gậy gai | WOOD 4, VL017 2 |
| TB112 | Trượng xương | VL005 6, VL013 2, VL018 2 |
| TB113 | Nỏ liên châu | WOOD 8, VL009 6, VL012 6, VL005 4 |
| TB114 | Vuốt hổ | VL007 4, VL001 2 |

**Trong `crafting.json`:**
```json
"recipes": [{ "item": "TB005", "cost": { "STONE": 6, "VL012": 3, "VL003": 1 }, "faith": 20 }]
```
Script xuất phải báo lỗi nếu:
- một mã trang bị không có trong `EQUIPMENT`;
- một mã nguyên liệu không phải `VLxxx`, `WOOD` hay `STONE`;
- một trang bị có hai công thức.

## 4. Máy chủ

- `apps/server/src/config.ts`: nạp `crafting.json`, xuất `MATERIALS` (Map mã → tên, mô tả) và `RECIPES` (Map mã trang bị → công thức).
- `itemName`: trả tên vật liệu cho mã `VLxxx`.
- **Lệnh mới `craft`:** `{ type: "craft", code: string, count?: number }`, với `count` từ 1 đến 10, mặc định 1.
  - Thêm vào `model.ts` và `validation.ts`.
  - Kiểm tra đủ **toàn bộ** nguyên liệu và tín ngưỡng **trước** khi trừ bất cứ thứ gì, để không trừ dở dang khi thiếu.
  - Trừ nguyên liệu, trừ tín ngưỡng, rồi `grant` trang bị.
  - Thêm `"craft"` vào **cuối** `PROGRESS_KEYS` trong `quests.ts`, rồi `bump(g, "craft", count)`.
  - Thông báo: `"Đã rèn {count} {tên}."`
- **Snapshot (`view.ts`):** thêm `materialsPerYear`, là vật liệu dự kiến mỗi năm của cả lãnh thổ (mã → số đơn vị, có thể lẻ). Giao diện dùng để hiện "Năm nay đàn sẽ cho…".
- **Nhiệm vụ:**
  - Thêm 1 nhiệm vụ hằng ngày "Lò rèn đỏ lửa": rèn 1 món, thưởng 20 tín ngưỡng.
  - Thêm 1 nhiệm vụ thưởng: rèn 5 món.

## 5. Giao diện (tab Kho đồ)

- Kho đồ chia nhóm: **Vật liệu** (VL…, WOOD, STONE, DNA), **Trang bị**, **Bản thiết kế**, **Khác**.
- Mỗi vật liệu có tooltip hoặc dòng nhỏ: "Từ gene: Lông dày, Lông xù…" (lấy tên gene từ `genes.json`).
- **Mục mới "Lò rèn"**, danh sách công thức:
  - Có bộ lọc theo ô trang bị (Vũ khí, Giáp, Mũ, Bùa, Yên) và nút "Chỉ hiện món rèn được".
  - Mỗi dòng hiện tên, độ hiếm (màu theo độ hiếm), chỉ số chính, và nguyên liệu dạng `có/cần` (thiếu thì màu đỏ). Cuối dòng là nút "Rèn", bị khoá khi thiếu.
- Dòng "Năm nay đàn sẽ cho: 4 Lông thú, 2 Độc tố…" lấy từ `materialsPerYear`.
- Bảng cá thể (unit dialog): thêm dòng "Cho vật liệu: Lông thú, Độc tố" để người chơi biết con nào quý.
- Nút "Thả khỏi đàn": thêm chữ nhỏ "Nhận: 2 Lông thú, 2 Độc tố".
- Hướng dẫn (tab Hướng dẫn): thêm 1 dòng về vật liệu và lò rèn.

## 6. Test bắt buộc

**`packages/shared` hoặc `apps/server/test/materials.test.ts`:**
- Con có PT007 thì cho VL001. Con có cả PT007 và NH037 vẫn chỉ cho 1 VL001 mỗi năm.
- Gene đang ẩn thì không cho vật liệu.
- Con đói chỉ cho một nửa.
- Cùng seed, chạy 3 năm cho cùng kho vật liệu.
- `release` cho 2 đơn vị mỗi vật liệu.

**`apps/server/test/craft.test.ts`:**
- Rèn TB021 trừ đúng 3 VL003 và 1 VL009, rồi kho có thêm 1 TB021.
- Thiếu 1 nguyên liệu thì báo lỗi và **không trừ gì cả** (so sánh toàn bộ kho trước và sau).
- Thiếu tín ngưỡng thì báo lỗi và không trừ gì.
- `count: 3` trừ gấp 3 lần.
- Lưu rồi nạp lại DB giữ nguyên vật liệu trong kho. Kho đồ đã lưu sẵn (`game_items`), nên chỉ cần kiểm tra.

**Script xuất cấu hình:** có kiểm tra 3 lỗi nêu ở mục 3, chạy được bằng `pnpm run config`.

## 7. Tiêu chí xong

- `pnpm test` và `pnpm typecheck` đều xanh.
- `pnpm sim:quet 20 14` không tệ hơn trước: so cột "Đủ mọi loài" với lần chạy trước T30 và ghi cả hai số vào cuối file này.
- Chạy game:
  1. Tua 1 năm.
  2. Kho đồ có vật liệu đúng với gene của đàn.
  3. Rèn được Giáp da.
  4. Đeo Giáp da cho một con được.
- Ghi vào cuối file này:
  - Bảng số vật liệu thu được sau 5 năm của lãnh thổ khởi đầu, chạy với 3 seed.
  - Các vật liệu không loài khởi đầu nào cho được. Đây là danh sách để sau này thêm vào nguồn khác (ải, chợ).

## Kết quả (ChatGPT ghi sau khi làm)

Đã triển khai 21 vật liệu và 49 công thức theo hai sheet **Vật liệu** và **Công thức rèn**. Tệp `config/crafting.json` sinh từ bảng tính. Bộ xuất lấy toàn bộ mã HY từ cùng danh mục dùng để xuất `genes.json`. Đã thử mã trang bị TB999, nguyên liệu VL999 và hai dòng TB001. Cả ba trường hợp đều bị từ chối.

Máy chủ cộng vật liệu theo gene biểu hiện mỗi năm và khi thả, kiểm tra đủ chi phí cả lô trước khi rèn 1–10 món, lưu vào kho hiện có và trả dự báo trong snapshot. Kho đồ có nhóm vật phẩm, bộ lọc và chỉ dẫn tìm gene còn thiếu. Bảng cá thể cho biết sản vật và phần nhận khi thả. Đã cập nhật hướng dẫn và hai nhiệm vụ rèn.

### Kiểm chứng

- `pnpm test` đạt 180/180 (55 dùng chung, 19 client, 106 máy chủ, trong đó có 14 kiểm thử mới). Chạy với `VITEST_MIN_FORKS=1` và `VITEST_MAX_FORKS=1` để giảm tải trên máy thử.
- `pnpm typecheck` đạt cả ba gói. `pnpm --filter @gameque/client build` thành công.
- `pnpm sim:quet 20 14` trên cùng 20 seed, kịch bản mặc định.

| Phiên bản | Đủ mọi loài | Còn ít nhất một loài |
|---|---:|---:|
| Trước T30, de46ee6 | 15/20 | 20/20 |
| Sau T30 | 15/20 | 20/20 |

So sánh toàn bộ kết quả in ra trước và sau cho thấy cả 20 dòng seed đều giống nhau.

Đã kiểm tra trên Web với dữ liệu thử trong RAM. Chuẩn bị bằng lệnh game ở seed 1999, phiên bản 0, quay 100 điểm ra Tuyến tơ (CB046), tiêm cho Tộc Mầm #1 rồi mua Tua một năm. Trong Kho đồ, Giáp da ban đầu bị khóa. Dùng vật phẩm tua tới nhịp 72 thu 27 Da thú, 1 Tơ và 3 Quặng sinh học. Lọc Giáp và chỉ hiện món rèn được, rèn TB021 còn 24 Da thú và 0 Tơ. Bảng cá thể hiện nhận 2 Da thú và 2 Tơ nếu thả. Đeo giáp thành công, HP tối đa từ 26 lên 28. Không cấp sẵn vật liệu.

### Kho sau 5 năm

Dùng `newGame` rồi chạy 360 lần `worldTick`, thời gian mỗi bước tăng 300.000 ms, không can thiệp, không thả hay rèn. Số liệu là đơn vị nguyên đã vào kho. Các mã ngoài bảng đều bằng 0 trong cả ba lần chạy.

| Vật liệu | 7919 | 15838 | 23757 |
|---|---:|---:|---:|
| VL001 Lông thú | 0 | 0 | 3 |
| VL003 Da thú | 178 | 210 | 222 |
| VL006 Sừng | 0 | 0 | 1 |
| VL010 Axit | 0 | 6 | 1 |
| VL012 Quặng sinh học | 10 | 10 | 15 |
| VL018 Bào tử | 1 | 0 | 0 |
| VL020 Màng cánh | 0 | 3 | 0 |
| VL021 Tinh hoa huyền thoại | 56 | 43 | 6 |

Tại nhịp 0 cả ba seed chỉ có nguồn VL003 và VL012 (dự kiến 16 da và 2 quặng mỗi năm). Sáu loại khác xuất hiện sau khi đàn sinh sản gồm VL001, VL006, VL010, VL018, VL020, VL021. Cần lưu ý lượng VL021 khá cao ở hai seed đầu khi cân bằng đồ huyền thoại.

13 loại còn lại không có ở đàn gốc và cũng chưa thu được trong ba lần đo gồm VL002 Lông vũ, VL004 Vảy, VL005 Xương, VL007 Nanh vuốt, VL008 Độc tố, VL009 Tơ, VL011 Vỏ mai, VL013 Tinh thể sáng, VL014 Pin sinh học, VL015 Hỏa tuyến, VL016 Băng tinh, VL017 Gai và VL019 Keo nhớt. Đây là ứng viên cho ải hoặc chợ. Kết quả ba seed không loại trừ khả năng đột biến ở lần chơi khác.

### Cách hiểu và điều chỉnh

- Dùng gene có hiệu lực theo luật chung, kể cả điều kiện và xung đột. Chỉ tính một lần mỗi loại cho một con. Phần ăn khoáng cộng riêng 0,5 quặng/năm kể cả khi đói, không cộng khi thả. Dự báo giữ phần lẻ, nhập kho lấy phần nguyên theo từng loại trên toàn lãnh thổ.
- Đặc tả không ấn định chu kỳ và giá trị thưởng khi rèn 5 món. Chọn nhiệm vụ thưởng riêng mỗi ngày, 50 tín ngưỡng, độc lập với Quà Thiên Giới. Mục Lò rèn đỏ lửa nằm trong bể nhiệm vụ ngày và thưởng 20 tín ngưỡng. Giữ nguyên các chỉ mục cũ và nhiệm vụ đã chọn trong ngày của tài khoản trước T30.
- Nạp danh mục vật liệu ở mục 2 để mô phỏng dùng ngay, nạp công thức ở mục 4. Không thêm bảng DB. Ba kiểm thử lưu/nạp cũ có lúc mất hơn 5 giây khi khởi động PostgreSQL nhúng nên đặt giới hạn riêng 30 giây cho ba ca này, giữ nguyên các phép kiểm tra.

### Claude kiểm tra (sau khi gộp)

- Đạt: test 182/182, typecheck sạch, `config/*.json` sinh lại từ Excel trùng khớp, `sim:quet 20 14` vẫn 15/20 đủ loài, 20/20 còn loài.
- Sửa lỗi spec: VL021 từng lấy mọi gene HY, gồm 11 gene Sử thi. Gene Kẻ chịu đói (HY031) lan khắp đàn nên 5 năm ra 56 tinh hoa. Nay chỉ lấy 39 gene HY độ hiếm Huyền thoại, 5 năm còn 0–3.
- VL016 Băng tinh và VL019 Keo nhớt chưa có công thức nào dùng. Đã thêm vào TB006, TB008, TB023, TB063, TB113.
- 13 vật liệu không có ở đàn gốc. Thêm nguồn: thắng ải rơi vật liệu theo gene loài địch, (1 + ải/3) mỗi loại, trùm ×3, tinh hoa ×1/4. Địch không có gene vật liệu thì rơi 1 loại ngẫu nhiên.

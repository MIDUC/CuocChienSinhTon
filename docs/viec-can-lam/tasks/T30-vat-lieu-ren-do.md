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

_(chưa có)_

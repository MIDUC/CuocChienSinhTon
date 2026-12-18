# T25: Lưới 10×10 ô nhỏ trong mỗi ô đất (tổ của sinh vật và công trình của người chơi)

**Người làm:** ChatGPT. Tách nhánh từ `claude/project-thread-e5l7sd`.
**Đọc trước:** `CLAUDE.md`; `apps/server/src/sim/types.ts` (Tile); `apps/server/src/game/economy.ts` (lệnh `build`); `apps/client/src/game-map.ts` và `apps/client/src/render/terrain.ts`.

## Mục tiêu

Mỗi ô đất lớn được chia thành 100 ô nhỏ (10×10). Có hai loại vật thể chiếm ô nhỏ:

- **Công trình** do người chơi đặt. Mỗi công trình chiếm một khối ô nhỏ, ví dụ 2×2 hoặc 3×3.
- **Tổ hoặc nhà** do sinh vật tự xây, mỗi đàn một tổ.

Nhờ vậy một ô lớn chứa được nhiều công trình, và người chơi thấy các đàn sống ở đâu trên ô.

## Hiện trạng

- `Tile.building?: string` và `buildingState?: number[]` cho phép mỗi ô có **một** công trình.
- Giới hạn tổng số công trình là `playerLevel + 1` (`economy.ts`, case `"build"`).
- Nhiều chỗ đọc `tile.building === "CTxxx"`, gồm `social.ts`, `tick.ts`, `economy.ts` (hàm `building()`) và `view.ts`.

## Làm

### 1. Dữ liệu (server, sim)

- Thêm vào `Tile`:
  ```ts
  plots?: Plot[]
  interface Plot { id:number; kind:"building"|"nest"; code:string; cx:number; cy:number; w:number; h:number; owner?:number /* speciesId hoặc groupId với tổ */; state?:number[] }
  ```
  `cx`, `cy` chạy từ 0 đến 9 và là góc trên của khối; `w`, `h` là kích thước tính bằng số ô nhỏ.
- **Ô nhỏ bị chặn theo địa hình** được tính bằng hàm thuần `blockedCells(terrain, tileId): Uint8Array(100)`, đặt trong `packages/shared` (không lưu DB). Hàm này dùng `Rng` seed theo `tileId` để mỗi ô một khác nhưng xác định:
  - HO và BIEN_SAU chặn vùng nước giữa ô (khoảng 40 đến 60 ô nhỏ).
  - NUI_DA, NUI_CAO và NUI_LUA chặn chân núi (khoảng 20 đến 30 ô).
  - RUNG chặn gốc cây lớn (khoảng 10 ô).
  - Các loại còn lại không chặn.
- **Tương thích ngược:** giữ `tile.building` như một "công trình chính" trong giai đoạn chuyển tiếp.
  - Viết hàm `hasBuilding(tile, code)` và thay mọi chỗ so `tile.building === ...` bằng hàm này.
  - Migration `apps/server/sql/008_plots.sql` thêm cột `plots jsonb` vào `game_tiles`. Đây là ngoại lệ cho phép JSON trong DB: chỉ chứa vị trí, không chứa dữ liệu tĩnh. Nếu muốn đúng quy tắc 5 thì dùng `int[]` phẳng gồm 7 số cho mỗi plot. **Khuyến nghị dùng `int[]`.**
  - Khi nạp ô cũ có `building` mà chưa có `plots`, tự đặt công trình đó vào khối trống đầu tiên.

### 2. Kích thước công trình

- Thêm cột "Kích thước" (ví dụ `2x2`) cho bảng công trình trong `design/nguon` (Excel là nguồn), rồi chạy `python3 build.py` và `pnpm run config`. Không sửa tay `config/*.json`.
- Gợi ý kích thước:
  - 2×2: công trình nhỏ.
  - 3×3: Lò Rèn Xương, Đền, Cổng Di Cư.
  - 4×4: công trình đặc biệt (CT013, CT016).

### 3. Lệnh của người chơi

- Lệnh `build` thêm `cx, cy`. Kiểm tra:
  - Khối nằm trong lưới.
  - Không đè ô bị chặn, plot khác hoặc tổ.
  - Còn hạn mức công trình. Hạn mức mới: tổng toàn lãnh thổ `3 + 2×playerLevel`; mỗi ô tối đa 100 ô nhỏ hữu dụng.
- Lệnh mới `demolish {tileId, plotId}` hoàn lại 50% gỗ và đá.
- Lệnh mới `moveBuilding {tileId, plotId, cx, cy}` tốn 5 gỗ.
- Cập nhật `validation.ts` và test.

### 4. Sinh vật tự xây tổ (sim, xác định)

- Mỗi đàn (`social.groups`) đứng trên một ô lớn **từ 1 năm game (72 nhịp) trở lên** thì xây một tổ.
  - Tổ chiếm 1×1 ô nhỏ nếu đàn có tối đa 6 con, 2×2 nếu đàn lớn hơn.
  - Vị trí chọn bằng `Rng` trong các ô trống gần tâm ô.
- Loại tổ theo kiểu sống, mã `TO001` đến `TO004`; tên lấy từ Excel nếu được, không thì đặt trong `extra.py`:
  - Ăn cỏ: tổ cỏ.
  - Ăn khoáng hoặc ở núi: hang đá.
  - Ăn thịt: hang xương.
  - Có gene xã hội cao: nhà que (lều).
- **Tác dụng của tổ:** con sinh ra trong ô có tổ của đàn mình được +10% sức chịu lạnh mùa đông (số nguyên ×100).
- Không đủ ô nhỏ trống thì không xây.
- Khi đàn rời ô hoặc tan, tổ bỏ hoang. Sau 1 năm game không ai dùng, tổ biến mất và trả lại ô nhỏ.
- **Bắt buộc:**
  - Không dùng `Math.random()`.
  - Có test "cùng seed cùng kết quả".
  - Sau khi thêm, `pnpm sim:quet 20 14` vẫn phải giữ: không seed nào tuyệt chủng, ít nhất 18/20 seed còn đủ 3 loài.

### 5. Giao diện (client)

- `view.ts` gửi thêm `plots` và `blocked` (chuỗi 100 ký tự 0/1, hoặc để client tự tính bằng hàm trong shared).
- **Toạ độ ô nhỏ** trong `game-map.ts`, với `(x, y)` là tâm ô lớn theo `iso()`:
  ```ts
  a = (cx + w/2)/10 - 0.5; b = (cy + h/2)/10 - 0.5;
  px = x + (a - b) * 98;  py = y + (a + b) * 49;
  ```
- **Vẽ:**
  - Công trình là hình SVG hoặc Graphics nhỏ kiểu anime, cùng phong cách với `render/terrain.ts`.
  - Tổ là hình nhỏ: đống cỏ, cửa hang, lều.
  - Vẽ theo thứ tự `py` tăng dần để vật phía trước che vật phía sau.
  - Nướng mỗi loại thành texture một lần, giống cách `terrainTexture` đang làm, để game vẫn nhẹ.
- **Chế độ đặt công trình:**
  - Chọn công trình trong bảng ô, bản đồ tự phóng to vào ô đó và hiện lưới 10×10 mờ.
  - Ô nhỏ bị chặn hoặc đã dùng tô đỏ nhạt.
  - Khối đang rê theo chuột tô xanh nếu đặt được, đỏ nếu không.
  - Chạm để đặt, nút "Huỷ" để thoát.
  - Trên điện thoại phải dùng được bằng chạm (không dựa vào hover).
- Lưới chỉ hiện khi zoom ≥ 1.5 hoặc đang ở chế độ đặt, để bản đồ thường không rối.
- Sinh vật trong đàn có tổ đi lang thang quanh tổ (trong bán kính khoảng 3 ô nhỏ), không rải đều cả ô như hiện nay.

### 6. Nhiệm vụ

Thêm vào `PROGRESS_KEYS` trong `apps/server/src/game/quests.ts`, **chỉ thêm vào cuối**:

- Khoá `demolish`.
- Thước đo `nests` (số tổ đang có) trong `MEASURES`.
- Một nhiệm vụ cốt truyện mới, "Đàn đầu tiên dựng tổ", đặt ở cuối `STORY`.

## Xong khi

- `pnpm test` và `pnpm typecheck` đều xanh. Có test mới cho:
  - Đặt, đè và phá công trình.
  - Tổ tự xây (cùng seed cùng kết quả).
  - Nạp dữ liệu cũ chỉ có `building`.
- `pnpm sim:quet 20 14` đạt chỉ tiêu ở mục 4. Ghi bảng kết quả vào cuối file này.
- Ảnh chụp (deviceScaleFactor 2) đặt vào `docs/anh/`:
  1. Một ô có 3 công trình và 2 tổ.
  2. Chế độ đặt công trình với lưới, gồm một khối xanh và một khối đỏ.
  3. Ô hồ có vùng nước bị chặn.
- Một ô có lưới và vật thể không làm khung hình giảm quá 10% so với trước, đo bằng `app.ticker.FPS` khi kéo bản đồ.

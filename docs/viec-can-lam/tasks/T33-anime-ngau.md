# T33 — Hình sinh vật pixel art ngầu (thay bản "anime ngầu" trước đó)

> Bản spec này **thay toàn bộ** bản T33 đầu tiên ("anime ngầu" dạng vector). Nếu đã bắt đầu làm theo bản cũ thì dùng lại được phần tỉ lệ, tư thế, biểu cảm và hào quang. Phần tô màu và cách xuất hình làm theo bản này.

**Yêu cầu của chủ game:** nhân vật phải ngầu, theo kiểu **pixel art 2D nhìn ngang**:
- Tỉ lệ người bình thường, cao khoảng 3–4 đầu, không chibi.
- Viền tối 1 px, tô phẳng 3–4 tông mỗi màu, không gradient mịn.
- Đứng thế chiến đấu, cầm vũ khí, nhìn ngang về phía đối thủ.
- Ví dụ tinh thần: hiệp sĩ giáp, bộ xương, slime, cô gái có sừng đứng đối đầu trên bãi cỏ.

Thiết kế là của riêng game, sinh từ gene. Không chép nhân vật, sprite hay bảng màu của game có sẵn nào.

**Đọc trước:** `CLAUDE.md`, `docs/viec-can-lam/tasks/T32-hinh-sinh-vat-anime.md` (giới hạn nhẹ vẫn áp dụng), `apps/client/src/render/anime.ts`, `rig.ts`, `population.ts`, `appearance.ts`, `apps/client/test/anime.test.ts`.

## 1. Cách làm: vẽ vector rồi "pixel hóa"

Không vẽ tay từng sprite: 295 gene ghép tự do nên phải sinh tự động. Quy trình cho mỗi tổ hợp gene:

1. **Dựng hình vector kiểu `pixel`.** Có thể viết thành biến thể mới trong `anime.ts`, dùng lại `buildRig` và bộ phận gene.
   - Tỉ lệ 3–4 đầu: đầu khoảng 1,0–1,1 lần đầu que chuẩn, thân và chân dài như chiến binh, vai rộng.
   - Mắt sắc: 1–2 pixel sáng trên nền mặt tối ở cỡ nhỏ. Mày xếch.
   - Không má hồng, không miệng cười chữ U.
   - Sừng, nanh, móng, gai nhọn và dài hơn khoảng 15%. Cánh có mép răng cưa.
   - Tư thế: `rest` là thế thủ, người nghiêng trước, gối chùng, vũ khí giơ lên. `fight` lao người.
2. **Raster nhỏ.** Vẽ SVG đó lên `OffscreenCanvas` (hoặc canvas ẩn) ở **lưới pixel thật**, chiều cao nhân vật theo mức chi tiết:

   | Mức | Dùng ở | Cao nhân vật | Canvas |
   |---|---|---|---|
   | `low` | Bản đồ | 16 px | 24 × 24 |
   | `mid` | Xem trận | 32 px | 48 × 48 |
   | `high` | Chân dung, Sổ loài | 48 px | 64 × 64 |

3. **Lượng tử màu.** Mỗi pixel đưa về bảng màu riêng của con đó:
   - 4 tông của màu gene: sáng, nền, bóng, bóng sâu.
   - 4 tông cho màu phụ (`accent`) và màu mắt.
   - Một màu viền gần đen ngả theo màu gene.
   - Tổng tối đa 16 màu. Bỏ bán trong suốt: alpha < 50% thì là trong suốt, còn lại đặc.
4. **Viền 1 px.** Pixel đặc nào giáp pixel trong suốt thì thành màu viền. Mức `mid` và `high` thêm một hàng pixel sáng ở mép trên làm vệt sáng viền.
5. **Hào quang theo độ hiếm** (chỉ `mid` và `high`): có gene Sử thi thì thêm viền ngoài 1 px màu tím, có gene Huyền thoại thì màu vàng cam. `composeVisual` đã nhận `rarity` của từng gene: thêm trường độ hiếm cao nhất vào `ComposedVisual`, thêm field mới, không đổi field cũ.
6. **Hiển thị sắc nét.**
   - Pixi: texture `scaleMode = "nearest"`, phóng theo bội số nguyên khi có thể.
   - Chân dung HTML: `<canvas>` hoặc data URL PNG với CSS `image-rendering: pixelated`.
   - Không làm mờ khi zoom.

Hàm lượng tử và viền nên tách thành hàm thuần (nhận `Uint8ClampedArray` + kích thước, trả mảng mới) để test được trong Node, không cần trình duyệt.

## 2. Biểu cảm (`mood`), vẫn 3 trạng thái để không tăng cache

- `happy` là **lạnh lùng**: miệng 1 nét thẳng.
- `fight` là **gầm**: miệng mở, lộ 1–2 pixel nanh. Ở `mid` và `high` có thêm 2–3 vệt khí sau lưng.
- `sad` là **bị thương**: 1 mắt nheo, vài pixel đỏ hoặc băng trắng trên mặt hoặc tay.

## 3. Lựa chọn kiểu hình

- Mặc định mới: `pixel`. Kiểu `anime` hiện tại (T32) đổi tên hiển thị thành **Chibi**. Giữ `phac`.
- Nút trong Sổ tay xoay vòng: **Pixel → Chibi → Nét phác**. Lưu `localStorage`. Giá trị cũ `"anime"` hiểu là Chibi.
- Bản đồ đất, cây, tổ vẫn vẽ vector như cũ. Không đổi trong task này.

## 4. Giới hạn nhẹ (có test hoặc số đo)

- Texture pixel nhỏ hơn bản cũ: tối đa 64 × 64. Bản đồ dùng 24 × 24. Giữ ngân sách cache 192 hình. Khóa cache gồm tổ hợp gene, nét dáng, trang bị, mức chi tiết và mood.
- Trung vị thời gian sinh một texture (vector, raster, lượng tử, viền) ≤ 4 ms ở `mid` trên Chromium. Đo bằng `tools/do-anime.cjs`, sửa script cho kiểu mới.
- FPS khi 500 con hiện trên màn hình không thấp hơn bản T32 quá 10%.
- Không thêm thư viện. Không dùng ảnh có sẵn. Không `filter` SVG.

## 5. Test

- Hàm lượng tử: đầu ra tối đa 16 màu, không còn pixel bán trong suốt. Cùng đầu vào cùng đầu ra.
- Hàm viền: mọi pixel đặc giáp ô trong suốt đều là màu viền. Hình 1 pixel đơn lẻ vẫn có viền.
- Hào quang chỉ có khi có gene Sử thi hoặc Huyền thoại, và không có ở `low`.
- SVG nguồn kiểu `pixel` cho 24 mẫu × 3 mức × 3 mood dựng không lỗi, không có màu má hồng `#ff9c9c`.
- `pnpm hinh` vẫn đạt.

## Xong khi

- `pnpm test`, `pnpm typecheck`, `pnpm hinh`, `pnpm --filter ./apps/client build` đạt.
- Cập nhật `design/hinh-anh/so-sanh-anime.html` (tạo lại bằng `tools/so-sanh-anime.ts`): mỗi mẫu có cột Nét phác, Chibi, Pixel thấp, Pixel vừa, Pixel cao. Ảnh pixel hiển thị phóng ×4 sắc nét.
- Ảnh Playwright 2× ghi đè vào `docs/anh/T32/` (so sánh, bản đồ zoom gần, chân dung, trận). Nén mỗi ảnh ≤ 1 MB.
- Ghi mục "Kết quả" cuối file: ms sinh texture, FPS trước/sau, số màu thực tế, chỗ lệch spec và lý do.

## Kết quả (ChatGPT ghi sau khi làm)

# T33 — Đổi hình anime sang phong cách "ngầu"

**Yêu cầu của chủ game:** "nhân vật anime nhưng phải ngầu". Bản T32 đang là chibi dễ thương: đầu to gấp 1,6 lần, màu pastel, má hồng, mặt cười. T33 đổi sang phong cách anime hành động: dáng chiến binh, mắt sắc, bóng đổ gắt, màu đậm. Giữ nguyên mọi giới hạn nhẹ của T32.

**Đọc trước:** `CLAUDE.md`, `docs/viec-can-lam/tasks/T32-hinh-sinh-vat-anime.md` (giới hạn KB, ms, FPS, LOD vẫn áp dụng), `apps/client/src/render/anime.ts`, `apps/client/src/render/appearance.ts`, `apps/client/test/anime.test.ts`.

## 1. Phong cách mới (thiết kế riêng của game, không mô phỏng nhân vật có sẵn nào)

1. **Tỉ lệ:** bỏ đầu chibi. Đầu khoảng 1,1–1,2 lần đầu que chuẩn (hiện `rad = r.headR/k*1.6`). Thân và chân dài lại như dáng chiến binh, vai rộng hơn hông. Tay chân là khối thuôn có góc cạnh, không tròn như bánh bao. Dáng thú (bò, nhện, rắn, nhớt, bạch tuộc) thì gầy và săn chắc hơn, lưng và vai nhô cơ.
2. **Mắt sắc:** mắt hẹp, xếch, góc ngoài nhọn. Mống mắt nhỏ, một chấm sáng sắc. Mày đậm, xếch xuống phía trong. Bỏ mắt tròn to và hai chấm sáng.
3. **Bỏ** má hồng, miệng cười chữ U và giọt mồ hôi dễ thương.
4. **Biểu cảm (`mood`)** đổi nghĩa, giữ đúng 3 trạng thái để không tăng cache:
   - `happy` thành **lạnh lùng**: miệng một nét thẳng, mắt nửa khép, nhìn thẳng.
   - `fight` thành **gầm**: miệng mở nhe nanh hoặc răng, mày chau sâu, có thêm vệt khí gió sau lưng ở mức `mid` và `high`.
   - `sad` thành **bị thương**: một mắt nheo, vết xước hoặc băng quấn trên mặt hoặc tay, nét thở dốc.
5. **Màu và bóng:**
   - Bỏ pastel. Màu nền là màu gene giữ độ bão hòa, tối đi khoảng 8%.
   - Bóng cel một mảng gắt, cắt chéo, tối khoảng 30%.
   - Có vệt sáng viền (rim light) mảnh, màu sáng lạnh, chỉ ở mức `mid` và `high`.
   - Viền ngoài dày, nét trong mảnh hơn khoảng 50%, màu gần đen ngả theo màu gene.
6. **Chi tiết ngầu theo gene:** dùng đúng bộ phận gene đang có, chỉ đổi cách vẽ.
   - Sừng, gai, móng, nanh nhọn và dài hơn khoảng 15%.
   - Cánh có mép răng cưa. Đuôi có đầu nhọn.
   - Tóc hoặc lông đầu (khi có gene lông hoặc Đầu thú) vẽ thành chỏm nhọn dựng ngược.
   - Không gene nào được trông dễ thương hơn bản `phac`.
7. **Hào quang theo độ hiếm** (chỉ `mid` và `high`): cá thể có gene Sử thi thì thêm một nét viền ngoài thứ hai màu tím mảnh, có gene Huyền thoại thì màu vàng cam. Vẽ bằng stroke thường, **không** dùng `filter` hay blur. `composeVisual` đã nhận `rarity` của từng gene: thêm trường độ hiếm cao nhất vào `ComposedVisual` (thêm field, không đổi field cũ) rồi dùng nó.
8. **Tư thế:** `rest` là thế thủ, người hơi nghiêng về trước, gối hơi chùng, tay sẵn sàng. `fight` lao người mạnh hơn. Chỉ đổi góc khớp qua `buildRig` hoặc tham số tư thế. Không đổi bộ xương chuẩn hay JSON gene.

## 2. Giữ lựa chọn chibi

- Đổi kiểu `anime` hiện tại thành biến thể `chibi`. Kiểu mặc định mới là `anime` (ngầu).
- Nút ở Sổ tay đổi thành vòng 3 lựa chọn: **Anime ngầu → Chibi → Nét phác**. Lưu `localStorage`, giá trị cũ `"anime"` hiểu là ngầu.
- Nên dùng chung khung code: tham số `variant: "ngau" | "chibi"` trong `animeSvg`, tránh nhân đôi file.

## 3. Giới hạn (giữ của T32, có test)

- SVG ≤ 6 / 12 / 30 KB cho `low` / `mid` / `high`. `low` ≤ 40 phần tử, không hào quang, không vệt khí.
- Không `filter`, không thẻ ảnh nhúng, không chữ trong SVG.
- Texture 96 px, cache 192 hình, khóa cache vẫn chỉ có 3 mood.
- Trung vị dựng texture ≤ 4 ms. FPS 500 con không thấp hơn bản T32 quá 10%. Đo lại bằng `tools/do-anime.cjs`.

## 4. Test

- Sửa `anime.test.ts`: chạy cả hai biến thể × 24 mẫu × 3 mức × 3 mood, kiểm giới hạn KB và số phần tử.
- Biến thể `ngau` không còn màu má hồng (`#ff9c9c`) và không có đường miệng cười.
- Hào quang chỉ xuất hiện khi có gene Sử thi hoặc Huyền thoại, và không có ở mức `low`.
- Cùng đầu vào cùng chuỗi SVG.
- `pnpm hinh` vẫn đạt.

## Xong khi

- `pnpm test`, `pnpm typecheck`, `pnpm hinh`, `pnpm --filter ./apps/client build` đạt.
- Cập nhật `design/hinh-anh/so-sanh-anime.html` (tạo lại bằng `tools/so-sanh-anime.ts`): mỗi mẫu có cột Nét phác, Chibi, Ngầu thấp, Ngầu vừa, Ngầu cao.
- Ảnh Playwright 2× ghi đè vào `docs/anh/T32/` (so sánh, bản đồ, chân dung, trận). Nén PNG (ví dụ giảm bảng màu) để mỗi ảnh ≤ 1 MB.
- Ghi mục "Kết quả" cuối file: số đo KB, ms, FPS, chỗ lệch spec và lý do.

## Kết quả (ChatGPT ghi sau khi làm)

# T33 — Hình sinh vật kiểu minh họa vector nét tay, đúng chất từng loài

> **Bản thứ 3, thay toàn bộ hai bản T33 trước** ("anime ngầu" vector và "pixel art"). Bỏ hết hướng cũ. Nếu đã viết code theo bản cũ, chỉ giữ phần dùng lại được (tư thế, hào quang theo độ hiếm, nút chuyển kiểu hình), phần còn lại làm theo bản này.

## Chủ game muốn gì (nguyên văn)

> "Cái t muốn là art như này, nhưng có bóng hơn chút. Và thêm nữa các nhân vật có mặt khác nhau. Không phải ngầu là mặt -_- . Và loài nào ra loài đó, vd slame thì trông phải mềm, mấy con có lông thì nhìn lông phải mượt hoặc xù rõ chứ không phải như gai."

Ảnh mẫu là một **minh họa vector phẳng nét tay** (flat illustration, kiểu tranh sách truyện): hiệp sĩ cưỡi ngựa, tỉ lệ thật, nét viền mảnh màu nâu đen, tô phẳng tông trầm (kem, đỏ gạch, xanh lá), chỉ hơi có bóng. Ảnh đó là ảnh stock có bản quyền, **chỉ dùng làm tham khảo phong cách**. Không chép hình, bố cục hay nhân vật. Mọi thiết kế sinh từ gene của game.

**Đọc trước:** `CLAUDE.md`, `docs/hinh-anh-gene.md`, `docs/viec-can-lam/tasks/T32-hinh-sinh-vat-anime.md` (giới hạn nhẹ vẫn áp dụng), `apps/client/src/render/anime.ts`, `svg.ts`, `cover.ts`, `anatomy.ts`, `rig.ts`, `population.ts`, `appearance.ts`, `packages/shared/src/visual.ts` (`COVERS`, `PATTERNS`, `materialKind`, `BODY_PLANS`).

## 1. Phong cách chung: kiểu hình `minhhoa`

Thêm biến thể mới, có thể viết thành file `apps/client/src/render/illustrated.ts` dùng lại `buildRig` và bộ phận gene.

1. **Tỉ lệ thật.** Dáng đứng thẳng cao khoảng 6–7 đầu. Đầu khoảng 0,9 lần đầu que chuẩn. Dáng thú theo giải phẫu tự nhiên: ngựa ra ngựa, nhện ra nhện. Không chibi, không phóng to đầu.
2. **Nét viền:**
   - Màu nâu đen ngả theo màu gene, không đen tuyền.
   - Dày hơn ở viền ngoài, mảnh khoảng một nửa ở nét chi tiết bên trong. Đầu nét bo tròn.
   - Có độ rung nhẹ kiểu vẽ tay: lệch vài phần trăm, tính theo seed cá thể để cùng con luôn ra cùng nét. Phần hiển thị nên được dùng sin/cos.
3. **Màu:**
   - Tông trầm, tự nhiên: màu gene giảm bão hòa khoảng 25% và pha về phía kem.
   - Mỗi vùng có màu nền, **2 tông bóng** (bóng và bóng sâu ở nách, dưới cằm, chỗ giáp đất) và 1 vệt sáng nhỏ. Ánh sáng từ trên bên trái.
   - Dưới chân có bóng đổ elip mờ.
   - Đây là phần "có bóng hơn chút" so với ảnh mẫu.
4. **Không** dùng `filter`, thẻ ảnh nhúng hay chữ trong SVG. Gradient chỉ dùng ở mức `high`, tối đa 2 cái.

## 2. Mỗi con một khuôn mặt

Mặt phải khác nhau giữa các loài, và khác nhẹ giữa các con cùng loài.

- **Nét mặt của loài** lấy theo hash của `speciesId`, cả loài giống nhau:
  - dáng mắt: tròn, hạnh nhân, dài hẹp, sụp mí, mắt to;
  - kiểu con ngươi: tròn, dọc (bò sát, mèo), ngang (dê), mắt kép;
  - mũi hoặc mõm;
  - dáng mày.
- **Nét mặt của cá thể** lấy theo hash của `seed` cá thể, chỉ lệch nhỏ:
  - cỡ mắt ±10%;
  - khoảng cách mắt;
  - độ cong miệng;
  - 1 dấu riêng có xác suất thấp: nốt ruồi, vết sẹo nhỏ, đốm màu quanh mắt, răng khểnh.
- Không thêm cột DB. Snapshot đã có `seed` và `speciesId`, chỉ cần truyền vào `RenderIndividual`.
- **Biểu cảm (`mood`), vẫn 3 trạng thái.** "Ngầu" nằm ở dáng đứng tự tin, **không phải mặt cau có**:
  - `happy`: thư thái, miệng thẳng hoặc hơi cười, mắt mở bình thường.
  - `fight`: tập trung, môi mím, mắt nhìn thẳng mục tiêu. Mày chỉ hạ nhẹ, không trợn trừng.
  - `sad`: mệt, mí sụp, vai chùng.
- Khóa cache thêm `speciesId` và nhóm biến thể mặt. Biến thể mặt cá thể chỉ dùng tối đa 8 nhóm (hash % 8) để cache không phình.

## 3. Loài nào ra loài đó: chất liệu theo gene

Vẽ theo `COVERS`, `PATTERNS`, `materialKind` và dáng cơ thể sẵn có:

| Gene / dữ liệu | Phải trông như | Cách vẽ |
|---|---|---|
| Dáng giọt nhớt HT053, Nhớt trơn PT026 | **Mềm, nhún, hơi trong** | Khối vòm đáy phình như bị đè; viền màu đậm hơn thân chứ không nâu đen; lõi sáng hơn; 2–3 bong bóng nhỏ bên trong; 1 vệt bóng cong; mép đáy có giọt chảy; tư thế nghỉ hơi bẹt ra |
| Lông mượt (`fur`: Lông dày PT007, Lớp lông chống cắn PT043, Lông trắng tuyết TN041, Thân bọc lông tơ HT047) | **Mượt, chảy theo hướng thân** | Viền ngoài là các lọn cong chữ S nối mềm, xuôi từ đầu về đuôi; vài nét lông mảnh bên trong cùng hướng |
| Lông xù (`shaggy`: Lông xù NH037) | **Xù, bông** | Viền ngoài là chuỗi gợn tròn như mây, các lọn to nhỏ xen kẽ, có lọn bật ra ngoài |
| Bờm (`mane`: Lông bờm sư tử PT008) | Bờm dày quanh cổ | Lọn dài cong rủ xuống, xếp lớp 2 tầng màu |
| Lông nhím PT029, Gai lưng CB043, Gai toàn thân CB044 | Gai nhọn | Chỉ những gene này được vẽ gai tam giác |
| Vảy (PT005, PT006) | Vảy xếp lớp | Hàng cung nhỏ chồng nhau, mỗi vảy có vệt sáng |
| Mai, da đá, pha lê, kim loại, gỗ (`plates`, `rock`, `crystal`, `materialKind`) | Cứng | Mảng phẳng có cạnh, mỗi mặt một tông |
| Lông vũ (`feathers`, Cánh lông CB005) | Lông chim | Lông tròn đầu xếp lớp, có sống lông |
| Côn trùng, nhện (HT051, HT055) | Vỏ bóng | Đốt có vệt sáng cong, khớp chân rõ |

**Lỗi hiện tại cần sửa:** lông đang vẽ thành răng cưa nhọn trông như gai. Ở kiểu mới, mọi lông trừ nhóm gai phải là lọn cong.

## 4. Tư thế và hào quang

- `rest`: đứng tự tin, trọng tâm vững, đầu ngẩng nhẹ, vũ khí (nếu có) cầm thả lỏng. `fight`: thế lao tới. Chỉ đổi góc khớp, không đổi bộ xương chuẩn hay JSON gene.
- Hào quang độ hiếm (chỉ `mid` và `high`): có gene Sử thi thì thêm nét viền ngoài thứ hai màu tím nhạt, có gene Huyền thoại thì vàng nhạt, cộng 2–3 dấu lấp lánh hình sao 4 cánh nhỏ quanh người. `composeVisual` đã nhận `rarity` từng gene: thêm field độ hiếm cao nhất vào `ComposedVisual`, không đổi field cũ.

## 5. Mức chi tiết (LOD) và giới hạn nhẹ

| Mức | Dùng ở | Vẽ gì | SVG tối đa |
|---|---|---|---|
| `low` | Bản đồ (texture 96 px, con cao ~10 đơn vị) | Bóng dáng và chất liệu chính (slime vẫn tròn mềm, lông vẫn lọn), mặt chỉ mắt và mũi, 1 tông bóng, không lấp lánh, tối đa 50 phần tử | 7 KB |
| `mid` | Xem trận | Đủ mặt, 2 tông bóng, hào quang | 14 KB |
| `high` | Chân dung, Sổ loài | Đủ chi tiết, nét lông trong, tối đa 2 gradient | 32 KB |

- Giữ `TEXTURE_SIZE = 96` và cache 192 hình.
- Trung vị dựng texture ≤ 4 ms. FPS khi có 500 con không thấp hơn bản T32 quá 10%. Đo bằng `tools/do-anime.cjs`, sửa script cho kiểu mới.
- Không thêm thư viện, không dùng ảnh có sẵn, không đụng logic game.

## 6. Lựa chọn kiểu hình

- Mặc định mới: **Minh họa**. Kiểu `anime` của T32 đổi tên hiển thị thành **Chibi**. Giữ **Nét phác**.
- Nút trong Sổ tay xoay vòng: Minh họa → Chibi → Nét phác. Lưu `localStorage`. Giá trị cũ `"anime"` hiểu là Chibi. Giá trị lạ thì về Minh họa.
- Bản đồ đất, cây, tổ giữ nguyên trong task này.

## 7. Test

- 24 mẫu Sổ loài × 3 mức × 3 mood dựng không lỗi, đúng giới hạn KB và số phần tử.
- Cùng đầu vào (gene, look, seed, speciesId, mood, detail) thì cùng chuỗi SVG.
- **Mặt khác nhau:** 2 loài khác `speciesId`, cùng gene, cho phần mặt khác nhau. 2 con cùng loài khác `seed` cũng khác nhau nhưng giữ cùng dáng mắt của loài.
- **Không mặt cau có:** mood `happy` và `fight` không có cặp mày dốc quá ngưỡng góc đặt trong code (ghi hằng số và lý do).
- **Chất liệu:** con có gene lông mượt hoặc lông xù không sinh đa giác viền tam giác nhọn. Con có Lông nhím thì có. Dáng giọt nhớt có bong bóng và vệt bóng, viền không dùng màu nâu đen chung.
- Không có `filter`, thẻ ảnh nhúng, chữ trong SVG. `pnpm hinh` vẫn đạt.

## Xong khi

- `pnpm test`, `pnpm typecheck`, `pnpm hinh`, `pnpm --filter ./apps/client build` đạt.
- Tạo lại `design/hinh-anh/so-sanh-anime.html` bằng `tools/so-sanh-anime.ts`: cột Nét phác, Chibi, Minh họa thấp, Minh họa vừa, Minh họa cao. Thêm một hàng "5 con cùng loài" để thấy mặt khác nhau, và một hàng slime, lông mượt, lông xù, lông nhím đặt cạnh nhau.
- Ảnh Playwright 2× ghi đè vào `docs/anh/T32/` (so sánh, bản đồ zoom gần, chân dung, trận). Nén mỗi ảnh ≤ 1 MB. Gắn vào mô tả PR.
- Ghi mục "Kết quả" cuối file: KB, ms, FPS, cách sinh mặt, chỗ lệch spec và lý do.

## Kết quả (ChatGPT ghi sau khi làm)

Đã thay hai hướng T33 cũ bằng Minh họa. Kiểu mặc định mới dùng bộ xương có sẵn, viền nâu pha màu gene, bóng đổ, chất liệu riêng và tư thế theo biểu cảm. Sổ tay chuyển Minh họa → Chibi → Nét phác. Giá trị lưu `anime` vẫn mở Chibi.

- Hash `speciesId` chọn dáng mắt, con ngươi, mũi và mày. Hash `seed` chia 8 nhóm cho độ rung, cỡ và khoảng cách mắt, độ cong miệng. Một nhóm có thêm dấu riêng. Mày giới hạn 8° để giữ nét điềm tĩnh khi tập trung.
- Texture cao 96 px, tối đa 192 hình, ba biểu cảm. Vẽ đường SVG phẳng trực tiếp lên canvas cho Minh họa và Chibi ở bản đồ và trận. Chân dung vẫn là SVG. Viền tím hoặc vàng và sao chỉ xuất hiện từ mức vừa.
- Bảng so sánh có 24 mẫu, hàng 5 cá thể cùng loài và hàng slime, lông mượt, lông xù, lông nhím, vảy. Ảnh Playwright 2× trong `docs/anh/T32/` đều dưới 1 MB.

| Mức | SVG lớn nhất trong 24 mẫu × 3 biểu cảm (1 KB = 1.000 byte) | Giới hạn |
| --- | ---: | ---: |
| Thấp | 5,947 KB, 32 phần tử | 7 KB, 50 phần tử |
| Vừa | 9,106 KB | 14 KB |
| Cao | 9,108 KB | 32 KB |

| Đo bằng `tools/do-anime.cjs` | Chibi T32 | Minh họa |
| --- | ---: | ---: |
| Trung vị nghỉ, 72 lần | 1,6 ms | 1,8 ms |
| Trung vị đánh, 72 lần | 2,2 ms | 2,8 ms |
| FPS với 500 con | 13,26 | 12,42 |

Chromium headless với SwiftShader, hệ số điểm ảnh 2. Cả hai kiểu dùng chung đường dựng texture mới. Ở zoom 0,65, 500 con được gộp thành 136 biểu tượng. FPS giảm 6,3%. Kết quả này chỉ phản ánh cảnh gộp đàn trong công cụ T32.

Điểm bổ sung và tương thích

- Máy chủ chuyển thêm thông tin hiển thị về độ hiếm, PT026 và danh tính trong bản xem lại để hình khớp với chân dung. PT026 chưa có hình riêng trong JSON. Bản xem lại cũ dùng mã cá thể và phe khi thiếu seed và mã loài. Giữ nguyên luật chơi, DB và JSON hình gene.
- Theo yêu cầu về sinh vật ra ngoài bản đồ, sửa tọa độ và thêm chuyển động đi, dừng, cúi kiếm ăn, ngẩng đầu trên ô cùng độ cao. Chỉ thay hiển thị, giữ nguyên hình đất, cây, tổ và vị trí lưu.

`pnpm test` đạt 206/206 (62 shared, 30 client, 114 server). Hai bài cân bằng vượt 5 giây khi chạy đồng thời với Playwright đã đạt khi chạy lại toàn bộ riêng, giữ nguyên timeout. `pnpm typecheck`, `pnpm hinh` (295/295 gene, 0 lỗi) và `pnpm --filter ./apps/client build` đều đạt. Vite cảnh báo có gói sau nén mã lớn hơn 500 kB.

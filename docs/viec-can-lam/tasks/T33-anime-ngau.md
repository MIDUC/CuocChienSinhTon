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

Theo phản hồi mới nhất sau khi xem hai ảnh, đã bỏ kiểu Minh họa mặt người và khôi phục dáng Anime ngầu của ảnh 1. Riêng slime và bạch tuộc có đường viền mềm, mắt tròn và vệt sáng. Slime có đáy bè, thân trong và bóng khí. Bạch tuộc có túi thân tròn và tám xúc tu cong, các tua ngoài nhấc lên khi đánh.

- Mặc định Anime ngầu → Chibi → Nét phác. Giữ khóa lưu nội bộ `minhhoa` cho lựa chọn đầu và `anime` cho Chibi để người chơi không phải đặt lại.
- Yêu cầu ảnh 1 thay thế tỉ lệ, màu trầm và giới hạn góc mày của bản 3. Loài điều chỉnh cỡ cụm mắt, seed chia tám nhóm để đổi nhẹ vị trí nét mặt hoặc khoảng cách mắt. Giữ tư thế và viền theo độ hiếm. Không còn bộ vẽ mặt người của ảnh 2.
- Giữ chuyển động đi, dừng, cúi kiếm ăn và ngẩng đầu trên ô cùng độ cao. Máy chủ chỉ bổ sung dữ liệu hiển thị cho chân dung và bản xem lại. Giữ nguyên luật chơi, DB và JSON hình gene.
- Dáng nghỉ đổi theo cấu trúc thân và chất liệu. Người cầm giáo có tay nắm cán, thú bốn chân có thêm khớp gót, nhện và kiến tách hai hàng chân. Khi đánh, thân nghiêng, chân trụ mở rộng và tay vươn về trước. Giữ chuyển động bản đồ và hình mềm của slime, bạch tuộc.
- Bổ sung bờm sư tử, sừng hươu, đốm báo, đuôi theo loài, móng và bóng tiếp đất. [Đối chiếu dáng trước, sau và khi đánh](../../anh/T32/dang-dung.png).
- Texture 96 px, cache 192 hình, ba trạng thái. Các đường SVG phẳng ở mức thấp và vừa được vẽ trực tiếp lên canvas cho cả Anime ngầu và Chibi.

| Mức | SVG lớn nhất trong 24 mẫu × 3 biểu cảm | Giới hạn |
| --- | ---: | ---: |
| Thấp | 3,497 KB, 35 phần tử | 7 KB, 50 phần tử |
| Vừa | 6,882 KB | 14 KB |
| Cao | 7,215 KB | 32 KB |

| Đo bằng `tools/do-anime.cjs` | Chibi T32 | Anime ngầu |
| --- | ---: | ---: |
| Trung vị nghỉ, 72 lần | 1,6 ms | 1,6 ms |
| Trung vị đánh, 72 lần | 2,0 ms | 2,4 ms |
| FPS với 500 con | 14,45 | 15,04 |

Số đo sau khi chỉnh dáng, Chromium headless với SwiftShader ở zoom 0,65. FPS cao hơn khoảng 4,1% so với Chibi trong lượt này. Cảnh đo gộp 500 con thành 136 biểu tượng, chưa đo 500 hình chi tiết riêng lẻ.

`pnpm test` đạt 209/209 (62 shared, 33 client, 114 server). `pnpm typecheck`, `pnpm hinh` (295/295 gene, 0 lỗi) và `pnpm --filter ./apps/client build` đạt. Vite cảnh báo gói trên 500 kB. Đã thử chuyển ba kiểu hình và chụp lại sáu ảnh Playwright 2× trong `docs/anh/T32/`, mỗi ảnh dưới 1 MB.

## Thử loài và Hổ Long Bát Xúc

- Mở màn Thử loài từ Sổ loài hoặc trang đăng nhập. Đường dẫn ?thu-loai chạy trên dữ liệu tĩnh, không ghi vào đàn. Mặc định xem Hổ Long Bát Xúc. Có 26 mẫu, đổi đầu, lớp phủ, chân, cánh, đuôi, màu và tư thế. Các mẫu có trang bị vẫn giữ trang bị khi thử.
- Hổ Long Bát Xúc dùng HT054, HT057, NH016, PT006 và NH003. Đầu thú có sọc vằn thành đầu hổ. Vảy rồng trên thân bạch tuộc tạo cổ uốn, bụng chia đốt và mào lưng. Đây là quy ước hiển thị, không thêm luật chiến đấu.
- Đã rà 234 trường hợp từ 26 mẫu × 3 mức chi tiết × 3 trạng thái trong Chromium. Không phát hiện đường vẽ vượt khung khi lấy mẫu trên đường bao. Chưa kiểm hết các tổ hợp tùy ý.
- 218 bài kiểm thử đạt. Typecheck, sinh hình và build web đạt. SVG thấp tối đa 5.109 byte, 40 phần tử trong bộ kiểm thử. Đo ở 2× với 500 cá thể gộp đàn, Chibi 37,88 FPS và kiểu mặc định 37,32 FPS. Trung vị dựng texture mặc định 0,6 ms lúc nghỉ và 0,8 ms khi đánh.

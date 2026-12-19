# T32 — Hình sinh vật phong cách anime, nhẹ

**Mục tiêu:** sinh vật trông dễ thương kiểu anime chibi, đồng bộ với đất, cây và tổ đã vẽ lại. Game vẫn nhẹ: không dùng ảnh, không thêm thư viện, không tăng bộ nhớ texture.

**Đọc trước:** `CLAUDE.md`, `docs/hinh-anh-gene.md` (bộ xương, dáng, màu, nét dáng), `packages/shared/src/visual.ts`, `apps/client/src/render/svg.ts`, `rig.ts`, `cover.ts`, `anatomy.ts`, `wings.ts`, `population.ts`.

## Hiện trạng

- Sinh vật vẽ bằng SVG sinh từ gene (`stickmanSvg`). Có 4 kiểu: `muc`, `day`, `neon`, `phac`. Game đang dùng `phac` (nét phác) ở 3 chỗ:
  - `apps/client/src/game.ts` dòng `art(...)`: chân dung trong hộp cá thể, 250 px.
  - `apps/client/src/render/population.ts`: texture 96 px cho bản đồ và trận. Trên bản đồ mỗi con chỉ cao khoảng 10 đơn vị (`UNIT_SIZE`).
  - `apps/client/src/species-gallery.ts`: Sổ loài, 280 px.
- Hình gene (295 mẫu JSON ở `design/hinh-anh/gene`) mô tả bộ phận theo bộ xương. **Không đổi định dạng JSON này**, không bắt viết lại hình gene.

## 1. Kiểu vẽ mới `anime`

Thêm `ArtStyle = "anime"`. Nên viết ở file mới `apps/client/src/render/anime.ts` và dùng lại `buildRig`, `coversFor`, `anatomicalWing`… Đừng nhồi thêm vào `svg.ts` vốn đã 580 dòng.

Đặc điểm (thiết kế gốc của game, không mô phỏng nhân vật anime có sẵn nào):

1. **Tỉ lệ chibi:** đầu to khoảng 1,6 lần đầu que chuẩn. Thân và chân ngắn lại để tổng chiều cao gần như cũ. Tay chân là khối thuôn bo tròn, không còn là nét que. Dáng không đứng thẳng (bò, nhện, rắn, nhớt, bạch tuộc) phóng to phần đầu hoặc túi thân theo cùng tinh thần.
2. **Mắt anime:** tròng trắng, mống mắt màu `eye`, con ngươi, hai chấm sáng (một to, một nhỏ). Mi trên đậm. Mắt kép (Đầu côn trùng) vẽ thành mắt tròn lớn bóng.
3. **Biểu cảm theo trạng thái** (tham số mới `mood`):
   - `happy`: miệng cười, má hồng. Dùng khi no.
   - `fight`: mày chau, miệng mím. Dùng khi `action = "fight"`.
   - `sad`: mắt cụp, giọt mồ hôi. Dùng khi đói hoặc mất máu.
   - `sleep`: mắt cong. Dành cho ban đêm, có thể làm sau.
4. **Tô màu cel 2 tông:** màu nền là màu gene làm sáng (pastel). Mặt xa ánh sáng tối hơn khoảng 18%. Có một vệt sáng viền. Nét viền màu `line` làm tối, độ dày đồng đều, bo tròn đầu nét.
5. **Bộ phận gene** (sừng, tai, cánh, đuôi, mai, gai, lông, vảy…) vẫn lấy từ JSON. Chỉ đổi cách tô: cel 2 tông và viền mềm. Cặp bên xa vẫn tối hơn như quy tắc cũ.
6. **Trang bị** (`equip`) vẽ đè đúng chỗ như `phac`.
7. **Đủ 8 dáng** cùng loài lai (HT056) và 4 kiểu đầu (HT057–HT060). Không dáng nào được rơi về hình que.

## 2. Ba mức chi tiết (LOD), tham số `detail`

| Mức | Dùng ở | Vẽ gì |
|---|---|---|
| `low` | Bản đồ, texture 96 px, con cao ~10 đơn vị | Chỉ hình khối, viền dày hơn, mắt = 2 chấm có chấm sáng, không má hồng, không gradient, tối đa 40 phần tử SVG |
| `mid` | Xem trận | Đủ mắt và biểu cảm, cel 2 tông, không gradient |
| `high` | Hộp cá thể, Sổ loài | Đủ chi tiết, tối đa 2 gradient, vệt sáng viền |

Cả 3 mức đều **không** dùng `filter` SVG (blur, drop-shadow), `<image>` hay font.

## 3. Giới hạn để game vẫn nhẹ (bắt buộc, có test)

- Chuỗi SVG: `low` ≤ 6 KB, `mid` ≤ 12 KB, `high` ≤ 30 KB, đo trên 24 mẫu của Sổ loài (`specimens.ts`) và trên con có nhiều gene hình nhất trong `mau.json`.
- Giữ nguyên `TEXTURE_SIZE = 96` và ngân sách cache hiện có trong `population.ts`. Không tạo texture riêng cho từng biểu cảm của từng con: khóa cache gồm tổ hợp gene, màu và `mood`, nên chỉ có tối đa 3 mood × số tổ hợp.
- Thời gian dựng texture: trung vị ≤ 4 ms mỗi con trên Chromium trong `population-demo`. Ghi số đo trước và sau vào mục Kết quả.
- Bản đồ có 500 con nhìn thấy: FPS không thấp hơn kiểu `phac` quá 10%. Đo bằng `population-demo` hoặc trang thử.

## 4. Chuyển động nhẹ (chỉ phần hiển thị)

Trong `population.ts`, đổi trên sprite chứ không dựng lại texture:
- Nhún thở: scaleY dao động 1 → 1,03, chu kỳ khoảng 2 giây, lệch pha theo id cá thể.
- Quay mặt theo hướng di chuyển (`faceLeft` đã có).

Phần hiển thị được dùng `Math.sin`. Không đụng logic game.

## 5. Nối vào game

1. `game.ts`, `population.ts`, `species-gallery.ts` đổi sang `style: "anime"` với `detail` đúng bảng mục 2.
2. Truyền `mood`: hộp cá thể và bản đồ lấy từ `hunger` và `hp/maxHp` có sẵn trong snapshot; trận dùng `fight`.
3. Giữ `phac` để so sánh. Client chưa có màn cài đặt, nên thêm một nút nhỏ "Kiểu hình: Anime / Nét phác" ở cuối tab Sổ tay (lưu `localStorage`), mặc định Anime.
4. Thêm trang so sánh `design/hinh-anh/so-sanh-anime.html` (theo cách các trang `so-sanh*.html` hiện có): 24 mẫu, mỗi mẫu hiện `phac` và `anime` ở 3 mức chi tiết.

## 6. Test bắt buộc

- Dựng `anime` cho cả 24 mẫu Sổ loài × 3 mức × 3 mood không lỗi. Mỗi chuỗi nằm trong giới hạn KB ở mục 3.
- Dựng mọi gene có hình (từng gene ghép lên dáng phù hợp) ở mức `high` không lỗi.
- Cùng đầu vào cùng chuỗi SVG (so hash).
- Không có `filter`, `<image>` hay `<text>` trong SVG kiểu `anime`.
- `pnpm hinh` vẫn đạt.

## Xong khi

- `pnpm test`, `pnpm typecheck`, `pnpm hinh` đạt. `pnpm --filter ./apps/client build` thành công.
- Chụp bằng Playwright (Chromium có sẵn, `deviceScaleFactor: 2`) và commit vào `docs/anh/T32/`:
  - trang so sánh;
  - bản đồ zoom gần một ô có đàn;
  - hộp chi tiết một cá thể;
  - một khung phát lại trận.
- Ghi mục "Kết quả" cuối file: số đo KB, ms dựng texture, FPS trước/sau, ảnh chụp, chỗ lệch spec và lý do.

## Kết quả

Anime mặc định cho bản đồ (low), trận (mid), chân dung và Sổ loài (high). Nút cuối Hướng dẫn đổi sang Nét phác, lưu trên máy. Tái sử dụng rig và khớp trang bị. Nhún thở trên sprite theo mã cá thể, giữ texture 96 px và cache 192 hình. Không đổi logic game hay dữ liệu gene.

Đạt 198 test (60 dùng chung, 24 client, 114 máy chủ), pnpm typecheck, pnpm hinh (295/295 gene, 49/49 trang bị) và pnpm --filter ./apps/client build. Vite còn cảnh báo gói lớn hơn 500 kB.

| Mức | Lớn nhất trong 24 mẫu | Mẫu ghép | Trần |
|---|---:|---:|---:|
| low | 3,556 KB | 3,101 KB | 6 KB |
| mid | 5,493 KB | 5,608 KB | 12 KB |
| high | 5,969 KB | 6,076 KB | 30 KB |

Đo UTF-8, 1 KB = 1.000 byte, lấy lớn nhất qua happy, sad, fight. Mỗi SVG low tối đa 40 phần tử theo test. mau.json là 11 định nghĩa rời nên ghép cả 11 lên cùng một bộ xương để thử.

| Chromium, cùng máy và cùng lượt đo | Nét phác | Anime |
|---|---:|---:|
| Trung vị dựng texture bản đồ | 3,6 ms | 2,1 ms |
| Trung vị dựng texture trận | 3,8 ms | 2,4 ms |
| FPS khi nhìn thấy 500 con | 37,79 | 37,86 |

Chạy pnpm dev:client rồi node tools/do-anime.cjs với PWPATH trỏ tới playwright-core có sẵn. Chromium 1100 × 760, deviceScaleFactor 2. Mỗi chế độ làm nóng 24 mẫu rồi đo 72 lần dựng texture, gồm giải mã SVG và tạo texture Pixi. FPS là trung vị ba lần 1,1 giây sau làm nóng. 500 con trong khung được gộp thành 136 biểu tượng theo cơ chế sẵn có. Số đo chỉ áp dụng trên máy thử.

Quy ước hiển thị khi đói hoặc HP dưới tối đa là buồn, bình thường là vui, đánh nhau ưu tiên chiến đấu. Có nét mắt ngủ nhưng chưa tự đổi theo đêm để giữ ba trạng thái trong cache. Ở mức thấp, ưu tiên khối chính và trang bị trước các chi tiết phụ. Cánh dùng đường bao rút gọn theo loại gene trên khớp vai thay cho mẫu có gradient của Nét phác.

Chạy pnpm exec tsx tools/so-sanh-anime.ts để tạo lại [bảng so sánh](../../../design/hinh-anh/so-sanh-anime.html). Đã chuyển qua lại giữa hai kiểu hình trên web và chụp Playwright 2× bằng tài khoản thử cục bộ. Ảnh gồm [24 mẫu](../../anh/T32/so-sanh.png), [bản đồ](../../anh/T32/ban-do.png), [chân dung](../../anh/T32/ca-the.png) và [lượt đầu trận](../../anh/T32/tran.png).

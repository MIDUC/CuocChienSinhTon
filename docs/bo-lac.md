# Bộ lạc tu tiên

Game chính. Luật và API ở `apps/server/src/clan/`, màn hình ở `apps/client/src/clan/`. Bản sinh vật cũ mở bằng `?sinh-vat`. Bản bộ lạc đầu tiên (tính dân theo nhóm) đã bỏ; hai bảng `game_tribes`, `game_tribe_named` còn trong DB nhưng không dùng.

## Các file

| File | Việc |
|---|---|
| `rules.ts` | **Mọi con số cân bằng**, sửa ở đây |
| `catalog.ts` | Danh sách tĩnh: hệ tu, linh căn, cảnh giới, hàng hóa và giá, công trình, thể chất |
| `people.ts` | Từng người: linh căn, tư chất, nghề, thể chất, di truyền, 4 đời, tuổi thọ |
| `land.ts` | Địa hình, linh mạch, sức của công trình, giá xây |
| `clan.ts` | Trạng thái bộ lạc và một năm (`stepYear`) |
| `cultivate.ts` | Kinh nghiệm, bế quan, đột phá, phát hiện hệ hợp |
| `gacha.ts`, `quests.ts` | Quay chung, rương, nhiệm vụ |
| `actions.ts` | Mọi thao tác của người chơi |
| `codec.ts` | Trạng thái ↔ dãy byte lưu trong DB |
| `play.ts`, `report.ts` | Tính bù, dữ liệu màn hình, báo cáo lúc vắng |
| `service.ts` | Lưu, khóa, kiểm tra dữ liệu gửi lên |

Dữ liệu công trình và thể chất: sửa `design/bo-lac/cong-trinh-chon.csv`, `design/bo-lac/the-chat.csv` rồi chạy `pnpm bo-lac`.

## Một năm (2 giờ thật)

Xếp người quản lý → sản xuất → xây → cướp → ăn → chết → sinh → cưới → người mới đến → tu luyện → phát hiện hệ hợp → dân tâm → rương → lên cấp. Vắng tối đa bù 7 ngày thật.

## Chạy thử

- `pnpm sim:bo-lac 1 60`: xem bộ lạc seed 1 trong 60 ngày thật.
- `pnpm sim:bo-lac quet 12 75`: 12 bộ lạc × 75 ngày. Máy chơi thử vào game 4 lần mỗi ngày, không nạp.

| Mốc (ngày thật) | Sớm nhất | Giữa | Muộn nhất |
|---|---|---|---|
| Bộ lạc | 0,9 | 1,1 | 2,4 |
| Đại bộ lạc | 5,5 | 5,8 | 7,0 |
| Tông tộc | 11,3 | 12,3 | 15,3 |
| Tiên triều | 19,3 | 20,8 | 43,8 |
| Trúc Cơ đầu tiên | 1,1 | 2,2 | 4,1 |
| Kim Đan đầu tiên | 10,3 | 18,3 | 43,8 |
| Nguyên Anh đầu tiên | 26,9 | 37,3 | 60,8 (11/12) |

Dân ở mức giữa: ngày 3 có 109, ngày 7 có 248, ngày 14 có 750, ngày 21 có 1.639, ngày 32 có 2.871, ngày 60 có 4.851. Chưa bộ lạc nào có Hóa Thần sau 75 ngày.

Đo với 5.000 dân: lưu khoảng 300 KB, tính bù 7 ngày mất 0,8 giây, dữ liệu một lần mở game khoảng 9 KB sau khi nén.

## Màn hình

- `/`: đăng nhập rồi lập bộ lạc. `?choi-thu`: chơi không cần tài khoản, lưu trong trình duyệt.
- `pnpm --filter @gameque/client build:thu` ra `apps/client/dist-thu/`, một trang đứng riêng chạy đúng code mô phỏng của máy chủ.
- `app.ts` là các bảng, `map.ts` là bản đồ Pixi, `art.ts` là hình tạm, `source.ts` nối với máy chủ hoặc bản chơi thử.
- Hình thật: đặt ảnh vào `apps/client/src/clan/hinh/` theo mã, ví dụ `BL0006.png` (nền trong, công trình chạm hai mép ngang, đáy ảnh là mép trước của ô). Chưa có ảnh thì game vẽ hình tạm.

## API

Mọi đường dẫn cần đăng nhập. Thao tác kèm `requestId` (uuid); gửi lại cùng mã thì không chạy lần hai.

| Đường dẫn | Việc |
|---|---|
| `GET /api/clan` | Tính bù rồi trả trạng thái; `clan: null` nếu chưa lập |
| `POST /api/clan` `{name}` | Lập bộ lạc |
| `POST /api/clan/act` `{requestId, action}` | Mọi thao tác, xem `ClanAction` trong `actions.ts`; trả `clan` và `result` (món quay ra, kết quả đột phá, tu thử) |
| `GET /api/clan/people?filter&sort&voc&page` | Danh sách dân, 50 người một trang |
| `GET /api/clan/person/:id` | Chi tiết một người |
| `POST /api/clan/seen` `{year}` | Đã xem báo cáo |
| `POST /api/clan/skip` `{requestId, years}` | Tua, chỉ khi bật công cụ chơi thử |

Hệ hợp, tên thể chất, tư chất chưa đo **không bao giờ** có trong dữ liệu trả về; tốc độ tu và tỉ lệ đột phá chỉ hiện khi đã biết hệ hợp, vì hai số đó làm lộ hệ. Có test giữ việc này.

## Đang tạm

- Chưa có ải nên lên cấp chỉ cần đủ dân, đủ người tu, đủ gỗ đá (`TIER_NEEDS_TRIAL`).
- Chưa có đan nên bế quan được cộng thêm `NO_PILL_PCT`. Có luyện đan thì đưa về 0.
- Phần trang bị trong quay chung (4%) tạm nhập vào thẻ công trình.
- Chưa có: trận đánh, ải, lính, luyện đan, bảo vật, công pháp, chợ đen, Tín Ngưỡng, tác dụng riêng của Thần phẩm. Công trình của các phần đó chưa ra trong quay.
- Thiên kiếp từ Trúc Cơ lên Kim Đan trở đi: đột phá hỏng có 10% chết, trừ nhân vật quay ra (`TRIBULATION_*`).
- Khác bảng của Duc: chung cư mở từ Đại bộ lạc (bảng ghi Tông tộc); mỗi hệ có một chỗ tu mở ngay từ Thôn trại.

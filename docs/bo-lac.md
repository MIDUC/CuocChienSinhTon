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
| `battle.ts` | Một trận đánh: hàm thuần, cùng seed cùng kết quả |
| `fighters.ts` | Chỉ số, chiêu, chỗ đứng của một người khi ra trận; sức hiển thị |
| `stages.ts` | 5 chương × 10 ải và địch từng ải |
| `army.ts` | Lính, công pháp của bộ lạc, đội đi ải, thương vong, phần thưởng |
| `gacha.ts`, `quests.ts` | Quay chung, rương, nhiệm vụ |
| `actions.ts` | Mọi thao tác của người chơi |
| `codec.ts` | Trạng thái ↔ dãy byte lưu trong DB |
| `play.ts`, `report.ts` | Tính bù, dữ liệu màn hình, báo cáo lúc vắng |
| `service.ts` | Lưu, khóa, kiểm tra dữ liệu gửi lên |

Dữ liệu công trình, thể chất, công pháp: sửa `cong-trinh-chon.csv`, `the-chat.csv`, `cong-phap.csv` trong `design/bo-lac` rồi chạy `pnpm bo-lac`.

## Một năm (2 giờ thật)

Xếp người quản lý, lính luyện, dưỡng thương → sản xuất → xây → cướp → ăn → chết → sinh → cưới → người mới đến → tu luyện → phát hiện hệ hợp → dân tâm → rương → lên cấp. Vắng tối đa bù 7 ngày thật.

## Trận đánh và ải

- Xếp đội, chọn hàng (trước, giữa, sau, sát thủ), rồi hai bên tự đánh, không điều quân. Mỗi người có chiêu nào hồi xong thì dùng chiêu mạnh nhất trước. Công không hơn thủ thì không mất máu.
- Máu còn dưới mức đã chọn (30%, 50% hoặc không lui) thì người đó lui, nghỉ 1 năm. Gục thì 30% chết thật, còn lại nghỉ 3 năm. Nhân vật quay ra không chết.
- Máy chủ tính trận một lần và gửi chỉ số hai bên kèm seed; máy người chơi chạy lại đúng trận đó để chiếu, và tự đánh thử 20 lần để báo % thắng. Vì vậy chỉ số ra trận (đã gồm thể chất) có trong gói `/api/clan/scout` và kết quả trận; sức hiện trên màn hình thì không tính thể chất khi chưa biết hệ hợp.
- Ải thứ 10 của mỗi chương là ải thăng cấp: chưa thắng thì chưa lên cấp (`TIER_NEEDS_TRIAL`). Thắng lần đầu được vàng, bạc, linh thạch, dược liệu và một cuốn công pháp. Đánh lại 3 lần mỗi ngày, thưởng ít hơn.
- Người đúng hệ, đủ cảnh giới và linh căn thì tự học công pháp của bộ lạc. Phẩm Phàm có sẵn.
- Trại luyện nhận người lớn không linh căn, nhiều nhất 20% số người lớn. Mỗi năm mạnh thêm một ít.

**Đề xuất, Duc chưa duyệt** (sửa trong `rules.ts`): máu gấp 3 so với kế hoạch (`HP_PER_BODY = 30`), tự lui mặc định 50% (`RETREAT_DEFAULT`), 30% chết khi gục (`FALL_DEATH_PCT`), số người mỗi đội 5/8/10/12/15 (`TEAM_MAX`), mức thưởng ải.

## Chạy thử

- `pnpm sim:bo-lac 1 60`: xem bộ lạc seed 1 trong 60 ngày thật.
- `pnpm sim:bo-lac quet 12 75`: 12 bộ lạc × 75 ngày. Máy chơi thử vào game 4 lần mỗi ngày, không nạp.

| Mốc (ngày thật) | Sớm nhất | Giữa | Muộn nhất |
|---|---|---|---|
| Bộ lạc | 0,8 | 1,4 | 2,7 |
| Đại bộ lạc | 5,4 | 5,9 | 7,3 |
| Tông tộc | 11,8 | 15,3 | 35,3 |
| Tiên triều | 20,1 | 27,8 | 64,1 |
| Trúc Cơ đầu tiên | 1,1 | 2,2 | 3,1 |
| Kim Đan đầu tiên | 11,3 | 18,2 | 64,1 |
| Nguyên Anh đầu tiên | 36,1 | 43,8 | 62,5 (11/12) |

Dân ở mức giữa: ngày 3 có 105, ngày 7 có 248, ngày 14 có 715, ngày 21 có 1.344, ngày 32 có 2.812, ngày 45 có 3.759, ngày 60 có 5.000. Mỗi bộ lạc đánh khoảng 247 trận, thắng mới 46 ải. Chưa bộ lạc nào có Hóa Thần hay qua hết chương 5 sau 75 ngày.

Đo với 5.000 dân: lưu khoảng 300 KB, tính bù 7 ngày mất 0,8 giây, dữ liệu một lần mở game khoảng 9 KB sau khi nén.

## Màn hình

- `/`: đăng nhập rồi lập bộ lạc. `?choi-thu`: chơi không cần tài khoản, lưu trong trình duyệt.
- `pnpm --filter @gameque/client build:thu` ra `apps/client/dist-thu/`, một trang đứng riêng chạy đúng code mô phỏng của máy chủ.
- `app.ts` là các bảng, `map.ts` là bản đồ Pixi, `art.ts` là hình tạm, `fight.ts` chiếu trận đánh, `source.ts` nối với máy chủ hoặc bản chơi thử.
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
| `POST /api/clan/scout` `{stage, team, retreat}` | Chỉ số hai bên để đánh thử, không đổi gì |
| `POST /api/clan/seen` `{year}` | Đã xem báo cáo |
| `POST /api/clan/skip` `{requestId, years}` | Tua, chỉ khi bật công cụ chơi thử |

Hệ hợp, tên thể chất, tư chất chưa đo **không bao giờ** có trong dữ liệu trả về; tốc độ tu và tỉ lệ đột phá chỉ hiện khi đã biết hệ hợp, vì hai số đó làm lộ hệ. Có test giữ việc này.

## Đang tạm

- Chưa có đan nên bế quan được cộng thêm `NO_PILL_PCT`. Có luyện đan thì đưa về 0.
- Phần trang bị trong quay chung (4%) tạm nhập vào thẻ công trình.
- Chưa có: luyện đan, bảo vật, chọn sách và thuần thục công pháp, binh khí giáp trang bị, chợ đen, Tín Ngưỡng, tác dụng riêng của Thần phẩm. Công trình của các phần đó chưa ra trong quay.
- Trận đánh chưa có: đại chiến và thủ nhà (cướp vẫn tính theo tỉ lệ), trận pháp, rút quân giữa trận. Tâm pháp chưa cộng tốc độ tu.
- Người que trong trận vẽ bằng nét, chưa dùng ảnh thật.
- Thiên kiếp từ Trúc Cơ lên Kim Đan trở đi: đột phá hỏng có 10% chết, trừ nhân vật quay ra (`TRIBULATION_*`).
- Khác bảng của Duc: chung cư mở từ Đại bộ lạc (bảng ghi Tông tộc); mỗi hệ có một chỗ tu mở ngay từ Thôn trại.

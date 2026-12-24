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
| `alchemy.ts` | Luyện đan: lò, đan sư, mẻ đan, uống đan. Công thức là `PILLS` trong `catalog.ts` |
| `gacha.ts`, `quests.ts` | Quay chung, rương, nhiệm vụ |
| `actions.ts` | Mọi thao tác của người chơi |
| `codec.ts` | Trạng thái ↔ dãy byte lưu trong DB |
| `play.ts`, `report.ts` | Tính bù, dữ liệu màn hình, báo cáo lúc vắng |
| `service.ts` | Lưu, khóa, kiểm tra dữ liệu gửi lên |

Dữ liệu công trình, thể chất, công pháp: sửa `cong-trinh-chon.csv`, `the-chat.csv`, `cong-phap.csv` trong `design/bo-lac` rồi chạy `pnpm bo-lac`.

## Một năm (2 giờ thật)

Xếp người quản lý → luyện đan → sản xuất → xây → cướp → ăn → chết → sinh → cưới → người mới đến → tu luyện → phát hiện hệ hợp → dưỡng thương, lính luyện → dân tâm → rương → lên cấp. Vắng tối đa bù 7 ngày thật.

## Trận đánh và ải

- Xếp đội, chọn hàng (trước, giữa, sau, sát thủ), rồi hai bên tự đánh, không điều quân. Mỗi người có chiêu nào hồi xong thì dùng chiêu mạnh nhất trước. Công không hơn thủ thì không mất máu.
- Máu còn dưới mức đã chọn (30%, 50% hoặc không lui) thì người đó lui, nghỉ 1 năm. Gục thì 30% chết thật, còn lại nghỉ 3 năm. Nhân vật quay ra không chết.
- Máy chủ tính trận một lần và gửi chỉ số hai bên kèm seed; máy người chơi chạy lại đúng trận đó để chiếu, và tự đánh thử 20 lần để báo % thắng. Vì vậy chỉ số ra trận (đã gồm thể chất) có trong gói `/api/clan/scout` và kết quả trận; sức hiện trên màn hình thì không tính thể chất khi chưa biết hệ hợp.
- Ải thứ 10 của mỗi chương là ải thăng cấp: chưa thắng thì chưa lên cấp (`TIER_NEEDS_TRIAL`). Thắng lần đầu được vàng, bạc, linh thạch, dược liệu và một cuốn công pháp. Đánh lại 3 lần mỗi ngày, thưởng ít hơn.
- Người đúng hệ, đủ cảnh giới và linh căn thì tự học công pháp của bộ lạc. Phẩm Phàm có sẵn.
- Trại luyện nhận người lớn không linh căn, nhiều nhất 20% số người lớn. Mỗi năm mạnh thêm một ít.

**Đề xuất, Duc chưa duyệt** (sửa trong `rules.ts`): máu gấp 3 so với kế hoạch (`HP_PER_BODY = 30`), tự lui mặc định 50% (`RETREAT_DEFAULT`), 30% chết khi gục (`FALL_DEATH_PCT`), số người mỗi đội 5/8/10/12/15 (`TEAM_MAX`), mức thưởng ải.

## Luyện đan

- Đan Phòng luyện đan kinh nghiệm bốn cảnh giới, Tẩy Tủy (+5 tư chất), Diên Thọ (+30 năm). Đan Các luyện Phá Cảnh Đan (+10% cho lần đột phá kế tiếp). Lò Thủy Đan luyện Hồi Xuân Đan (lành vết thương; loại này mình thêm, kế hoạch chưa có). Lò Hắc Đan và Lò Hỏa Đan vẫn làm "đan thường" để bán.
- Người chơi chọn loại đan cho từng lò, lò luyện tiếp loại đó tới khi đổi. Nguyên liệu lấy từ kho trước các xưởng khác.
- Đan sư là người quản lý lò, phải đã tu luyện và không bế quan. Số lò chạy cùng lúc là 1/2/3/4 từ Bộ lạc tới Tiên triều. Thành công 70/80/90/95% theo cảnh giới đan sư, lò cao cấp và phẩm tốt cộng thêm, Hộ Đan Trận giảm nửa số lần hỏng. Hỏng thì lấy lại nửa nguyên liệu.
- Uống không giới hạn. Đan kinh nghiệm loại cao không dùng được cho người cảnh giới thấp. Tư chất nhờ đan không truyền cho con (`aptUp`).
- Nhiệm vụ tặng thẻ Đan Phòng và Vườn Linh Dược khi lên Bộ lạc, thẻ Đan Các khi lên Đại bộ lạc.
- Khoản bù khi chưa có đan đã bỏ. Để Kim Đan đầu tiên vẫn quanh ngày 15, bế quan tăng từ +300% lên +350% (`SECLUSION_PCT`), đang là đề xuất.

## Chạy thử

- `pnpm sim:bo-lac 1 60`: xem bộ lạc seed 1 trong 60 ngày thật.
- `pnpm sim:bo-lac quet 12 75`: 12 bộ lạc × 75 ngày. Máy chơi thử vào game 4 lần mỗi ngày, không nạp.

| Mốc (ngày thật) | Sớm nhất | Giữa | Muộn nhất |
|---|---|---|---|
| Bộ lạc | 0,8 | 1,4 | 2,7 |
| Đại bộ lạc | 5,6 | 6,2 | 7,6 |
| Tông tộc | 11,9 | 13,7 | 23,3 |
| Tiên triều | 20,2 | 21,8 | 31,1 |
| Trúc Cơ đầu tiên | 1,4 | 2,5 | 4,1 |
| Kim Đan đầu tiên | 10,3 | 14,4 | 28,1 |
| Nguyên Anh đầu tiên | 23,1 | 32,3 | 48,6 |
| Hóa Thần đầu tiên | 57,1 | 59,8 | 73,1 (7/12) |

Dân ở mức giữa: ngày 3 có 106, ngày 7 có 233, ngày 14 có 752, ngày 21 có 1.614, ngày 32 có 2.847, ngày 45 có 3.714, ngày 60 có 4.987. Mỗi bộ lạc đánh khoảng 252 trận, thắng mới 48 ải.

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

- Phần trang bị trong quay chung (4%) tạm nhập vào thẻ công trình.
- Chưa có: bảo vật, chọn sách và thuần thục công pháp, binh khí giáp trang bị, chợ đen, Tín Ngưỡng, tác dụng riêng của Thần phẩm. Công trình của các phần đó chưa ra trong quay.
- Trận đánh chưa có: đại chiến và thủ nhà (cướp vẫn tính theo tỉ lệ), trận pháp, rút quân giữa trận. Tâm pháp chưa cộng tốc độ tu.
- Người que trong trận vẽ bằng nét, chưa dùng ảnh thật.
- Thiên kiếp từ Trúc Cơ lên Kim Đan trở đi: đột phá hỏng có 10% chết, trừ nhân vật quay ra (`TRIBULATION_*`).
- Khác bảng của Duc: chung cư mở từ Đại bộ lạc (bảng ghi Tông tộc); mỗi hệ có một chỗ tu mở ngay từ Thôn trại.

# Bộ lạc tu tiên

Hướng mới của game (chốt 22/12/2026): người chơi dẫn một bộ lạc **người có linh căn**, không còn nuôi sinh vật ghép gene. Bản sinh vật cũ vẫn chạy như trước; mở bằng `?sinh-vat`. Code bộ lạc nằm ở `apps/server/src/tribe/` (luật, API) và `apps/client/src/tribe/` (màn hình).

## Mô hình

- Dân thường là 135 số đếm: 9 dải tuổi × 5 phẩm linh căn × 3 cảnh giới (Phàm nhân, Luyện Khí, Trúc Cơ). Khối lượng tính không phụ thuộc số dân.
- Người từ Kim Đan trở lên, người có thiên linh căn và người được bổ nhiệm lưu riêng, tối đa 20–200 người theo cấp bộ lạc.
- Tính theo năm. 1 năm game = 24 nhịp = 2 giờ thật (`TRIBE_TICKS_PER_YEAR`, tách khỏi `TICKS_PER_YEAR` của bản sinh vật).
- Thứ tự một năm: lao động → ăn → sinh → chết, thêm tuổi → tu luyện → lưu dân → lên cấp.
- Không chỉnh nghề thì quản sự tự chia: đủ ăn trước, 10% canh gác, còn lại xây nhà và khai thác.
- **Cơ duyên:** đủ dân lên cấp mà thiếu người đủ cảnh giới thì mỗi năm chờ, tỉ lệ đột phá cần thiết tăng thêm 15%.

Mọi hằng số ở `tribe/rules.ts`, là đề xuất.

## Chạy

- `pnpm sim:bo-lac 1 60`: xem bộ lạc seed 1 trong 60 ngày thật.
- `pnpm sim:bo-lac quet 40 90`: 40 seed × 90 ngày, in mốc lên cấp.

## Kết quả 40 lượt × 90 ngày

Để mặc quản sự, người chơi không xây gì thêm:

| Mốc | Sớm nhất | Giữa | Muộn nhất |
|---|---|---|---|
| Bộ lạc | 2,3 ngày | 2,4 | 2,6 |
| Đại bộ lạc | 6,9 | 7,2 | 9,8 |
| Tông tộc | 11,5 | 12,6 | 17,6 |
| Tiên triều | 16,7 | 22,3 | 32,0 |
| 45.000 dân | 19,9 | 26,0 | 35,7 |

## Đất và công trình

- Mỗi công trình chiếm 1 ô, một mảnh đất 100 ô. Số mảnh theo cấp bộ lạc: 1, 3, 8, 16, 30.
- Mỗi ô lưu một số: 0 là trống, còn lại là mã × 8 + cấp. Công trình lên tới cấp 5, không vượt cấp bộ lạc.
- Xây tốn gỗ, đá và **công xây** do thợ xây làm ra mỗi năm. Dỡ thì hoàn một nửa gỗ và đá.
- Công trình phục vụ một số người. Tác dụng đạt tối đa khi phục vụ đủ, nên bộ lạc lớn lên thì phải xây thêm.
- Ô kề cùng ngành +5% mỗi ô; Ma kề Phật hoặc Nho −25%. Cùng một loại từ cái thứ sáu chỉ còn một nửa tác dụng.
- Quản sự tự dựng và nâng nhà ở khi bạn vắng, chừa nửa đầu mỗi mảnh cho người chơi. Tắt được.
- Canh gác dưới 10% thì có thể bị cướp.

**Thêm công trình:** thêm một dòng vào `design/bo-lac/cong-trinh.csv` rồi chạy `pnpm cong-trinh`, không cần sửa code. Mã đã phát hành thì không đổi, không dùng lại. Hiện có 1.062 công trình, 63 loại mở từ Thôn trại. Ô `tai_nguyen` để trống nghĩa là lo mọi tài nguyên, mỗi loại một nửa sức. Chế biến, dân tâm, lính, Tín Ngưỡng, triệu hồi, buôn bán, di chuyển, do thám, trang trí và ba tài nguyên quặng, linh thạch, linh dược đã có trong dữ liệu nhưng chưa cho xây, vì hệ thống tương ứng chưa làm.

**Hình thật:** đặt ảnh vào `apps/client/src/tribe/hinh/` theo mã, ví dụ `BL0001.png` (nền trong, công trình chạm hai mép ngang, đáy ảnh là mép trước của ô). Chưa có ảnh thì game vẽ hình tạm theo tác dụng.

## Màn hình web

- `/`: game chính, đăng nhập rồi lập bộ lạc. `?choi-thu`: chơi không cần tài khoản, lưu trong trình duyệt. `?sinh-vat`: bản cũ.
- `pnpm --filter @gameque/client build:thu` ra `apps/client/dist-thu/`, một trang đứng riêng không cần máy chủ, chạy đúng code mô phỏng của máy chủ.
- `app.ts` là các bảng, `map.ts` là bản đồ Pixi, `art.ts` là hình tạm, `source.ts` nối với máy chủ hoặc bản chơi thử.
- Kéo thanh nghề thì số dự tính (`forecast`) tính ngay trên máy người chơi bằng cùng công thức với mô phỏng, có test so khớp.

## Lưu và API

Một bộ lạc là một dòng trong `game_tribes` (dân là mảng 135 số) và tối đa 200 dòng trong `game_tribe_named`. Khi người chơi mở game, máy chủ tính bù những năm đã trôi, tối đa 7 ngày thật.

| Đường dẫn | Việc |
|---|---|
| `GET /api/tribe` | Tính bù rồi trả trạng thái; `tribe: null` nếu chưa lập |
| `POST /api/tribe` `{name}` | Lập bộ lạc, mỗi tài khoản một cái |
| `POST /api/tribe/jobs` `{jobs}` | Chia nghề, tổng 100; `null` là giao cho quản sự |
| `POST /api/tribe/appoint` `{requestId, band, root, realm}` | Bổ nhiệm một người dân thành người có tên |
| `POST /api/tribe/land` `{requestId, type, …}` | `place {id, cells}`, `upgrade {cells}`, `move {from, to}`, `demolish {cells}`, `steward {on}` |
| `POST /api/tribe/skip` `{requestId, years}` | Tua năm để chơi thử, chỉ khi `NODE_ENV` khác `production` |
| `POST /api/tribe/seen` `{year}` | Đã xem báo cáo tới năm `year` |

**Báo cáo lúc vắng** (`tribe.report`) cộng dồn từ lần bấm đã xem gần nhất: số năm, sinh, chết, chết đói, người đột phá, tài nguyên tăng giảm và tối đa 12 chuyện đáng chú ý. Nếu có năm mới trôi qua trước khi bấm thì báo cáo được giữ lại.

## Chưa có

Mười hệ tu theo nhóm (chỗ tu đang tính chung), dân tâm, triệu hồi, lính, chức vị và kế vị, quặng, linh thạch và linh dược, thiên tai ngoài hạn hán.

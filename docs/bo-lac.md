# Bộ lạc tu tiên

Hướng mới của game (chốt 22/12/2026): người chơi dẫn một bộ lạc **người có linh căn**, không còn nuôi sinh vật ghép gene. Bản sinh vật cũ vẫn chạy như trước; code bộ lạc nằm riêng trong `apps/server/src/tribe/` đã có API trên máy chủ, chưa có màn hình web.

## Mô hình

- Dân thường là 135 số đếm: 9 dải tuổi × 5 phẩm linh căn × 3 cảnh giới (Phàm nhân, Luyện Khí, Trúc Cơ). Khối lượng tính không phụ thuộc số dân.
- Người từ Kim Đan trở lên, người có thiên linh căn và người được bổ nhiệm lưu riêng, tối đa 20–200 người theo cấp bộ lạc.
- Tính theo năm. 1 năm game = 24 nhịp = 2 giờ thật (`TRIBE_TICKS_PER_YEAR`, tách khỏi `TICKS_PER_YEAR` của bản sinh vật).
- Thứ tự một năm: lao động → ăn → sinh → chết, thêm tuổi → tu luyện → lưu dân → lên cấp.
- Không chỉnh nghề thì quản sự tự chia: đủ ăn trước, 10% canh gác, còn lại xây nhà và khai thác.
- **Cơ duyên:** đủ dân lên cấp mà thiếu người đủ cảnh giới thì mỗi năm chờ, tỉ lệ đột phá cần thiết tăng thêm 10%.

Mọi hằng số ở `tribe/rules.ts`, là đề xuất.

## Chạy

- `pnpm sim:bo-lac 1 60`: xem bộ lạc seed 1 trong 60 ngày thật.
- `pnpm sim:bo-lac quet 40 90`: 40 seed × 90 ngày, in mốc lên cấp.

## Kết quả 40 lượt × 90 ngày

| Mốc | Sớm nhất | Giữa | Muộn nhất |
|---|---|---|---|
| Bộ lạc | 2,1 ngày | 2,4 | 2,6 |
| Đại bộ lạc | 6,8 | 7,1 | 8,8 |
| Tông tộc | 11,4 | 13,1 | 17,2 |
| Tiên triều | 16,3 | 23,7 | 31,5 |
| 45.000 dân | 20,0 | 27,4 | 35,3 |

Không lượt nào tuyệt chủng. Quản sự tự chia nghề giỏi tới mức không năm nào thiếu ăn, nên áp lực lương thực hiện chỉ có khi người chơi tự chỉnh sai.

## Lưu và API

Một bộ lạc là một dòng trong `game_tribes` (dân là mảng 135 số) và tối đa 200 dòng trong `game_tribe_named`. Khi người chơi mở game, máy chủ tính bù những năm đã trôi, tối đa 7 ngày thật.

| Đường dẫn | Việc |
|---|---|
| `GET /api/tribe` | Tính bù rồi trả trạng thái; `tribe: null` nếu chưa lập |
| `POST /api/tribe` `{name}` | Lập bộ lạc, mỗi tài khoản một cái |
| `POST /api/tribe/jobs` `{jobs}` | Chia nghề, tổng 100; `null` là giao cho quản sự |
| `POST /api/tribe/appoint` `{requestId, band, root, realm}` | Bổ nhiệm một người dân thành người có tên |
| `POST /api/tribe/seen` `{year}` | Đã xem báo cáo tới năm `year` |

**Báo cáo lúc vắng** (`tribe.report`) cộng dồn từ lần bấm đã xem gần nhất: số năm, sinh, chết, chết đói, người đột phá, tài nguyên tăng giảm và tối đa 12 chuyện đáng chú ý. Nếu có năm mới trôi qua trước khi bấm thì báo cáo được giữ lại.

## Chưa có

Ô đất và linh khí theo ô (đang dùng chỗ tu luyện cố định theo cấp), công trình, chức vị và kế vị, linh thạch và linh dược, chiến tranh, thiên tai ngoài hạn hán.

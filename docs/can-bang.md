# Kiểm tra cân bằng (Claude, 17/12/2026)

Đo trên lãnh thổ khởi đầu của game thật (`newGame` + `worldTick`), không phải bản mô phỏng terminal. Lệnh: `pnpm sim:quet [seed] [năm] [san]`.

## 1. Sinh thái

| Kịch bản (20 seed × 14 năm game ≈ 3,5 ngày thật) | Kết quả |
|---|---|
| 3 loài khởi đầu (2 ăn cỏ, 1 ăn khoáng) | 18/20 seed đủ cả 3 loài, 20/20 còn loài; dân số 6 → 25–60 con/loài rồi dao động quanh sức chứa |
| Thả loài săn 4 con ở năm 2 | Loài mồi không tuyệt chủng do săn ở 20/20 seed (bảo vệ đàn giống ≤ 4 con/loài); loài săn còn sống 5/20 seed |

Đã sửa: bảo vệ đàn giống theo loài, di cư khi ô quá 3/4 sức chứa, đàn nhỏ đói thì di cư cùng nhau, kẻ săn tìm mồi sớm, kẻ săn chỉ sinh khi đủ mồi, tuổi đàn khởi đầu lệch nhau, loài ăn khoáng có gene chịu lạnh. Chi tiết: `viec-can-lam/tasks/T02-can-bang-mo-phong.md`.

Còn yếu: loài săn hay chết đói khi cả lãnh thổ đầy (không còn ô trống để đi tìm mồi). Người chơi xử lý được bằng khẩu phần, nâng ô, chuyển đàn. Có thể chỉnh tiếp sau T04/T05 (độ hợp ô, mùa).

## 2. Tiến hóa (3 seed × 14 năm, không thao tác)

| Chỉ số | Kết quả | Nhận xét |
|---|---|---|
| Gene trung bình mỗi cá thể | 27,8 → 26,0 | Ổn định, không phình |
| Gene mới xuất hiện qua đột biến/mốc | 88–103 mã | Đa dạng tốt |
| Cấp cao nhất của cá thể | 9–10 | |
| Anh hùng tự thức tỉnh | 0 | Hiếm (1%/lần lên cấp, giới hạn theo cấp người chơi). Nhiệm vụ cốt truyện 13 tặng Dấu ấn anh hùng để người mới chắc chắn có anh hùng đầu tiên như thiết kế 02 §7 |

## 3. Kinh tế

| Nguồn / chỗ tiêu | Trước | Sau |
|---|---|---|
| Tín ngưỡng thụ động | ~23 điểm/ngày thật (0,1/con/năm game) | giữ nguyên |
| Nhiệm vụ ngày + Quà Thiên Giới | — | ~90–150 điểm/ngày + vật phẩm |
| Điểm danh 7 ngày | — | 70 điểm + vật phẩm, ngày 7 mẫu gene Hiếm |
| Viễn chinh | 50 + 20 × ải | giữ; ải trùm ×3 và cho ô cấp 3, 5 tinh chất gene, 1 Tua một năm |
| Gỗ/đá từ lao động | >40.000 gỗ sau 14 năm (nâng ô gần như miễn phí) | chia 10: ~4.000 gỗ / 14 năm; nâng 9 ô lên cấp 10 cần ~8.100 gỗ |

Nhận xét: người mới giờ có nguồn tín ngưỡng chính là nhiệm vụ + viễn chinh thay vì chỉ thụ động; giá vé 10/100/1000 vẫn đúng thứ tự công sức (vé 10 ≈ 1 nhiệm vụ, vé 100 ≈ 1 ngày, vé 1000 ≈ 1–2 tuần). Không có nguồn nào cho tiền vô hạn.

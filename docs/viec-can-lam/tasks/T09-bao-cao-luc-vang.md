# T09 — Báo cáo lúc vắng

**Đọc:** `thiet-ke/02-vong-lap.md` §3 "Báo cáo lúc vắng".

## Làm
1. Khi chạy nhịp (nền hoặc bù), ghi tối đa N = 20 sự kiện đáng chú ý mỗi lãnh thổ: đột biến Hiếm trở lên, có anh hùng mới, cá thể đạt mốc, loài tuyệt chủng, thiên tai (sau này).
2. Lưu tóm tắt: số nhịp/năm game đã trôi, dân số mỗi loài (sinh +, chết − theo nguyên nhân: đói, già, bị săn, môi trường), Tín Ngưỡng và nguyên liệu thu được.
3. API `GET /report/away` trả báo cáo từ lần mở game trước; client hiện nó làm màn hình đầu tiên khi mở game.

## Xong khi
- Để vắng 1 giờ rồi mở game: thấy "1 giờ = X năm game", bảng dân số và danh sách sự kiện.
- Báo cáo không vượt N sự kiện, sự kiện quan trọng nhất (tuyệt chủng, anh hùng) luôn được giữ.

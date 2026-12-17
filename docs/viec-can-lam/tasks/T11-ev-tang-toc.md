# T11 — Test EV tăng tốc < giá vé

**Đọc:** `docs/ke-hoach.md` giai đoạn 6 ("Kiểm tra EV tăng tốc < giá vé").

## Làm
1. Viết công cụ/test tính giá trị kỳ vọng (EV) của từng loại tăng tốc (tua N nhịp, ×2/×3) quy ra Tín Ngưỡng, dựa trên mô phỏng thật (vd chạy 20 seed).
2. So với giá vé quay rẻ nhất mua được bằng cùng số điểm.

## Xong khi
- Test fail nếu EV của bất kỳ món tăng tốc nào ≥ giá vé tương ứng.
- In bảng EV vào cuối file này. Nếu đang vượt, chỉnh giá/hiệu lực trong Excel rồi `pnpm run config`.

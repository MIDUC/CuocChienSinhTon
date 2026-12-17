# T07 — Đường cong tuổi

**Đọc:** `thiet-ke/03-tang-suc-manh.md` §1a.

## Làm
1. Hàm `ageFactor(ageTicks, lifTicks)` trong `packages/shared` (×100):
   - Con non 0–1 năm: ×0.5, không được vào trận PvP
   - Trưởng thành 1–3 năm: ×0.9
   - Sung sức 3 năm → 70% LIF: ×1.0
   - Già > 70% LIF: ×0.85, +20% kinh nghiệm truyền khi dạy dỗ
2. Áp dụng vào chỉ số chiến đấu (PvE, PvP), không áp vào chỉ số sinh tồn.
3. Hiện giai đoạn tuổi trên thẻ cá thể ở client.

## Xong khi
- Test biên cho từng mốc tuổi + test cùng seed cùng kết quả.
- Chọn đội hình PvP loại con non.

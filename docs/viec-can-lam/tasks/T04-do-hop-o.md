# T04 — Độ hợp ô `tileFit`

**Đọc:** `thiet-ke/06-moi-truong.md` §1. Cần T03 xong trước.

## Làm
1. Trong `packages/shared`, viết `tileFit(individualStats, geneCodes, tile, timeCtx)` trả về `{ hpLossPerTick, foodMul, statBonus, canLive }` (số nguyên ×100):
   - `lệch nóng = max(0, nhiệt ô − HEAT)`, `lệch lạnh = max(0, −nhiệt ô − COLD)`
   - `mất máu/nhịp = (lệch nóng + lệch lạnh) × 2 + phạt riêng`
   - Phạt riêng: ô nước với con không có gene Sống dưới nước/Lưỡng cư/Bay/Mang cá; ô độc với TOX < ngưỡng; ô tối chỉ giảm săn (PER −3), không mất máu; Biển sâu chỉ con sống dưới nước ở được.
   - Gene thích nghi đúng loại ô (Sống trong rừng rậm, Sống trên đồng cỏ, Thích nghi ô đá, Thích nghi ô cát…): +10% sản lượng ăn, +1 chỉ số chính.
2. Gọi `tileFit` trong bước nhịp (sim + server). Chết do mất máu môi trường ghi vào bộ đếm `env`.
3. Thay đoạn trừ máu nóng/lạnh cũ bằng hàm này (không để hai luật song song).

## Xong khi
- Test: loài không chịu lạnh trên BANG_GIA chết dần trong ≤ 2 năm game; loài có Chịu băng giá sống được.
- Test cùng seed cùng kết quả.
- `pnpm sim` có cột chết "mt" khác 0 khi thả loài lên ô không hợp.

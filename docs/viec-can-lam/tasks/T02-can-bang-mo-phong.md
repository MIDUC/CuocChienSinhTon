# T02 — Cân bằng mô phỏng, không tuyệt chủng

**Hiện trạng:** `pnpm sim 1 5` → cả 3 loài chết ở năm 5. Seed 42 sau 5 năm còn 1/19/13 con. Lãnh thổ game thật: Thạch Tộc tuyệt chủng ở 3/5 seed, đàn ≤ ~25 con.

## Làm
1. Viết lệnh `pnpm sim:quet` (hoặc thêm cờ vào `pnpm sim`) chạy 20 seed × 14 năm, in bảng: seed, dân số cuối mỗi loài, năm tuyệt chủng (nếu có), nguyên nhân chết chính.
2. Chỉnh hằng số trong `apps/server/src/sim/rules.ts` (và luật Excel nếu cần): tỉ lệ săn thành công, ngưỡng no của kẻ săn, tốc độ sinh của loài cỏ, sức chứa. Hướng chỉnh: kẻ săn chỉ săn khi đói; săn thất bại tốn năng lượng; con mồi sinh nhanh hơn khi mật độ thấp.
3. Dùng cùng bộ luật cho `pnpm sim` và lãnh thổ trong game thật (hiện đang dùng luật khác).

## Xong khi
- 20 seed × 14 năm: không seed nào tuyệt chủng toàn bộ; ít nhất 18/20 seed còn đủ cả 3 loài mẫu.
- Dân số dao động (có lên xuống) chứ không chạm trần sức chứa mãi.
- Có test chạy 3 seed cố định khẳng định không tuyệt chủng sau 5 năm.
- Ghi bảng kết quả vào cuối file này.

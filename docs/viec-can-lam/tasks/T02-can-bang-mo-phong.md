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

## Kết quả (Claude, 17/12)

Lệnh mới: `pnpm sim:quet [số seed] [số năm] [san]` chạy lãnh thổ khởi đầu của game thật (`newGame` + `worldTick`), cờ `san` thả thêm loài săn 4 con vào năm 2 như người chơi.

Đã đổi:
- Bảo vệ đàn giống tính theo **tổng số con của loài trong lãnh thổ** (≤ 4 thì không bị săn), không theo từng ô nữa: mồi rải mỏng vẫn săn được, loài sắp tuyệt chủng thì không bị ăn hết.
- Di cư: ô đầy quá 3/4 sức chứa thì đàn tỏa ra ô bên cạnh (trước là 9/10, đàn kẹt dưới ngưỡng nên không sinh thêm). Đàn nhỏ (≤ 4) được rời ô cùng nhau khi cả đàn đói; kẻ săn ở ô hết mồi đi tìm mồi sớm.
- Kẻ săn đi săn khi bụng còn dưới 24 nhịp ăn (`HUNT_STORE_TICKS`), chỉ sinh sản khi mồi trên ô ≥ số con cùng loài (`PREY_PER_PREDATOR`); `PREY_REFUGE` 15 → 8.
- Loài khởi đầu có tuổi lệch nhau (không chết già cùng lúc); loài ăn khoáng được sẵn gene Chịu lạnh + Sống trên núi cao (trước đó Thạch Tộc chết sạch ở mùa đông đầu trên núi đá).

| Quét 20 seed × 14 năm | Trước | Sau |
|---|---|---|
| Lãnh thổ khởi đầu, đủ cả 3 loài | Thạch Tộc chết ở mùa đông năm 13 ở phần lớn seed | **18/20**, 20/20 còn loài |
| Có thả loài săn năm 2: loài mồi còn sống | — | **20/20** (không loài mồi nào tuyệt chủng do săn) |
| Có thả loài săn: loài săn còn sống sau 14 năm | 0/8 | 5/20 |

Còn lại: loài săn vẫn hay chết đói khi cả lãnh thổ đầy sức chứa (không còn chỗ di cư). Đây là việc người chơi phải quản lý (khẩu phần, nâng ô, chuyển đàn); có thể chỉnh tiếp sau T04/T05. Test: `apps/server/test/balance.test.ts`.

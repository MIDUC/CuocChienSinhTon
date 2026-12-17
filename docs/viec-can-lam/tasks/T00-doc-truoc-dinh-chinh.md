# T00 — Đọc trước: hoàn tất phần đang viết dở và đính chính

Bổ sung sáng 17/12/2026 sau khi đọc lại code trên máy. **Làm file này trước T01.**

## 1. Hoàn tất hệ xã hội đang viết dở
`apps/server/src/sim/social.ts`, `socialTypes.ts`, `effectiveCache.ts` và `sql/005_social_ecosystem.sql` xuất hiện sáng 17/12, sau lần chạy 98/98 test. Phần này chưa được kiểm tra.

1. Lưu và nạp đủ: chính sách, bật/tắt di cư, nhóm, quan hệ, sự kiện, số thứ tự sự kiện.
2. Cho đổi chính sách và bật/tắt di cư qua `/api/command`, có kiểm tra đầu vào.
3. Giao diện: hiện nhóm trên ô đang chọn (thủ lĩnh, gắn kết, sĩ khí, số con đói) và nhật ký sự kiện. Dùng lại sự kiện này cho T09, không làm hệ thứ hai.
4. Test:
   - Chia thức ăn giữ nguyên tổng (ký sinh mất 20% là chủ ý).
   - Di cư không làm ô vượt sức chứa, không chuyển anh hùng hay con được bảo vệ.
   - Quan hệ và sự kiện không vượt trần `SOCIAL_RULES`.
   - Lưu, nạp, chạy tiếp 100 nhịp cho cùng kết quả với bản không lưu.
   - Tài khoản cũ mở được.

## 2. Đính chính các task khác
- **T12:** đã đính chính trong file task: chỉ còn 3 gene nền CB001, CB002, CB003 (tay, chân, mắt que). Ba gene này có thể đã được bộ xương gốc vẽ sẵn; kiểm tra trước khi thêm hình để không vẽ chồng.
- **T05:** `seasonAt()`, `isNight()` tính theo đồng hồ thật và chưa nơi nào gọi. Mùa trong game đang tính bằng `tick/288`. Dùng **một** nguồn theo số nhịp, nếu không tính bù offline và tua nhanh sẽ ra kết quả khác chạy thẳng.
- **T05:** với ánh sáng, "tối đa" bằng "hồi mỗi nhịp", nên hệ số SANG ×1.3 chỉ có tác dụng khi nhân cả mức tối đa.
- **T04:** `HEAT`, `COLD` lưu ×100 (gốc loài 1–3 là 100–300), còn Nhiệt ô là −3…+3. Đổi về cùng đơn vị trước khi trừ. Môi trường hiện chỉ nằm trong `worldTick`; phải đưa vào `runTick` để `pnpm sim` cũng có.
- **T03:** sửa các chỗ viết cứng mã ô: thưởng PvE trong `game/service.ts`, tạo loài trong `game/economy.ts`, gỗ/đá và ô nước trong `game/world.ts`, màu trong `client/src/game-map.ts` (ô lạ đang bị vẽ thành Đồng cỏ).
- **T07:** không nhân hệ số vào `stats` đã lưu, vì mỗi nhịp sẽ nhân chồng.
- **T11:** trần thưởng đang bằng đúng giá mua: SPEED6 10đ/10đ, SPEED72 100đ/100đ. Đàn khoảng 1.200 con (SPEED6) hoặc 1.000 con (SPEED72) là hòa vốn. Luật yêu cầu **thấp hơn** giá.

## 3. Tài liệu thiết kế
Đã có đủ ở `design/thiet-ke/` (00-tong-quan đến 07-ke-hoach). Đọc `00-tong-quan.md` trước. Bảng số lấy từ đây; chỗ nào thiếu hoặc mâu thuẫn với code thì ghi lại và hỏi Duc, không tự đoán.

## Xong khi
- `pnpm typecheck` và `pnpm test` qua, ghi số test vào cuối file.

## Kết quả ngày 17/12/2026

- Ô đang chọn hiển thị nhóm, thủ lĩnh, gắn kết, sĩ khí và số con đói. Giữ nguyên nhật ký xã hội dùng chung cho T09. Lệnh xã hội kiểm tra đúng kiểu chính sách và cờ di cư.
- Đã kiểm tra chia thức ăn, hao hụt 20% khi ký sinh, sức chứa ô đích, bảo vệ anh hùng và cá thể được bảo vệ, trần quan hệ và sự kiện.
- Đã mở và chạy tiếp tài khoản từ lược đồ 004 trên PGlite. Với seed 72, lưu ở nhịp 12 rồi nạp lại cho trạng thái xã hội khớp từng nhịp trong 100 nhịp tiếp theo. Toàn bộ trạng thái cuối khớp sau khi tính lần tăng phiên bản do lưu. Đã chuẩn hóa tọa độ tâm từ -0 thành 0 để khớp DB.
- `pnpm typecheck` qua cả 3 gói. `pnpm test` qua 118/118 (shared 37, server 62, client 19), tăng 5 test so với trước khi sửa.

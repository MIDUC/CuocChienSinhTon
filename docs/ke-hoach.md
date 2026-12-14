# Kế hoạch triển khai GameQue

Làm một mình, chia nhỏ. Mỗi giai đoạn kết thúc bằng một thứ **chơi thử/nhìn thấy được**. Không sang giai đoạn sau khi giai đoạn trước chưa chạy.

| # | Giai đoạn | Việc chính | Chơi thử được khi xong | Ước lượng |
|---|---|---|---|---|
| 0 | Khung + cấu hình | Monorepo TS, xuất JSON từ bảng, RNG seed, tính chỉ số, test | `pnpm sim` in ra một loài ngẫu nhiên với chỉ số | Có sẵn trong khung |
| 1 | Mô phỏng nhịp (terminal, chưa DB) | Vòng nhịp: ăn → lao động → săn → sinh sản → già → chết → hồi ô → kinh nghiệm/lên cấp. Di truyền + đột biến, gene ẩn, điều kiện tiên quyết, xung đột | Chạy 1000 nhịp (~14 năm game), in dân số mỗi năm; loài sống, chết, tiến hóa hợp lý | 1–2 tuần |
| 2 | Server + PostgreSQL | Lược đồ `sql/001_init.sql`, bộ chạy nhịp theo lô, tính bù offline gộp, API: tạo người chơi, xem loài/cá thể | Để server chạy qua đêm, sáng mở API thấy loài đã sống thêm ~32 năm game | 1 tuần |
| 3 | Vẽ người que từ gene | Bộ xương PixiJS, gene Bộ phận thêm xương/hình, gene Hình ảnh đổi màu/nét/hoạt ảnh | Trang xem một con: bật/tắt gene thấy hình đổi | 1–2 tuần |
| 4 | Bản đồ ô isometric | Lưới ô, loại ô, tài nguyên, sức chứa, nhiều loài cùng lãnh thổ thành chuỗi thức ăn, ngày đêm/mùa | Nhìn lãnh thổ "sống": con đi lại, ăn, sinh, bị săn | 2 tuần |
| 5 | Đánh nhau theo seed | `simulateBattle` (shared) hoàn chỉnh: tầm đánh, phép, gene đặc biệt. Client phát lại từ seed. Ải PvE cho ô | Đánh ải, xem phát lại, thắng được ô | 2 tuần |
| 6 | Kinh tế | Điểm Tín Ngưỡng (chiến tranh + thụ động theo năm game), vé 10/100/1000, bảo hiểm, tăng tốc (tua N nhịp, ×2/×3), cửa hàng, công trình đặc biệt | Vòng kiếm điểm → quay → dùng đồ. Kiểm tra EV tăng tốc < giá vé | 1–2 tuần |
| 7 | Thách đấu PvP | Vé thách đấu, đồng ý/từ chối, hết hạn 24h hoàn vé, đội hình phòng thủ, mất ô + dồn con + loại con yếu | Hai tài khoản thách nhau, ô đổi chủ | 1 tuần |
| 8 | Đóng gói & tài khoản | Đăng nhập, Capacitor (Android/iOS), đánh bóng UI | Cài app lên điện thoại | 1–2 tuần |

## Nguyên tắc

- **Cân bằng trên terminal trước, vẽ sau.** Giai đoạn 1 là nơi chỉnh số. Đừng vẽ gì khi loài chưa sống ổn trong `pnpm sim`.
- **Logic game không dùng `Math.random()` và hạn chế số thực.** Dùng `Rng` theo seed và chỉ số nguyên ×100, để server và client ra cùng kết quả.
- **Mọi công thức dùng chung nằm trong `packages/shared`**, không phụ thuộc Node hay DOM.
- **Bảng Excel là nguồn gốc dữ liệu tĩnh.** Sửa bảng → `pnpm run config` → commit cả JSON. Không sửa JSON bằng tay.
- **Thứ tự chỉ số / bộ đếm chỉ thêm vào cuối.** Mã gene đã phát hành không đổi, không dùng lại.
- Mỗi giai đoạn một nhánh + một PR nhỏ; test cho mọi công thức.

## Trạng thái

- Giai đoạn 0: xong.
- Giai đoạn 1: đã có bản đầu (`apps/server/src/sim`): khe gene nền, điều kiện tiên quyết, xung đột, dòng bậc, ăn theo chế độ ăn, dự trữ trong bụng, đói, già, sinh sản (đực/cái, lưỡng tính, vô tính), di truyền, gene lặn, đột biến, gene ẩn kích hoạt, kinh nghiệm/lên cấp, anh hùng, mốc hành động, săn mồi, xác, Điểm Tín Ngưỡng thụ động, tính bù offline. Còn thiếu: môi trường (HEAT/COLD, Mang cá xa nước…), hiệu ứng riêng từng gene ngoài chỉ số, xung đột dạng "mọi gene X", lao động tạo ra gì.

## Việc cụ thể cho tối nay (2–3 giờ)

1. Clone repo, `pnpm install`, `pnpm test`, `pnpm sim 1` — xác nhận chạy được (15 phút).
2. Đọc `packages/shared/src` (stats, geneCode, statCalc, battle) để nắm quy ước (20 phút).
3. Sửa `apps/server/src/species.ts`: chọn gene nền **đúng theo khe** (mỗi khe 1 gene, giới tính đúng 1, chế độ ăn ≥ 1). Viết test (45 phút).
4. Bắt đầu giai đoạn 1: tạo `apps/server/src/tick.ts` với kiểu `Individual` trong RAM và hai bước đầu tiên: **già đi + chết vì già** và **ăn + đói**. Cho `pnpm sim` chạy 300 nhịp với 20 con trên một ô cỏ, in số con sống mỗi 72 nhịp (1 giờ).
5. Nếu còn thời gian: bước **sinh sản** (FER × 1%/nhịp, trưởng thành 72 nhịp, sức chứa ô).

## Câu hỏi còn mở (không chặn tối nay)

- Con số Điểm Tín Ngưỡng thụ động (đề xuất 0,1/con/năm game).
- Danh sách công trình đặc biệt chốt (trang Công trình đang là đề xuất).
- Luật bảo vệ ô cuối cùng trong PvP.
- Tỉ lệ bể quay và N bảo hiểm (trang Bể quay đang là đề xuất).

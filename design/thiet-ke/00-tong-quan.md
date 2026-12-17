# GameQue — Tổng quan thiết kế (bản đề xuất)

> Bộ tài liệu này viết khi ChatGPT đang code, nên **không đụng vào repo**. Mọi con số là đề xuất, cân chỉnh khi chạy `pnpm sim`. Chỗ nào trùng với luật đã có trong `GameQue_QuyTac_Gene.xlsx` thì **bảng Excel thắng**; tài liệu này chỉ bổ sung những phần bảng chưa có (cốt truyện, vòng lặp, cách tăng sức mạnh, vật phẩm, công trình, môi trường).

## Các file

| File | Nội dung |
|---|---|
| [01-cot-truyen.md](01-cot-truyen.md) | Thế giới, người chơi là ai, kẻ thù, các chương, lý do có PvP/PvE |
| [02-vong-lap.md](02-vong-lap.md) | Vòng lặp từng phút, từng phiên, từng ngày, từng mùa giải |
| [03-tang-suc-manh.md](03-tang-suc-manh.md) | 5 tầng sức mạnh: cá thể → loài → lãnh thổ → thần → mùa giải |
| [04-vat-pham.md](04-vat-pham.md) | Danh sách vật phẩm: tiêu hao, gene, nguyên liệu, tăng tốc, trang bị mới |
| [05-cong-trinh.md](05-cong-trinh.md) | Công trình thường (xây bằng nguyên liệu) + công trình đặc biệt (CT001–CT017 và đề xuất thêm) |
| [06-moi-truong.md](06-moi-truong.md) | Vùng đất (biome), loại ô mới, thời tiết, mùa, thiên tai, sự kiện |
| [07-ke-hoach.md](07-ke-hoach.md) | Lộ trình đưa các phần trên vào code, gắn với các giai đoạn trong `docs/ke-hoach.md` |

## Game này là gì (một câu)

Bạn là một vị thần cần tín ngưỡng, nên tạo ra một thế giới (bình thường, muông thú tự nhiên): nuôi, chọn giống và dẫn dắt các loài **sinh tồn, tiến hóa và giành lãnh thổ** để thu tín ngưỡng, rồi mang tín ngưỡng đến Thiên Giới đổi lấy vật phẩm từ các vị thần khác. Nét que chỉ là phong cách vẽ, không phải một phần của truyện.

## Ba trụ cột

1. **Tiến hóa có giá** — gene là nguồn sức mạnh chính, nhưng gene mạnh luôn có cái giá, và môi trường quyết định gene nào tốt. Không có "loài tối ưu" chung cho mọi ô.
2. **Thế giới tự chạy, người chơi dẫn hướng** — máy chủ tính theo nhịp 5 phút, kể cả khi offline. Người chơi không điều khiển từng con, mà quyết định: thả ở đâu, ghép ai với ai, tiêm gene gì, xây gì, đánh ai.
3. **Mỗi loài là của riêng mình** — loài sinh ngẫu nhiên, đột biến ngẫu nhiên, đặt tên, có anh hùng có linh hồn. Người chơi gắn bó với "con cháu" của mình, nên mất mát (chết, mất ô) có ý nghĩa.

## Game tham khảo (chỉ lấy ý tưởng cơ chế, không sao chép)

| Game | Học được gì | Áp dụng ở GameQue |
|---|---|---|
| Niche – a genetics survival game | Gene trội/lặn, chọn giống thủ công, môi trường thay đổi buộc phải thích nghi | Gene lặn, ghép cặp thủ công/luật tự động, biome ép thích nghi |
| Species: ALRE, Thrive | Tiến hóa tự nhiên trong mô phỏng, áp lực chọn lọc | Mô phỏng nhịp, chọn lọc tự nhiên qua đói/săn/môi trường |
| Black & White, các game "thần" | Người chơi là thần, sức mạnh đến từ niềm tin | Điểm Tín Ngưỡng là tiền, phép thần (đề xuất) |
| Game idle/incremental trên điện thoại | Tiến trình offline, phiên ngắn, mục tiêu ngày | Tính bù offline, phiên 3–5 phút, nhiệm vụ ngày |
| Game chọn giống thú (breeding) | Săn tổ hợp hiếm, khoe con đẹp | Gene hiếm, màu hiếm, anh hùng, Sách Loài |

Nguồn: [Niche trên Steam](https://store.steampowered.com/app/440650), [Thrive vs Species](https://revolutionarygamesstudio.com/devblog-5-thrive-vs-species), [GameAnalytics – giữ chân người chơi idle](https://www.gameanalytics.com/blog/how-to-keep-players-engaged-and-coming-back-to-your-idle-game), [Pocketgamer – 5 năm live-ops một game idle](https://www.pocketgamer.biz/deconstructing-a-100m-idle-game-what-5-years-of-gold-and-goblins-reveals-about-live-ops-and-retention/).

## Những câu hỏi mở trong `docs/ke-hoach.md` mà bộ tài liệu này đề xuất câu trả lời

| Câu hỏi | Đề xuất | Ở đâu |
|---|---|---|
| Lao động tạo ra gì? | Lao động biến tài nguyên ô thành **nguyên liệu** (gỗ, đá đẽo, xương, da, tơ…) dùng để nâng cấp ô, xây công trình thường, rèn trang bị | 04, 05 |
| Cấp người chơi đến từ đâu? | **Cấp Thần** tăng theo tổng Tín Ngưỡng tích lũy cả đời (không trừ khi tiêu) + mốc khám phá Sách Loài | 03 |
| Luật bảo vệ ô cuối PvP | Không mất được ô cuối; thêm **Khiên Thần** 8 giờ sau mỗi lần thua | 02, 04 |
| Danh sách công trình chốt | 17 cái cũ chia 3 hạng + 13 công trình đặc biệt mới + 12 công trình thường | 05 |
| `:bậc` để dành trong mã gene | **Cường hóa gene** bậc 1→5 bằng mẫu gene trùng | 03, 04 |

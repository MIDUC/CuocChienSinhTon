# 02 — Vòng lặp chơi

Game chạy theo nhịp 5 phút trên máy chủ, kể cả khi người chơi offline (tính bù gộp). Vì vậy vòng lặp được thiết kế quanh **"quay lại xem chuyện gì đã xảy ra, rồi ra vài quyết định"**, không phải bấm liên tục.

## 1. Bốn tầng vòng lặp

```
Từng phút  (trong một phiên)     : xem → chọn → ban → xem kết quả
Từng phiên (3–10 phút, 4–6 lần/ngày): thu hoạch → chọn giống → xây/nâng → đánh 1–3 trận → đặt luật cho lúc vắng
Từng ngày  (1 mùa trong game)      : nhiệm vụ ngày, mùa đổi, 4 năm game trôi qua (~4 thế hệ)
Mùa giải   (4 tuần thật)           : Tử Địa lan, bảng xếp hạng, sự kiện lớn, thưởng mùa
```

## 2. Vòng lặp từng phút (trong phiên)

1. **Xem**: mở lãnh thổ, thấy bầy thú của mình đi lại. Thông báo nổi lên: "3 con non mới, 1 con có gene hiếm *Cánh rồng* (đang ẩn)", "Anh hùng Mỏ Nhọn đã lên cấp 12".
2. **Chọn**: bấm vào một con, xem gene (gene đang hiệu lực, gene ẩn, gene thiếu điều kiện tô xám kèm "cần *Cánh*").
3. **Ban**: tiêm mẫu gene, đổi trang bị, bật/tắt sinh sản, đánh dấu bảo vệ, chuyển ô.
4. **Kết quả**: chỉ số tính lại ngay, hình con vật đổi ngay (gene bộ phận hiện ra). Phần thưởng thị giác tức thì là điểm mạnh của hệ vẽ nét bằng code.

Nguyên tắc: **mọi thao tác ban phải thấy kết quả trên hình trong 1 giây**.

## 3. Vòng lặp phiên (core loop chính)

```
        ┌───────────────── Thu hoạch ─────────────────┐
        │ Tín Ngưỡng thụ động, nguyên liệu từ lao động, │
        │ báo cáo nhịp lúc vắng (sinh/chết/đột biến)   │
        └──────────────┬──────────────────────────────┘
                       ▼
   Chọn giống ── ghép cặp, tiêm gene, đặt luật tự động ghép
                       ▼
   Phát triển ── nâng cấp ô, xây công trình, rèn trang bị, cường hóa gene
                       ▼
   Thử sức  ──── 1–3 ải PvE (đẩy Tử Địa) hoặc 1 thách đấu PvP
                       ▼
   Thưởng   ──── Tín Ngưỡng, ô mới, mảnh truyện, nguyên liệu hiếm, mẫu gene
                       ▼
   Đặt luật cho lúc vắng ── luật ghép, đội hình phòng thủ, ô nào khai thác gì
                       └──────────► (đóng game, thế giới tự chạy) ──► quay lại
```

### Báo cáo lúc vắng (màn hình đầu tiên khi mở game)

Đây là khoảnh khắc quan trọng nhất của một game idle. Đề xuất nội dung theo thứ tự:

1. Thời gian vắng và số năm game đã trôi (vd "8 giờ = 1,3 năm game").
2. Dân số mỗi loài: sinh +, chết − (chia theo nguyên nhân: đói, già, bị săn, môi trường).
3. **Điều đáng chú ý** (tối đa 3 dòng): đột biến hiếm, gene ẩn kích hoạt, con mới thành anh hùng, con đạt mốc hành động, ô sắp cạn tài nguyên.
4. Tín Ngưỡng và nguyên liệu nhận được, bấm "Nhận" một lần.
5. Cảnh báo cần quyết định: "Ô Đồng cỏ 2 đã đầy sức chứa", "Loài Mỏ Nhọn đang đói (rừng sắp cạn)".

### Các quyết định chiến lược trong phiên (cái làm game có chiều sâu)

| Quyết định | Đánh đổi |
|---|---|
| Cho sinh sản mạnh hay giữ ít mà tinh | Đông thì nhiều Tín Ngưỡng thụ động, nhưng ăn nhiều, ô cạn, dễ dịch bệnh |
| Thả loài ăn thịt vào chung ô | Có chuỗi thức ăn và săn để lên cấp, nhưng loài mồi bị ăn mất |
| Giữ gene mạnh nhưng có cái giá | Bay mạnh trong trận nhưng máu thấp, không mặc mai |
| Thích nghi biome khắc nghiệt | Ô núi lửa nhiều khoáng, nhưng chỉ loài chịu nóng sống nổi |
| Tiêu Tín Ngưỡng vào vé quay hay vào phép thần | Vé là đầu tư dài, phép là lợi ích tức thì |

## 4. Vòng lặp ngày

Một ngày thật = một mùa trong game = 4 năm game (khoảng 3–4 thế hệ). Mỗi ngày có cảm giác "thế giới đã khác":

- **Mùa đổi** (xuân → hạ → thu → đông): sản lượng ô và gene thích nghi được lợi/bị hại thay đổi (xem 06). Người chơi chuẩn bị trước: "mai là đông, loài ăn cỏ của mình không có Lớp mỡ dày".
- **Nhiệm vụ ngày** (3 cái, đổi lúc 0 giờ): vd "Ghép 5 cặp", "Thắng 2 ải", "Có 1 con non mang gene Hiếm". Thưởng Tín Ngưỡng nhỏ + 1 rương nguyên liệu.
- **Điểm danh 7 ngày**: ngày 7 cho một mẫu gene Hiếm chọn được từ 3 cái.
- **Quà Thiên Giới mỗi ngày**: 1 vé 10đ miễn phí.
- **Thương nhân lang thang** (đề xuất): ghé lãnh thổ ngẫu nhiên 1–2 lần/ngày, đổi nguyên liệu lấy mẫu gene Thường/Ít gặp. Không bán ô, không bán công trình đặc biệt (giữ luật kinh tế).

## 5. Vòng lặp mùa giải (meta, 4 tuần)

Mục tiêu: cho người chơi lâu năm lý do quay lại và cho người mới có lúc đuổi kịp.

| Tuần | Diễn biến | Việc của người chơi |
|---|---|---|
| 1 | **Mở mùa**: thông báo chủ đề mùa (vd "Mùa Băng": ô băng xuất hiện nhiều, gene chịu lạnh được thưởng) | Thích nghi loài theo chủ đề |
| 2 | **Tử Địa lan**: mỗi ngày vài ô mép bản đồ chung bị Tử Địa nuốt | Giành ô mới ở vùng an toàn, PvP tăng |
| 3 | **Tử Địa Bùng Phát** (sự kiện chung): mọi người góp sức đánh một trùm thế giới, thanh máu chung toàn máy chủ | Đánh nhiều ải, thưởng theo đóng góp |
| 4 | **Phán Xử Cuối Mùa**: bảng xếp hạng chốt theo số ô, Sách Loài, trận PvP thắng | Đua hạng, nhận danh hiệu và khung hình |

**Giữ lại qua mùa**: loài, cá thể, gene, Cấp Thần, công trình, trang bị, Sách Loài.
**Đặt lại mỗi mùa**: bảng xếp hạng, điểm mùa, cửa hàng mùa, (tùy chọn) một phần ô ở vùng tranh chấp chung trả về trung lập.

Không đặt lại loài: loài là thứ người chơi gắn bó nhất, xóa đi sẽ mất người chơi.

## 6. Vòng lặp "sinh tồn" (thua thì sao)

- **Mất ô (PvP)**: các con dồn sang ô còn lại, vượt sức chứa thì loại con yếu. Sau khi thua nhận **Khiên Thần** 8 giờ (không bị thách). Không bao giờ mất ô cuối.
- **Loài tuyệt chủng**: thông báo trang trọng, loài vào **Sách Loài** (vẫn tính điểm sưu tầm). Nếu người chơi hết loài, được **Tái Sinh**: nhận loài ngẫu nhiên mới, có thể chọn **1 gene** từ loài cũ làm gene thừa kế. Biến thất bại thành khởi đầu mới thay vì bỏ game.
- **Tử Địa chạm lãnh thổ**: ô chết dần trong 3 ngày nếu không đẩy lùi bằng ải. Tạo áp lực vừa phải, có cảnh báo trước.

## 7. Nhịp độ cho người mới (7 ngày đầu)

| Thời điểm | Mục tiêu | Mở khóa |
|---|---|---|
| Phút 0–5 | Loài đầu tiên sinh ra, xem gene, đặt tên | Lãnh thổ 3 ô, hướng dẫn bằng 3 bước |
| Phút 5–15 | Ghép cặp đầu tiên, thấy con non mang gene mới | Tua nhanh miễn phí 12 nhịp để thấy kết quả |
| Giờ 1 | Thắng ải 1-1, nhận ô thứ 4 | Ải PvE, trang bị đầu tiên |
| Ngày 1 | Có anh hùng đầu tiên (đảm bảo bằng nhiệm vụ), qua mùa đầu | Công trình thường, nhiệm vụ ngày |
| Ngày 2–3 | Loài thứ hai (ăn thịt hoặc khác chế độ ăn) | Chuỗi thức ăn, vé 100đ |
| Ngày 4–5 | Thắng trùm chương 1 | Biome mới, công trình đặc biệt đầu tiên |
| Ngày 7 | Thách đấu PvP đầu tiên (với đối thủ gợi ý cùng sức) | PvP, bảng xếp hạng |

Ghi chú: trong 7 ngày đầu có **Khiên Người Mới** (không bị thách đấu) để người chơi không mất ô trước khi hiểu game.

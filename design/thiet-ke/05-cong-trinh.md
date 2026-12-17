# 05 — Công trình

Luật hiện có: công trình đặc biệt đặt trên ô lãnh thổ, số lượng tối đa theo cấp người chơi, **không bán**, chỉ có từ vé quay, sự kiện/ải, PvP. Tài liệu này giữ luật đó và **thêm một lớp công trình thường** xây bằng nguyên liệu từ lao động, để người chơi luôn có thứ để xây.

| Lớp | Mã | Có từ đâu | Giới hạn |
|---|---|---|---|
| Công trình thường | `XD001…` | Tự xây bằng nguyên liệu (NL), thời gian xây theo nhịp, gene Xây tổ/Kiến trúc/Kỹ sư bẩm sinh giảm thời gian | Theo khe công trình của ô (1–3, theo cấp ô) |
| Công trình đặc biệt | `CT001…` | Vé 100/1000, ải, sự kiện, PvP | Theo Cấp Thần (mỗi 3 cấp +1) |

Một ô có 1–3 khe (theo cấp ô, xem 03). Cả hai lớp dùng chung khe, nên người chơi phải chọn.

## 1. Công trình thường (đề xuất mới)

Mỗi cái có 3 cấp. Xây và nâng cấp cần nguyên liệu, cần con có WRK làm việc trên ô (không có thợ thì không xây được: lý do để giữ gene lao động).

| Mã | Tên | Tác dụng cấp 1 → 3 | Nguyên liệu chính | Ghi chú |
|---|---|---|---|---|
| XD001 | Tổ Que | +5 / +10 / +15% sức chứa ô | Cành Que | Công trình đầu tiên trong hướng dẫn |
| XD002 | Kho Hạt | Giữ 20 / 35 / 50% thức ăn dư không bị mất khi ô đầy | Cành Que, Đá Đẽo | Giúp vượt mùa đông |
| XD003 | Giếng Que | +20 / 40 / 60% NUOC tối đa | Đá Đẽo | |
| XD004 | Ruộng Cỏ | +20 / 40 / 60% hồi CO mỗi nhịp | Cành Que, Nước | Cần gene Trồng trọt hoặc Gieo hạt tự nhiên để đạt cấp 3 |
| XD005 | Bãi Đá Lát | +1 SPD cho mọi con trên ô; giảm 10/20/30% thời gian di cư | Đá Đẽo | Gene Rải đá lát đường giảm giá |
| XD006 | Hàng Rào Gai | Kẻ địch tấn công ô nhận 1/2/3 máu mỗi lượt đầu trận | Cành Que, Xương | Phòng thủ PvP |
| XD007 | Tháp Canh | Phát hiện kẻ săn lẻn vào; +3/+6/+9 PER khi phòng thủ | Cành Que, Đá Đẽo | Khắc chế loài ẩn nấp |
| XD008 | Lò Rèn Xương | Mở rèn trang bị Thường / Ít gặp / Hiếm và nâng cấp +1…+5 | Xương, Đá Đẽo, Quặng | Mở khóa ở chương 3 |
| XD009 | Lều Thuốc | Rèn thuốc gene (Mực Ổn Định, Mực Lem, Bùa Xua Dịch); giảm 10/20/30% nguy cơ dịch trên ô | Nấm, Nước | |
| XD010 | Bàn Thờ Nhỏ | +5 / 10 / 15% Tín Ngưỡng thụ động từ con trên ô | Đá Đẽo, Cành Que | Giới hạn 1 mỗi lãnh thổ để không thành nguồn tiền chính |
| XD011 | Bãi Tập | Con trên ô +10 / 20 / 30% kinh nghiệm lao động và sống | Cành Que, Da | Bản nhẹ, an toàn hơn Đấu Trường (CT009) |
| XD012 | Cầu Que | Nối hai ô cách nhau 1 ô nước, cho loài không bơi được di chuyển | Cành Que, Sợi Tơ | Gene Làm cầu giảm giá |

## 2. Công trình đặc biệt có sẵn (CT001–CT017), đề xuất chia hạng

Hiện cả 17 cái đều "Quay vé 1000đ / sự kiện / ải". Đề xuất chia 3 hạng để vé 100đ cũng ra công trình thường như bể quay đang ghi ("Công trình thường 20%"), và để giá trị hợp lý hơn:

| Hạng | Nguồn | Công trình |
|---|---|---|
| **Ít gặp** (vé 100đ, ải thường) | Q100, Ải | CT004 Suối Nguồn, CT011 Tượng Tổ Tiên, CT012 Tổ Ấp, CT016 Đá Thời Tiết, CT017 Mồi Nhử, CT003 Hố Xác |
| **Hiếm** (vé 1000đ, trùm chương) | Q1000, trùm | CT006 Kho Gene, CT008 Đá Phong Ấn, CT009 Đấu Trường, CT013 Hầm Ngủ Đông, CT014 Cổng Di Cư, CT015 Tháp Dịch Bệnh, CT007 Tháp Bức Xạ |
| **Sử thi** (vé 1000đ hiếm, sự kiện mùa) | Q1000 (tỉ lệ thấp), SK | CT001 Cây Thần, CT002 Đàn Hiến Tế, CT005 Lò Lai Ghép, CT010 Lăng Mộ Anh Hùng |

Ghi chú cân bằng cho vài cái đang mơ hồ:
- **CT002 Đàn Hiến Tế**: chỉ hiến được con cùng loài; con nhận gene chọn được 1 trong 2 gene ngẫu nhiên của con bị hiến; tỉ lệ gene lỗi 15%.
- **CT013 Hầm Ngủ Đông**: sức chứa 5 con (cấp 1) đến 15 con; dùng để giữ anh hùng già khỏi chết già trong lúc chờ có thế hệ thay.
- **CT015 Tháp Dịch Bệnh**: lây sang loài mình với tỉ lệ 10% nếu loài mình có RES thấp hơn 3.

## 3. Công trình đặc biệt đề xuất thêm (CT018–CT030)

Chọn theo tiêu chí: **mỗi cái mở một kiểu chơi mới**, không chỉ cộng số.

| Mã | Tên | Tác dụng | Rủi ro / cái giá | Hạng |
|---|---|---|---|---|
| CT018 | **Cối Xay Mùa** | Ô này đi trước 1 mùa so với thế giới (đông đến sớm, xuân đến sớm) | Không chọn được mùa, chỉ lệch | Ít gặp |
| CT019 | **Gương Soi Nét** | Xem trước toàn bộ gene của con non trước khi sinh, được hủy lần sinh đó (1 lần/ngày) | Hủy thì cặp đó không sinh 1 năm game | Hiếm |
| CT020 | **Vườn Thú Thần** | Giữ 3–6 con của **loài hoang** (bắt từ ải) để lai với loài mình qua Lò Lai Ghép | Con hoang ăn gấp đôi | Hiếm |
| CT021 | **Tổ Mẫu Hậu** | Một con Cái/Lưỡng tính thành Mẫu Hậu: đẻ ×3, không đánh, không lao động; mọi con non trên ô nhận +1 gene trội từ Mẫu Hậu | Mẫu Hậu chết thì ô mất 50% sĩ khí 1 năm | Sử thi |
| CT022 | **Cột Thu Lôi** | Bão sét trên biome thành năng lượng: +SANG lớn trên ô; con có gene Sét sinh học +ATK | Cháy ô rừng liền kề 5% mỗi bão | Ít gặp |
| CT023 | **Mỏ Sâu** | Ô núi đá/hang có thêm tài nguyên DA vô hạn tốc độ thấp và 1% mỗi nhịp ra Tinh Thể | Tăng sụt lở: 1% mỗi ngày mất vài con trên ô | Hiếm |
| CT024 | **Tháp Mực Đen** | Ô này không bị Vết Tẩy lan vào; đẩy lùi Vết Tẩy ở ô liền kề chậm dần | Ô không sinh Tín Ngưỡng thụ động | Sử thi |
| CT025 | **Chợ Thần** | Đổi mẫu gene với người chơi khác (1 đổi 1 cùng độ hiếm), 3 lần/ngày | Thuế 10% Tín Ngưỡng theo giá trị vé tương ứng | Hiếm |
| CT026 | **Đài Thiên Văn** | Biết trước biến cố môi trường và sự kiện 1 ngày; mở gene Tiên tri trong bể đột biến của ô | — | Ít gặp |
| CT027 | **Lò Ấp Trứng Cổ** | Mỗi tuần nở 1 con của **loài cổ đại** ngẫu nhiên mang 1 gene Huyền thoại ẩn | Con cổ đại vô sinh 70% | Sử thi |
| CT028 | **Bảo Tàng Hóa Thạch** | Mỗi loài tuyệt chủng của mình để lại hóa thạch; trưng bày cho +1% Tín Ngưỡng/hóa thạch (tối đa 10) và rút được 1 gene thừa kế | Chỉ tính loài sống ≥ 3 ngày thật | Hiếm |
| CT029 | **Đền Người Vẽ** | ×2 điểm Sách Loài; anh hùng trên ô có thể học thêm 1 Ấn Thần | Cần Cấp Thần 30 | Huyền thoại |
| CT030 | **Cổng Trang Sau** | Mở ải riêng "Trang Sau" mỗi ngày: ải ngẫu nhiên với biome lạ, thưởng nguyên liệu hiếm | Thua ở đây mất con thật | Sử thi |

## 4. Công trình xuất hiện trên bản đồ chung (không thuộc ai)

Đặt sẵn ở vùng trung lập, ai chiếm ô đó thì hưởng. Tạo điểm nóng tranh chấp PvP.

| Tên | Tác dụng khi chiếm | Ghi chú |
|---|---|---|
| **Đá Khắc Cổ** | +5% kinh nghiệm cho mọi loài của chủ | 1 cái mỗi vùng |
| **Giếng Mực** | +1 Mực Đen mỗi giờ | Hay bị Bản Nháp tấn công |
| **Tàn Tích Trang Cũ** | Mỗi ngày một mảnh Trang Nhật Ký | Đi theo cốt truyện |
| **Cây Tổ Tiên Khổng Lồ** | Thức ăn đa năng cho mọi loài của chủ trên các ô liền kề | Trùm khu vực canh giữ |

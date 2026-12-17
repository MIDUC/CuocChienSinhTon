# 03 — Cách tăng sức mạnh

Sức mạnh chia **5 tầng**. Mỗi tầng có nguồn riêng và giới hạn riêng, để người chơi luôn có ít nhất một thứ đang tiến lên, và không tầng nào một mình làm vỡ cân bằng.

| Tầng | Đơn vị | Nguồn tăng chính | Giới hạn tự nhiên |
|---|---|---|---|
| 1. Cá thể | một con | cấp, gene ẩn kích hoạt, mốc hành động, trang bị, anh hùng | tuổi thọ, chết, đồ vỡ |
| 2. Loài | cả dòng giống | chọn giống, đột biến, tiêm gene, cường hóa gene | cái giá của gene, môi trường |
| 3. Lãnh thổ | các ô | ô mới, nâng cấp ô, công trình | sức chứa, Tử Địa, PvP |
| 4. Thần (người chơi) | tài khoản | Cấp Thần, phép thần, Sách Loài | Tín Ngưỡng có hạn |
| 5. Mùa giải | theo mùa | danh hiệu, chủ đề mùa | đặt lại mỗi mùa |

## Tầng 1 — Cá thể

Đã có trong luật (giữ nguyên):
- **Cấp**: kinh nghiệm từ sống, ăn, săn, đánh, lao động. Cần `50 × Cấp^1.5`. Lên cấp cộng chỉ số "tăng mỗi cấp" của từng gene.
- **Gene ẩn kích hoạt** mỗi lần lên cấp: `1% + MUT × 0.5%`.
- **Mốc hành động**: hạ 20 địch → Sát lục, ăn 50 mồi → Thợ săn huyền thoại…
- **Trang bị** 5 ô: Vũ khí, Giáp, Mũ, Bùa, Yên.
- **Anh hùng**: 1% mỗi lần lên cấp hoặc vật phẩm Thăng anh hùng.

Đề xuất thêm:

### 1a. Đường cong tuổi (cá thể có "đời")
Một con sống 10–15 năm game (2,5–4 ngày thật). Đề xuất hệ số theo tuổi để mỗi con có giai đoạn đỉnh:

| Giai đoạn | Tuổi (năm game) | Hệ số chỉ số chiến đấu |
|---|---|---|
| Con non | 0–1 | ×0.5, không vào trận PvP |
| Trưởng thành | 1–3 | ×0.9 |
| **Sung sức** | 3 – 70% LIF | ×1.0 |
| Già | > 70% LIF | ×0.85, nhưng +20% kinh nghiệm truyền (xem Dạy dỗ) |

Lý do: con giỏi rồi cũng già, nên người chơi luôn phải chuẩn bị thế hệ sau. Đây là động lực chọn giống liên tục.

### 1b. Rèn trang bị (nguồn trang bị thứ 3)
Ngoài vé quay và ải, trang bị **Thường → Hiếm** rèn được ở Lò Rèn Xương bằng nguyên liệu từ lao động (xem 04, 05). Sử thi/Huyền thoại vẫn chỉ từ vé, ải trùm và sự kiện.
- **Nâng cấp trang bị +1 → +5**: mỗi cấp +8% chỉ số cộng thẳng của món. Tốn nguyên liệu và có tỉ lệ thất bại từ +3 (thất bại không vỡ, chỉ mất nguyên liệu).
- **Tháo gỡ**: phá món không dùng, nhận lại 50% nguyên liệu.

### 1c. Kỹ năng anh hùng
Anh hùng nhận 1 **Ấn Thần** (khe đặc biệt) khi thành anh hùng và thêm 1 khe ở cấp 20, 40. Ấn Thần là vật phẩm cắm vào (xem 04, nhóm Ấn), cho hiệu ứng trận đấu mạnh, ví dụ "đòn đầu tiên mỗi trận chắc chắn chí mạng". Chỉ anh hùng mới có, nên anh hùng thực sự là "tướng".

## Tầng 2 — Loài (trái tim của game)

### 2a. Chọn giống
Đã có: ghép cặp thủ công, luật tự động, di truyền 50/50, gene trội 60/40, đột biến theo MUT. Đề xuất công cụ cho người chơi:
- **Xem trước con non**: khi chọn 2 con, hiện xác suất từng gene truyền sang (đã biết công thức nên hiện được). Đây là màn hình người chơi dùng nhiều nhất, cần đẹp.
- **Mục tiêu giống**: người chơi đánh dấu 3–5 gene "muốn giữ"; luật tự động ưu tiên ghép con mang các gene đó.

### 2b. Tiêm gene
Đã có: mẫu gene tiêm cho 1 con, lan qua sinh sản ~50%. Thêm vật phẩm phụ trợ (xem 04): Thuốc Kích Hoạt (bật gene ẩn), Thuốc Cắt Gene (bỏ 1 gene, vd gene lỗi), Thuốc Ổn Định Gene (giảm đột biến lần sinh kế tiếp).

### 2c. Cường hóa gene (dùng phần `:bậc` đang để dành)
CLAUDE.md ghi `:bậc` hiện luôn là 1, để dành cho cường hóa. Đề xuất:

| Bậc | Chỉ số gốc và tăng mỗi cấp của gene | Chi phí |
|---|---|---|
| 1 | ×1.00 | — |
| 2 | ×1.15 | 2 mẫu gene trùng + nguyên liệu |
| 3 | ×1.30 | 4 mẫu trùng |
| 4 | ×1.45 | 8 mẫu trùng + Hổ Phách Cổ |
| 5 | ×1.60 | 16 mẫu trùng + Lõi Hồng Tinh |

- Cường hóa áp lên **một cá thể**, di truyền được: con non nhận gene thì có 50% giữ bậc, 50% tụt 1 bậc. Bậc cao lan dần trong loài qua nhiều thế hệ.
- Cái giá của gene **không** nhân theo (để cường hóa đáng tiền), trừ gene Sử thi/Huyền thoại thì cái giá ×1.15 mỗi bậc để giữ luật "gene mạnh phải có giá".
- Đây là nơi tiêu mẫu gene trùng từ vé quay (giải quyết vấn đề quay ra đồ trùng vô dụng).
- Đá Phong Ấn (CT008) hiện "gene bị khóa không nâng bậc được": giữ nguyên, thành đánh đổi thú vị.

### 2d. Thích nghi môi trường
Mỗi biome có gene được lợi và gene bị hại (xem 06). Loài sống lâu ở một biome có **Độ thích nghi** tăng dần (0–100, +1 mỗi năm game sống ở đó, giảm khi chuyển đi). Mỗi 25 điểm, tỉ lệ đột biến ra gene hợp biome đó tăng thêm (vd ở Băng giá dễ ra Lông trắng tuyết, Chịu băng giá). Đây là "tiến hóa tự nhiên" người chơi cảm nhận được mà không cần điều khiển.

### 2e. Loài lai
Lò Lai Ghép (CT005) ghép hai loài khác nhau. Đề xuất: con lai nhận khe gene nền ngẫu nhiên từ hai loài, có tỉ lệ vô sinh 60% (thế hệ 1), nhưng con lai **không vô sinh** có 2× tỉ lệ đột biến ra gene Hiếm. Con lai thành công đầu tiên của hai loài được đặt tên loài mới và vào Sách Loài.

## Tầng 3 — Lãnh thổ

- **Ô mới**: từ ải PvE, PvP, vé quay (ô tài nguyên, ô cấp cao). Không bán (giữ luật).
- **Nâng cấp ô** cấp 1 → 5 (dùng nguyên liệu từ lao động; gene lao động giảm chi phí):

| Cấp ô | Sức chứa | Sản lượng tối đa | Hồi mỗi nhịp | Khe công trình |
|---|---|---|---|---|
| 1 | gốc | gốc | gốc | 1 |
| 2 | +15% | +20% | +15% | 1 |
| 3 | +30% | +40% | +30% | 2 |
| 4 | +45% | +60% | +45% | 2 |
| 5 | +60% | +80% | +60% | 3 |

- **Công trình**: công trình thường (xây được) + công trình đặc biệt (chỉ từ vé/ải/sự kiện). Xem 05.
- **Liên kết ô**: 3 ô cùng loại liền nhau thành **Vùng** (+10% sản lượng cả ba). Khuyến khích xếp lãnh thổ có kế hoạch.

## Tầng 4 — Thần (người chơi)

### 4a. Cấp Thần
Luật hiện tại: số anh hùng tối đa và số công trình đặc biệt tối đa theo cấp người chơi, nhưng chưa nói cấp đến từ đâu. Đề xuất:

- **Cấp Thần** tăng theo **Tín Ngưỡng tích lũy cả đời** (tổng đã nhận, không trừ khi tiêu): cần `100 × Cấp²` điểm tích lũy để lên cấp kế.
- Cộng thêm điểm kinh nghiệm thần từ **Sách Loài** (mỗi gene Hiếm+ lần đầu xuất hiện trong lãnh thổ: +điểm) và từ chương truyện.
- Mỗi Cấp Thần: +1 anh hùng tối đa (luật cũ), mỗi 3 cấp +1 công trình đặc biệt tối đa, mỗi 5 cấp mở 1 phép thần.

### 4b. Phép thần (đề xuất, là chỗ tiêu Tín Ngưỡng tức thì)
Tác động lên lãnh thổ của mình, có thời gian hồi. Giá tăng theo Cấp Thần để không rẻ đi khi giàu lên.

| Phép | Cấp Thần mở | Tác dụng | Hồi |
|---|---|---|---|
| Mưa Lành | 5 | Một ô hồi đầy CO và NUOC | 12 giờ |
| Ban Phước Sinh | 10 | ×2 tỉ lệ sinh trên một ô trong 1 năm game | 1 ngày |
| Che Chở Tổ Tiên | 15 | Một con không chết vì đói/già trong 1 năm game | 1 ngày |
| Thiên Tai Nhỏ | 20 | Gây động đất/hạn lên ô của đối thủ trước khi thách đấu (−10% chỉ số phòng thủ trận đó) | 1 ngày |
| Đột Biến Thần | 25 | Lần sinh kế tiếp của một cặp chắc chắn có 1 đột biến thêm gene | 2 ngày |
| Đẩy Lùi Tử Địa | 30 | Hồi lại một ô đang bị Tử Địa lan vào | 3 ngày |

Phải tuân luật chống lạm phát: phép không sinh ra Tín Ngưỡng.

### 4c. Sách Loài (bộ sưu tập)
Ghi lại mọi gene, dáng, màu, loài lai từng xuất hiện trong lãnh thổ. Mốc sưu tầm cho thưởng (Cấp Thần, khung hình, mẫu gene). Đây là mục tiêu dài hạn cho người thích sưu tầm, kể cả khi không mạnh PvP. Với 1000+ gene, Sách Loài đủ cho nhiều tháng.

## Tầng 5 — Mùa giải
- Chủ đề mùa thưởng một nhóm gene/biome (vd Mùa Băng: gene chịu lạnh +10% chỉ số trong ải mùa).
- Danh hiệu, khung, màu tên theo hạng. Không cho chỉ số vĩnh viễn để mùa sau công bằng.

## Kiểm soát cân bằng (để sức mạnh không vỡ)

1. **Gene mạnh luôn có giá** (luật cũ). Cường hóa nhân cả cái giá ở gene Sử thi+.
2. **Tuổi thọ** khiến mọi cá thể mạnh đều mất đi; sức mạnh bền chỉ nằm ở gene của loài.
3. **Nhu cầu ăn tăng theo SIZ và FOOD**: loài khổng lồ mạnh nhưng ô nuôi được ít con.
4. **Khắc chế trận đấu**: Bay thắng Gần, Xa thắng Bay, Gần áp sát thắng Xa; Nhìn thấu linh hồn khắc Tàng hình; Không có linh lực khắc phép. Không có đội hình thắng tất cả.
5. **Môi trường**: gene tốt ở biome này là gánh nặng ở biome khác.
6. **Đồ vỡ 20%** khi chết trong trận: trang bị là thứ tiêu hao chậm, không tích lũy vô hạn.
7. **Chỉ số sức mạnh hiển thị (Lực Chiến)** cho người chơi so sánh: `HP + ATK×5 + DEF×4 + SPD×3 + EVA×3 + CRT×2 + MAG×5` (chỉ để hiển thị, cân lại sau). Dùng để ghép đối thủ PvP gợi ý và xếp hạng ải.

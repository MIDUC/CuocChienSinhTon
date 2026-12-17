# 06 — Môi trường: vùng đất, thời tiết, mùa, thiên tai

Luật cốt lõi đã có: **môi trường quyết định gene tốt hay xấu** (Ăn cỏ trên ô không có cỏ thì đói, Mang cá xa nước mất máu, Thân lửa ở ô nước thì chết). Tài liệu này mở rộng danh sách ô và đưa ra cách tính "ô có hợp với con này không", dùng các chỉ số đã có (HEAT, COLD, TOX, RES…) và nhóm gene Thích nghi môi trường (TN).

## 1. Cách tính độ hợp ô (đề xuất)

Mỗi loại ô có **nhiệt độ** (−3 … +3), **độ ẩm** (khô / thường / ướt), **ánh sáng** (tối / thường / sáng), có thể có **độc** hoặc **áp suất**. Mỗi nhịp, mỗi con:

```
lệch nóng = max(0, nhiệt độ ô  − HEAT)    lệch lạnh = max(0, −nhiệt độ ô − COLD)
mất máu mỗi nhịp = (lệch nóng + lệch lạnh) × 2 + phạt riêng của ô
```

Phạt riêng: ô nước với con không có `Sống dưới nước`/`Lưỡng cư`/`Bay`/`Mang cá`…; ô độc với con TOX < ngưỡng; ô tối với con PER thấp (chỉ giảm săn, không mất máu). Gene `Sống trong rừng rậm`, `Sống trên đồng cỏ`, `Thích nghi ô đá`, `Thích nghi ô cát`… cho +10% sản lượng ăn và +1 chỉ số chính trên ô tương ứng. Đây là phần còn thiếu trong trạng thái Giai đoạn 1 ("Còn thiếu: môi trường").

## 2. Danh sách loại ô

5 ô đầu đã có trong bảng (giữ nguyên số). Các ô sau là đề xuất; sức chứa và tài nguyên ghi theo cùng định dạng `tối đa / hồi mỗi nhịp`.

| Mã | Tên | Nhiệt | Ẩm | Sức chứa | Tài nguyên | Đặc điểm | Gene được lợi |
|---|---|---|---|---|---|---|---|
| DONG_CO | Đồng cỏ | 0 | thường | 20 | CO 400/30, NUOC 100/10, SANG 200/200 | Ô khởi đầu, dễ sống | Sống trên đồng cỏ, Ăn cỏ |
| RUNG | Rừng | 0 | ướt | 16 | CO 600/40, NUOC 100/10, SANG 100/100 | +STL 2 cho mọi con | Sống trong rừng rậm, Ăn lá cây cao, Cổ dài |
| NUI_DA | Núi đá | −1 | khô | 12 | DA 500/25, SANG 200/200 | Phòng thủ +2 khi bị thách | Thích nghi ô đá, Ăn đá, Thợ mỏ |
| HO | Hồ nước | 0 | ướt | 10 | NUOC 600/50, CO 100/10, SANG 200/200 | Con không bơi được chỉ ở mép (½ sức chứa) | Sống dưới nước, Lưỡng cư, Ăn cá |
| SA_MAC | Sa mạc | +2 | khô | 10 | DA 200/10, SANG 400/400 | Ban ngày nóng +1, ban đêm lạnh −2 | Chịu nóng, Bướu trữ nước, Quang hợp |
| DAM_LAY | Đầm lầy | +1 | rất ướt | 12 | NUOC 400/30, CO 300/25, XAC hồi nhanh | Nguy cơ dịch ×2, SPD −1 | Sống ở đầm lầy, Lưỡng cư, Ăn xác, Miễn dịch cao |
| RUNG_NAM | Rừng Nấm | 0 | ướt | 14 | CO 400/30 (chỉ ăn được bởi Ăn nấm 100%, các gene cỏ khác 50%), SANG 30/30 | Bào tử: 2% mỗi ngày nhiễm gene nấm ngẫu nhiên | Ăn nấm, Trồng nấm, Sống về đêm |
| HANG_TOI | Hang tối | 0 | thường | 8 | DA 400/20, SANG 0 | Không có ánh sáng: quang hợp chết đói; PER −3 trừ con có gene tối | Sống trong hang tối, Chịu bóng tối hoàn toàn, Định vị tiếng vang |
| HANG_PHA_LE | Hang Pha Lê | 0 | khô | 8 | DA 300/15 (có Tinh Thể), SANG 100/100 phản chiếu | MAG +2 cho mọi con | Ăn tinh thể, Thân pha lê, gene phép |
| NUI_CAO | Núi cao | −2 | khô | 8 | DA 300/15, SANG 300/300 | Thiếu khí: SPD −1 trừ con Phổi to | Sống trên núi cao, Phổi to, Bay |
| BANG_GIA | Băng giá | −3 | khô | 8 | NUOC 300/10 (băng), DA 100/5 | Mùa đông mất toàn bộ CO | Chịu băng giá, Lớp mỡ dày, Lông trắng tuyết, Ngủ đông |
| NUI_LUA | Núi lửa | +3 | khô | 8 | DA 600/40 (có Than Hồng), SANG 300/300 | 1% mỗi ngày phun trào (xem thiên tai) | Sống ở núi lửa, Thân lửa, Hấp thụ nhiệt |
| BIEN_SAU | Biển sâu | −1 | nước | 14 | NUOC 1000/60 | Chỉ con sống dưới nước ở được; áp suất | Sống dưới nước, Chịu áp suất cao, Đại dương sâu thẳm |
| BAI_BIEN | Bãi biển | +1 | ướt | 14 | NUOC 300/30, DA 150/10, XAC (cá dạt) | Cầu nối đất – biển | Lưỡng cư, Đánh cá |
| DAT_DOC | Đất Độc | +1 | ướt | 8 | CO 300/20 (cỏ độc: con TOX < 3 mất máu khi ăn) | Mọi con −1 máu/nhịp nếu TOX < 2 | Chịu độc môi trường, Kháng độc, Tích lũy độc |
| VUNG_TAY | Vùng Tẩy | 0 | — | 6 | Không tài nguyên tự nhiên; rơi Mảnh Giấy Trắng | Mỗi nhịp −1% chỉ số tạm; chỉ đánh ải | Hư không, Bóng ma vô hình |
| DAT_THIENG | Đất Thiêng | 0 | thường | 12 | CO 300/30, NUOC 200/20, SANG 300/300 | +20% Tín Ngưỡng thụ động, +1% tỉ lệ thành anh hùng | (mở ở chương 6, rất hiếm) |

## 3. Vùng đất lớn (biome) trên bản đồ thế giới

Bản đồ chung chia thành các **vùng**, mỗi vùng là cụm ô có tỉ lệ loại ô riêng, tương ứng một chương truyện:

| Vùng | Tỉ lệ ô | Quái Bản Nháp chính | Ý đồ thiết kế |
|---|---|---|---|
| Trang Đầu Tiên | Đồng cỏ 60%, Rừng 30%, Hồ 10% | Gạch Xóa | Học cơ bản, ít áp lực môi trường |
| Mép Giấy Ẩm | Hồ 30%, Đầm lầy 40%, Rừng Nấm 20%, Bãi biển 10% | Nét Lem | Học dịch bệnh, chế độ ăn nước/xác |
| Nét Đá | Núi đá 50%, Hang tối 30%, Hang Pha Lê 10%, Núi cao 10% | Bút Chì Cùn | Học khai thác, rèn, phép |
| Trang Cháy | Sa mạc 50%, Núi lửa 30%, Đất Độc 20% | Phác Thảo Dở | Chịu nóng, kháng độc, ngày đêm |
| Trang Gấp Mép | Băng giá 50%, Núi cao 30%, Biển sâu 20% | Hình Phạt Đỏ | Chịu lạnh, mùa đông khắc nghiệt |
| Bìa Sau | Vùng Tẩy 70%, Đất Thiêng 5%, còn lại ngẫu nhiên | Mọi phe + trùm | Nội dung cuối, PvP gắt |

## 4. Ngày và đêm (chu kỳ 1 giờ thật, đã có)

| | Ngày (30 phút) | Đêm (30 phút) |
|---|---|---|
| SANG | 100% | 10% (Ăn ánh trăng 100%) |
| Săn mồi | bình thường | kẻ săn có Sống về đêm/Nhìn đêm +30% thành công |
| Trận đấu | bình thường | STL +2 cho mọi con; Chúa tể bóng đêm, Mắt Mèo Đen mạnh lên |
| Gene | Sống ban ngày +10% chỉ số | Sống về đêm +10% chỉ số |

Trận PvP lấy thời điểm thách đấu để quyết định ngày hay đêm: tạo chiến thuật "chọn giờ đánh".

## 5. Mùa (đổi mỗi ngày thật, đã có)

| Mùa | Ảnh hưởng ô | Ảnh hưởng sinh vật | Gene nổi bật |
|---|---|---|---|
| Xuân | CO hồi ×1.5 | Tỉ lệ sinh +30% | Gieo hạt tự nhiên, Mẹ của muôn loài |
| Hạ | SANG ×1.3, NUOC hồi ×0.7, nhiệt +1 | FOOD +10% | Chịu nóng, Ngủ hè, Quang hợp |
| Thu | CO tối đa ×1.2 (mùa gặt), XAC hồi nhanh | Kinh nghiệm +10% | Trữ đồ ăn, Thợ gặt |
| Đông | CO hồi ×0.3, nhiệt −1 (Băng giá −2) | Tỉ lệ sinh −50%, đói nhanh | Lớp mỡ dày, Ngủ đông, Kho Hạt (XD002) |

Đá Thời Tiết (CT016) cố định mùa trên ô; Cối Xay Mùa (CT018) làm lệch mùa.

## 6. Thời tiết (ngẫu nhiên theo seed, mỗi vùng, đổi vài giờ một lần)

| Thời tiết | Vùng hay gặp | Tác dụng | Gene liên quan |
|---|---|---|---|
| Nắng gắt | Sa mạc, Đồng cỏ (hạ) | nhiệt +1, SANG ×1.5 | Da chống nắng |
| Mưa rào | Rừng, Đầm lầy | NUOC +30%, CO hồi +20%, đòn lửa −30% | Gọi mưa |
| Bão | Bãi biển, Núi cao | Con bay không bay được; 1% chết với con SIZ < 0.6 | Chịu bão |
| Sương mù | Đầm lầy, Rừng Nấm | PER −3, STL +3 mọi con | Định vị tiếng vang |
| Tuyết | Băng giá, Núi cao (đông) | nhiệt −1, SPD −1 | Lông trắng tuyết (+ẩn nấp) |
| Bão sét | Núi cao, Đồng cỏ | Sét đánh ngẫu nhiên; Cột Thu Lôi thu năng lượng | Sét sinh học, Thần sấm |
| Mưa mực | Gần Vùng Tẩy | Tăng đột biến ×2 trên ô | Gene lỗi xuất hiện nhiều hơn |

## 7. Thiên tai (hiếm, có báo trước 1 giờ thật)

Thiên tai tạo câu chuyện ("năm đó núi lửa phun, chỉ con chịu nóng sống sót") và là áp lực chọn lọc tự nhiên mạnh nhất.

| Thiên tai | Tỉ lệ | Tác dụng | Cách chống |
|---|---|---|---|
| Hạn hán | 2%/ngày ở Sa mạc, Đồng cỏ | NUOC và CO về 10% trong 1 năm game | Giếng Que, Kho Hạt, Chịu hạn |
| Lũ lụt | 2%/ngày ở Hồ, Đầm lầy, Bãi biển | Con không bơi được trên ô −30% máu; ô liền kề ngập 1 năm game | Đắp đê (gene), Chịu ngập |
| Phun trào | 1%/ngày ở Núi lửa | 20% con trên ô chết nếu HEAT < 3; ô liền kề nhận Than Hồng | Thân lửa, Sống ở núi lửa |
| Dịch bệnh | theo mật độ (đông > 90% sức chứa) | Lây mỗi nhịp theo RES; con bệnh −chỉ số | Cô lập con bệnh, Lều Thuốc, Miễn dịch |
| Lở đất | 1%/ngày ở Núi đá, Mỏ Sâu | Vài con chết, ô mất 1 cấp 1 ngày | Đào đất, Thợ đá |
| Băng hà | sự kiện mùa | Cả vùng nhiệt −2 trong 1 ngày | Chịu lạnh, Hầm Ngủ Đông |
| Mưa sao | sự kiện hiếm | Mọi ô +đột biến; 1% con non mang Con của các vì sao | (thiên tai tốt) |
| Vết Tẩy tràn | theo mùa giải | Ô mép bản đồ bị tẩy dần | Tháp Mực Đen, ải đẩy lùi |

## 8. Sinh vật hoang dã (không thuộc người chơi)

Mỗi vùng có vài **loài hoang** do máy chủ nuôi bằng chính mô phỏng nhịp (dùng bộ gene mẫu). Chúng:
- Là con mồi cho loài ăn thịt của người chơi khi đặt ô cạnh vùng hoang (nguồn THIT ngoài loài mình).
- Là kẻ săn đe dọa ô biên của người chơi (áp lực PvE thụ động).
- Bắt được qua ải (có gene Thuần hóa) để đưa vào Vườn Thú Thần (CT020) và lai.

Gợi ý 6 loài hoang đầu tiên (tên gốc, hình từ hệ người que):

| Loài hoang | Vùng | Dáng | Vai trò |
|---|---|---|---|
| Thỏ Que Tai Dài | Đồng cỏ | Bò bốn chân, Thân lùn | Con mồi đông, sinh nhanh |
| Rết Lá Khô | Rừng | Bò nhiều chân | Ăn xác, độc nhẹ |
| Ếch Mực | Đầm lầy | Bò bốn chân, Lưỡng cư | Con mồi, phun nước |
| Rùa Đá Ngủ Gật | Núi đá | Bò bốn chân, Mai đá | Rất trâu, ít đánh |
| Kền Kền Que | Sa mạc | Đứng thẳng, Cánh lông, Bay | Kẻ săn từ trên cao |
| Mực Băng | Biển sâu, Băng giá | Bạch tuộc | Kẻ săn dưới nước |

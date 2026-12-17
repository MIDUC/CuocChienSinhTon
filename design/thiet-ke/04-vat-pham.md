# 04 — Danh sách vật phẩm

Mã đề xuất theo quy ước mã gene (chữ + 3 số, không đổi, không dùng lại):
- `VP` vật phẩm dùng (tiêu hao, gene, tăng tốc, đặc biệt)
- `NL` nguyên liệu (từ lao động, xác, ải)
- `AN` Ấn Thần (chỉ cho anh hùng)
- `TB` trang bị (tiếp nối bảng Trang bị hiện có, bắt đầu từ TB115)

Độ hiếm dùng chung 5 bậc: Thường, Ít gặp, Hiếm, Sử thi, Huyền thoại.
Nguồn: **Q10/Q100/Q1000** = vé quay 10/100/1000đ, **Ải** = PvE, **Rèn** = Lò Rèn Xương, **LĐ** = lao động, **CH** = cửa hàng, **SK** = sự kiện, **NV** = nhiệm vụ.

## 1. Nguyên liệu (trả lời câu hỏi "lao động tạo ra gì")

Mỗi nhịp, con có WRK > 0 và gene lao động phù hợp biến tài nguyên ô thành nguyên liệu, theo công thức đề xuất:
`nguyên liệu/nhịp = WRK × hệ số gene × (tài nguyên còn trên ô / tối đa) × 0.01`.
Lao động tiêu tài nguyên ô (cạnh tranh với việc ăn), nên người chơi phải cân giữa nuôi và khai thác.

| Mã | Tên | Từ đâu | Gene lao động tăng | Dùng cho |
|---|---|---|---|---|
| NL001 | Gỗ Cành | CO (rừng, đồng cỏ) | Khai thác cỏ, Gặm gỗ | Công trình thường, gậy, cung |
| NL002 | Đá Đẽo | DA (núi đá, sa mạc) | Khai thác đá, Thợ đá | Công trình, nâng cấp ô, giáp đá |
| NL003 | Nước Trong | NUOC | Khai thác nước, Lọc nước | Thuốc, nâng cấp ô hồ |
| NL004 | Sợi Tơ | CO + gene Thợ dệt / Lưới tơ | Thợ dệt | Giáp vải, yên, lưới |
| NL005 | Xương | XAC (xác trên ô) | Dọn xác | Trượng xương, mũ, Lò Rèn Xương |
| NL006 | Da Thú | XAC | Dọn xác, Thợ săn | Giáp da, yên |
| NL007 | Quặng Sắt | DA + gene Phát hiện mỏ | Thợ mỏ, Luyện kim thô | Trang bị sắt (Hiếm) |
| NL008 | Nấm Phát Sáng | CO ở Rừng Nấm / Hang | Trồng nấm | Thuốc, phép |
| NL009 | Tinh Thể | DA ở Hang Pha Lê | Thu gom khoáng vụn | Trang bị phép, cường hóa |
| NL010 | Than Hồng | DA ở Núi Lửa | Luyện kim thô | Rèn Sử thi, nâng cấp +4/+5 |
| NL011 | Băng Vĩnh Cửu | NUOC ở Băng Giá | Khai thác nước | Trang bị băng, Hầm Ngủ Đông |
| NL012 | Lông Vũ | rụng từ con có Cánh lông | (thụ động) | Cung, bùa gió |
| NL013 | Bụi Sao | rơi từ Thú Tử Địa | — (chỉ Ải) | Thuốc gene, cường hóa |
| NL014 | Hổ Phách Cổ | trùm chương, Q1000 | — | Cường hóa bậc 4 |
| NL015 | Lõi Hồng Tinh | trùm Hố Sao, SK | — | Cường hóa bậc 5, công trình Huyền thoại |
| NL016 | Tro Tử Địa | ô bị Tử Địa | — | Phép Đẩy Lùi Tử Địa, khôi phục ô |

## 2. Thức ăn (tiêu hao)

Thức ăn rải lên ô, thêm tài nguyên tức thì. Chia theo nguồn ăn đã có (CO, DA, NUOC, SANG, XAC, THIT).

| Mã | Tên | Hiếm | Tác dụng | Nguồn |
|---|---|---|---|---|
| VP001 | Bó Cỏ | Thường | +50 CO lên 1 ô | CH, Q10 |
| VP002 | Rổ Sỏi | Thường | +50 DA | CH, Q10 |
| VP003 | Bình Nước | Thường | +50 NUOC | CH, Q10 |
| VP004 | Thịt Khô | Thường | Cho loài ăn thịt no 1 nhịp, không cần săn (cứu con mồi của mình) | CH, Q10 |
| VP005 | Đèn Nắng | Ít gặp | ×2 SANG trên 1 ô trong 1 năm game (quang hợp, ăn ánh sáng) | Q10 |
| VP006 | Thùng Ngũ Cốc | Ít gặp | +200 CO cho mọi ô lãnh thổ | Q100, NV |
| VP007 | Mật Hoa Thần | Hiếm | Cả loài không đói 1 năm game | Q100 |
| VP008 | Quả Cây Thần | Sử thi | Thức ăn đa năng, ăn được với mọi chế độ ăn, +500 lên 1 ô | Q1000, từ CT001 |

## 3. Vật phẩm gene

| Mã | Tên | Hiếm | Tác dụng | Nguồn |
|---|---|---|---|---|
| VP020 | Mẫu Gene (theo độ hiếm) | Thường → Huyền thoại | Đã có: tiêm 1 gene cho 1 con | Q10/Q100/Q1000 |
| VP021 | Thuốc Kích Hoạt | Hiếm | Bật 1 gene ẩn được chọn (vẫn theo điều kiện tiên quyết) | Q100, Ải |
| VP022 | Thuốc Cắt Gene | Hiếm | Bỏ 1 gene đặc trưng khỏi 1 con (thường dùng xóa gene lỗi) | Q100, Ải |
| VP023 | Thuốc Ổn Định Gene | Ít gặp | Lần sinh kế tiếp của 1 cặp không đột biến (giữ dòng thuần) | Rèn (NL013 + NL003) |
| VP024 | Thuốc Kích Biến | Ít gặp | Lần sinh kế tiếp của 1 cặp ×3 tỉ lệ đột biến | Rèn, Q10 |
| VP025 | Mẫu Gene Chọn | Sử thi | Chọn 1 trong 3 gene ngẫu nhiên cùng độ hiếm | Điểm danh ngày 7, SK |
| VP026 | Huyết Thanh Thích Nghi | Hiếm | +25 Độ thích nghi biome cho một loài | Ải biome đó |
| VP027 | Ấn Thừa Kế | Huyền thoại | Khi Tái Sinh, giữ thêm 1 gene từ loài cũ (mặc định 1) | Cuối mùa top 10% |
| VP028 | Ống Sao Gene | Sử thi | Sao 1 gene từ một con sang Kho Gene (CT006) mà con gốc không cần chết | Q1000 |
| VP029 | Thuốc Lật Giới | Ít gặp | Đổi giới tính 1 con (Đực ↔ Cái) | Q10 |

## 4. Vật phẩm tăng tốc (đã có trong bể quay, chỉ chuẩn hóa tên)

| Mã | Tên | Tác dụng | Nguồn |
|---|---|---|---|
| VP040 | Đồng Hồ Cát Nhỏ | Tua 6–12 nhịp lãnh thổ | Q10 |
| VP041 | Đồng Hồ Cát Lớn | Tua 72 nhịp (1 năm game) | Q100 |
| VP042 | Gió Thời Gian ×2 | Gia tốc ×2 trong 1 giờ thật | Q100 |
| VP043 | Gió Thời Gian ×3 | Gia tốc ×3 trong 1 giờ thật | Q100 (hiếm) |
| VP044 | Đồng Hồ Ấp | Tua riêng 1 con non đến trưởng thành | NV, Q10 |

Ràng buộc cũ giữ nguyên: giá trị kỳ vọng Tín Ngưỡng thụ động từ tăng tốc trong một vé phải thấp hơn giá vé.

## 5. Vật phẩm đặc biệt

| Mã | Tên | Hiếm | Tác dụng | Nguồn |
|---|---|---|---|---|
| VP060 | Hồi Sinh | Hiếm | Đã có: hồi sinh linh hồn anh hùng (giữ gene, cấp về 1) | Q100 |
| VP061 | Thăng Anh Hùng | Sử thi | Đã có: biến 1 con thành anh hùng (có tỉ lệ thất bại) | Q1000 |
| VP062 | Vé Thách Đấu | Ít gặp | Đã có | CH, Q10 |
| VP063 | Khiên Thần 8 giờ | Hiếm | Không bị thách đấu 8 giờ (tự nhận sau khi thua) | CH (giới hạn 1/ngày), NV |
| VP064 | Lệnh Di Cư | Ít gặp | Chuyển một nhóm con sang ô không liền kề (khi chưa có CT014) | Q10 |
| VP065 | Cờ Thần | Hiếm | Chiếm 1 ô trung lập trống không cần đánh (chỉ ở vùng mới mở) | SK |
| VP066 | Bia Đá Cổ | — | Mảnh truyện, gom đủ mở đoạn truyện + thưởng | Ải lần đầu |
| VP067 | Đá Đổi Tên | Thường | Đổi tên loài | CH |
| VP068 | Bột Màu | Ít gặp | Đổi gene màu chính của 1 con (màu thường) | Q10, SK |
| VP069 | Vé Ải Thêm | Thường | +1 lượt đánh ải trong ngày (nếu ải có giới hạn lượt) | NV, CH |
| VP070 | Bùa Xua Dịch | Ít gặp | Chữa bệnh cả 1 ô, miễn dịch bệnh 1 năm game | Rèn, Q10 |

## 6. Ấn Thần (chỉ anh hùng, khe riêng)

| Mã | Tên | Hiếm | Hiệu ứng trận |
|---|---|---|---|
| AN001 | Ấn Lưỡi Đầu | Hiếm | Đòn đầu tiên mỗi trận chắc chắn chí mạng |
| AN002 | Ấn Bất Khuất | Hiếm | Lần đầu xuống 0 máu thì còn 1 máu (mỗi trận) |
| AN003 | Ấn Thủ Lĩnh | Sử thi | Đồng đội +10% ATK khi anh hùng còn sống |
| AN004 | Ấn Bóng Đêm | Sử thi | Bắt đầu trận ẩn 1 lượt, không bị nhắm |
| AN005 | Ấn Phản Phép | Sử thi | Phản 25% sát thương phép |
| AN006 | Ấn Gọi Đàn | Huyền thoại | Lượt 3 triệu hồi 2 con cùng loài cấp thấp vào trận |
| AN007 | Ấn Hút Máu | Huyền thoại | Hồi máu bằng 15% sát thương gây ra |
| AN008 | Ấn Tổ Tiên | Huyền thoại | Mỗi trận một lần: xóa 1 hiệu ứng xấu trên toàn đội |

## 7. Trang bị đề xuất thêm (tiếp nối bảng Trang bị, giữ 5 ô)

Bảng hiện có thiếu: giáp/mũ cho con không có tay, đồ theo biome, đồ phép, đồ rèn được. Đề xuất:

| Mã | Tên | Ô | Hiếm | Cấp cần | Cộng | Nguồn / Rèn từ |
|---|---|---|---|---|---|---|
| TB115 | Ná Cao Su | Vũ khí (Ná, đòn NEMDA tầm 4) | Thường | 1 | ATK+2 RNG+3 | Rèn: Gỗ Cành, Da |
| TB116 | Chùy Xương | Vũ khí (Búa) | Ít gặp | 3 | ATK+5 CRT+2 | Rèn: Xương |
| TB117 | Trượng Nấm | Vũ khí (Trượng) | Ít gặp | 3 | MAG+3 REG+1 | Rèn: Nấm Phát Sáng |
| TB118 | Kiếm Pha Lê | Vũ khí (Kiếm) | Sử thi | 10 | ATK+7 MAG+4 CRT+5 | Ải chương 3 |
| TB119 | Giáo Băng | Vũ khí (Giáo) | Sử thi | 10 | ATK+8 RNG+1, đòn gây choáng 10% | Ải chương 5 |
| TB120 | Trượng Sao Băng | Vũ khí (Trượng) | Huyền thoại | 15 | MAG+12, MAG+25% | Trùm Hố Sao |
| TB026 | Giáp Tơ | Giáp | Ít gặp | 3 | DEF+3 EVA+2 | Rèn: Sợi Tơ |
| TB027 | Vỏ Ốc Đeo | Giáp (cho cả dáng không tay) | Ít gặp | 3 | DEF+4 COLD+1 | Rèn: Đá Đẽo, Nước Trong |
| TB028 | Giáp Than Hồng | Giáp | Sử thi | 10 | DEF+8 HEAT+5, kẻ đánh sát người bị bỏng | Rèn: Than Hồng |
| TB029 | Áo Lông Băng | Giáp | Hiếm | 6 | DEF+5 COLD+5 | Rèn: Băng, Lông Vũ |
| TB045 | Mũ Nấm | Mũ | Thường | 1 | DEF+1 TOX+2 | Rèn: Nấm |
| TB046 | Sọ Thú | Mũ | Ít gặp | 3 | DEF+2 ATK+1, địch −1 SOC | Rèn: Xương |
| TB047 | Kính Pha Lê | Mũ | Hiếm | 6 | PER+5, thấy con tàng hình 30% | Rèn: Tinh Thể |
| TB065 | Chuông Gọi Đàn | Bùa | Hiếm | 6 | SOC+5, đồng đội +5% SPD | Q100 |
| TB066 | Hạt Giống Sống | Bùa | Ít gặp | 3 | REG+2 trên ô rừng | Rèn: Gỗ Cành, Nấm |
| TB067 | Mắt Mèo Đen | Bùa | Sử thi | 10 | STL+6 EVA+4, mạnh hơn ban đêm | Q1000 |
| TB082 | Yên Tơ Nhện | Yên | Hiếm | 6 | SPD+3 EVA+2 (cho thú dáng nhện/nhiều chân) | Rèn: Sợi Tơ |
| TB083 | Yên Bay | Yên | Sử thi | 10 | SPD+5, người cưỡi né +10% | Ải chương 5 |

## 8. Bể quay: đề xuất bổ sung

Giữ tỉ lệ cũ; chỉ thêm vật phẩm mới vào các nhóm đã có:
- Vé 10đ: thêm Thuốc Kích Biến, Bột Màu, Thuốc Lật Giới vào nhóm "Tiêu hao" (chia lại 25% cũ).
- Vé 100đ: thêm Thuốc Kích Hoạt, Thuốc Cắt Gene vào nhóm "Vật phẩm" (chia lại 12% với Hồi sinh).
- Vé 1000đ: thêm Ấn Thần Sử thi vào nhóm "Thăng anh hùng" (chia lại 25%).
- Mẫu gene trùng không còn vô dụng nhờ **Cường hóa gene** (xem 03).

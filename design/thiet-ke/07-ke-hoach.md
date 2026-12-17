# 07 — Kế hoạch đưa thiết kế vào game

Kế hoạch này **không thay** `docs/ke-hoach.md` trong repo (Giai đoạn 0–8), mà chỉ ra **phần thiết kế nào gắn vào giai đoạn nào**, để ChatGPT/người code lấy đúng phần khi tới lượt. Thứ tự giữ nguyên nguyên tắc của repo: cân bằng trên terminal trước, vẽ sau; mọi luật mới vào bảng Excel trước rồi mới `pnpm run config`.

## 1. Gắn vào các giai đoạn đang có

| Giai đoạn repo | Đang làm gì | Thêm từ bộ thiết kế này | File |
|---|---|---|---|
| 1. Mô phỏng nhịp | Đã có bản đầu; còn thiếu môi trường, lao động tạo ra gì | **Độ hợp ô** (nhiệt/ẩm/độc → mất máu), 12 loại ô mới, **lao động ra nguyên liệu**, mùa ảnh hưởng ô, đường cong tuổi | 06 §1–2, §5; 04 §1; 03 §1a |
| 2. Server + DB | Bộ chạy nhịp theo lô, tính bù offline | Bảng `inventory` chứa NL/VP/AN; **báo cáo lúc vắng** (lưu tóm tắt sự kiện đáng chú ý trong lúc tính bù) | 02 §3 |
| 3. Vẽ người que | Đang làm | Hình cho Thú Tử Địa (vết nứt đỏ phát sáng trên thân: một gene Hình ảnh mới) | 01 §5 |
| 4. Bản đồ isometric | Chưa | Màu/hoa văn 17 loại ô, thời tiết hiển thị, ngày đêm | 06 |
| 5. Đánh nhau + ải PvE | Chưa | **6 chương**, nhóm Thú Tử Địa, trùm, Bia Đá Cổ, Lực Chiến | 01 §5–6; 03 cuối |
| 6. Kinh tế | Chưa | Vật phẩm mới vào bể quay, **cường hóa gene**, rèn trang bị, công trình thường, chia hạng công trình đặc biệt, Cấp Thần, phép thần | 03, 04, 05 |
| 7. PvP | Chưa | Khiên Thần, không mất ô cuối, ngày/đêm theo giờ thách, công trình trung lập | 02 §6; 05 §4 |
| 8. Đóng gói | Chưa | Hướng dẫn 7 ngày đầu, nhiệm vụ ngày, điểm danh | 02 §4, §7 |
| **9. Mùa giải (mới)** | — | Tử Địa lan, sự kiện chung, bảng xếp hạng, Sách Loài | 02 §5; 03 tầng 4–5 |

## 2. Thứ tự đề xuất trong từng việc (mỗi dòng là một PR nhỏ)

### Gần (làm cùng Giai đoạn 1, chạy được trên `pnpm sim`)
1. Thêm cột nhiệt/ẩm/ánh sáng vào bảng Loại ô (`extra.py`), thêm 12 ô mới. Test: loài không chịu lạnh chết dần trên Băng giá.
2. Hàm `tileFit(individual, tile)` trong `shared`: mất máu theo lệch nhiệt + phạt riêng. Test cùng seed cùng kết quả.
3. Mùa: hệ số hồi tài nguyên theo mùa. `pnpm sim` in dân số qua 4 mùa, kiểm tra loài không tuyệt chủng vào mùa đông nếu có Kho Hạt / mỡ.
4. Lao động → nguyên liệu: bảng NL trong Excel, bước "lao động" trong nhịp sinh nguyên liệu, tiêu tài nguyên ô. Test: ô cạn khi khai thác quá mức.
5. Đường cong tuổi (hệ số chỉ số theo giai đoạn). Chỉ cần cho trận đấu, nên có thể để tới Giai đoạn 5.

### Giữa (Giai đoạn 2–5)
6. Báo cáo lúc vắng: khi tính bù, ghi tối đa N sự kiện đáng chú ý (đột biến Hiếm+, anh hùng, mốc, tuyệt chủng).
7. Bộ gene mẫu cho 5 nhóm Thú Tử Địa + 6 loài hoang (file JSON sinh từ Excel, trang mới "Quái").
8. Ải chương 1 (5 ải + trùm), Bia Đá Cổ chương 1.
9. Lực Chiến hiển thị.

### Xa (Giai đoạn 6–9)
10. Kho đồ + vật phẩm VP/NL/AN, công trình thường XD001–XD012.
11. Cường hóa gene (`:bậc` 1→5).
12. Rèn trang bị ở Lò Rèn Xương, nâng cấp +1…+5.
13. Cấp Thần + phép thần.
14. Khiên Thần, luật ô cuối.
15. Thời tiết, thiên tai.
16. Mùa giải: Tử Địa lan, sự kiện chung, xếp hạng, Sách Loài.

## 3. Cần thêm vào bảng Excel (khi Duc duyệt)

| Trang mới / sửa | Nội dung |
|---|---|
| Loại ô (sửa) | thêm cột Nhiệt, Ẩm, Ánh sáng, Phạt riêng; thêm 12 ô |
| Mùa (mới) | hệ số theo mùa cho từng tài nguyên |
| Nguyên liệu (mới) | NL001–NL016 |
| Vật phẩm (mới) | VP001–VP070, AN001–AN008 |
| Trang bị (sửa) | TB115–TB120, TB026–TB029, TB045–TB047, TB065–TB067, TB082–TB083, cột "Rèn từ" |
| Công trình (sửa) | thêm cột Hạng, Lớp (thường/đặc biệt), XD001–XD012, CT018–CT030 |
| Quái (mới) | bộ gene mẫu 5 phe + 6 loài hoang + 6 trùm |
| Ải (mới) | chương, ải, biome, phe, thưởng |
| Thời tiết, Thiên tai (mới) | như 06 §6–7 |
| Quy tắc (thêm dòng) | Cường hóa gene, Cấp Thần, Khiên Thần, Tái Sinh, Độ thích nghi |

## 4. Những điểm cần Duc quyết (đã chọn mặc định, đổi được)

1. **Cốt truyện**: bạn là thần cần tín ngưỡng nên tạo ra thế giới (bình thường); tín ngưỡng dùng để trao đổi vật phẩm với các vị thần khác ở Thiên Giới (vé quay = dâng tín ngưỡng cho một vị thần). Các thần tranh đất nên có PvP; PvE là Tử Địa, thế giới của các thần đã cạn tín ngưỡng.
2. **Thêm lớp công trình thường xây bằng nguyên liệu.** Luật cũ chỉ có công trình đặc biệt không bán; lớp mới không bán bằng tiền, chỉ xây bằng nguyên liệu từ lao động, nên không phá luật kinh tế.
3. **Phép thần tiêu Tín Ngưỡng.** Thêm một chỗ tiêu tiền ngoài vé quay; nếu sợ loãng, có thể bỏ và chỉ giữ vé.
4. **Mùa giải 4 tuần, không xóa loài.** Chỉ đặt lại bảng xếp hạng và (tùy chọn) ô vùng tranh chấp.
5. **Rèn được trang bị đến Hiếm**; Sử thi trở lên vẫn chỉ từ vé/ải/sự kiện.

## 5. Việc chưa làm trong bộ thiết kế này

- Chưa có con số cân bằng thật: mọi số là đề xuất, cần chạy `pnpm sim`.
- Chưa thiết kế giao diện (màn hình nào, nút nào), chỉ nêu màn hình quan trọng: báo cáo lúc vắng, xem trước con non.
- Chưa có danh sách ải chi tiết từng màn (chỉ có khung 6 chương).
- Chưa đề xuất kiếm tiền thật (nạp tiền); kinh tế hiện chỉ có Tín Ngưỡng.

# Việc cần làm — GameQue (cập nhật 17/12/2026)

Thư mục này dành cho ChatGPT/người code. Đọc file này trước, rồi `tasks/T00-doc-truoc-dinh-chinh.md`. Thứ tự làm: T00 → T01 → T15 → T02 … T14. Mỗi lần chỉ làm một task, xong thì dừng lại báo.

## Bối cảnh (đổi 17/12)

Cốt truyện: **người chơi là một vị thần cần tín ngưỡng, nên tạo ra một thế giới tự nhiên bình thường.** Điểm Tín Ngưỡng dùng để trao đổi vật phẩm với các vị thần khác ở **Thiên Giới** (Thần Sự Sống, Thần Rèn, Thần Đất, Thần Thời Gian, Thần Mùa Màng, Thần Chiến Tranh); vé quay = dâng tín ngưỡng cho một vị thần. Nét que chỉ là **cách vẽ**. Dùng tên theo `design/thiet-ke/` (vd Thiên Giới, Đền Thiên Giới, Quà Thiên Giới, Tử Địa = thế giới của các thần cạn tín ngưỡng bị lãng quên, Thú Tử Địa, ô `TU_DIA`, Hố Sao, Bụi Sao, Hổ Phách Cổ, Lõi Tử Địa, Tro Tử Địa). Không dùng tên cũ: Vết Tẩy, Bản Nháp, Mực…, Mảnh Giấy Trắng, `VUNG_TAY`, Người Vẽ, Lật Trang, Thần Que, Thần Tổ, Hồng Tinh, Lõi Hồng Tinh, Đại Lục, Đền Thần Tổ, Thần Cả, Đền Thần Cả, Lễ Cầu, "thần rảnh rỗi".

## Cách làm việc (bắt buộc)

1. Đọc `CLAUDE.md` và tuân theo mọi "Quy tắc bất biến" (không `Math.random()`, số nguyên ×100, `STAT_KEYS` chỉ thêm cuối, Excel là nguồn dữ liệu, không sửa tay `config/*.json`).
2. **Mỗi task = một nhánh + một commit (hoặc vài commit) + push.** Không để code chỉ nằm trên máy. Tên nhánh: `chatgpt/Txx-ten-ngan`.
3. Trước khi bắt đầu task, chạy `pnpm test` và `pnpm typecheck`; khi xong, cả hai phải qua.
4. Công thức mới trong `packages/shared` phải có test, gồm test "cùng seed cùng kết quả".
5. Đổi luật/dữ liệu tĩnh: sửa `design/nguon/*.py` → `python3 build.py` trong `design/nguon` → `pnpm run config` → commit cả Excel lẫn JSON.
6. Xong task nào thì đánh dấu `[x]` ở bảng dưới và ghi 1 dòng kết quả (lệnh kiểm tra + con số).
7. Không tự ý đổi thiết kế. Chỗ nào tài liệu không rõ, chọn cách đơn giản nhất, ghi lại trong phần "Ghi chú" của task.

Tài liệu thiết kế: `design/thiet-ke/` (00-tong-quan … 07-ke-hoach). Mọi đường dẫn `thiet-ke/…` trong các task đều là thư mục này.

## Hiện trạng (đối chiếu 17/12)

Code trên máy (chưa commit) đã có: server API + đăng nhập + PostgreSQL, bản đồ có ô/tài nguyên/đàn, đánh nhau + phát lại theo seed, ải PvE, kinh tế (cửa hàng, quay + bảo hiểm, tăng tốc, 17 công trình), PvP bản đầu, APK debug. 98/98 test qua, typecheck sạch.

## Các điểm chưa được

| # | Điểm chưa được | Mức | Task |
|---|---|---|---|
| 1 | **Toàn bộ code chưa commit/push** (33 file sửa, 142 file mới). `data/state_store.db` chưa nằm trong `.gitignore` | Gấp | T01 |
| 2 | `docs/ke-hoach.md` đã cũ (còn ghi server chỉ có `/health`); `docs/hoan-thien.md` chưa đánh dấu mục nào | Gấp | T01 |
| 3 | `pnpm sim 1 5`: **cả 3 loài tuyệt chủng ở năm 5** (loài săn ăn hết loài cỏ rồi chết đói). Lãnh thổ thật: Thạch Tộc tuyệt chủng ở 3/5 seed, đàn không vượt ~25 con | Cao | T02 |
| 4 | Loại ô chỉ có 5 loại, chưa có cột Nhiệt/Ẩm/Ánh sáng/Phạt riêng, chưa có 12 ô mới | Cao | T03 |
| 5 | Chưa có độ hợp ô `tileFit`; nóng/lạnh mới chỉ trừ máu đơn giản | Cao | T04 |
| 6 | Mùa chưa ảnh hưởng tài nguyên ô và tỉ lệ sinh (chỉ gây sát thương nóng/lạnh) | Cao | T05 |
| 7 | Lao động mới ra gỗ và đá; chưa có bảng nguyên liệu NL001–NL016 | Trung bình | T06 |
| 8 | Chưa có đường cong tuổi (hệ số chỉ số theo giai đoạn) | Trung bình | T07 |
| 9 | Nhịp chỉ chạy khi người chơi mở game/thao tác (bù tối đa 7 ngày, 36 nhịp/lượt), không có bộ chạy nền | Trung bình | T08 |
| 10 | Chưa có báo cáo lúc vắng (màn hình đầu tiên khi mở game) | Trung bình | T09 |
| 11 | Bản đồ chưa có ngày/đêm, chưa vẽ mùa, chưa có màu/hoa văn 17 loại ô | Trung bình | T10 |
| 12 | Chưa có test kiểm tra EV tăng tốc < giá vé | Trung bình | T11 |
| 13 | Còn 3 gene nền chưa có hình (tay, chân, mắt que) | Thấp | T12 |
| 14 | Đánh nhau chưa có di chuyển chiến thuật | Thấp | T13 |
| 15 | iOS mới có khung; Android mới có APK debug | Thấp | T14 |
| 16 | Phần "Xa" trong 07-ke-hoach (cường hóa gene, rèn, Cấp Thần, Khiên Thần, thời tiết, thiên tai, mùa giải) | Sau | chưa giao |

## Theo dõi

- [x] T00 Đọc trước, hoàn tất hệ xã hội đang viết dở — `pnpm typecheck` qua, `pnpm test` qua 118/118.
- [x] T01 Lưu code lên GitHub + cập nhật tài liệu — xong 17/12: nhánh `chatgpt/T01-luu-code`, `pnpm test` 118/118.
- [ ] T02 Cân bằng mô phỏng, không tuyệt chủng
- [ ] T03 Bảng Loại ô: nhiệt/ẩm/ánh sáng + 12 ô mới
- [ ] T04 Độ hợp ô `tileFit`
- [ ] T05 Mùa ảnh hưởng tài nguyên và sinh sản
- [ ] T06 Lao động → nguyên liệu NL001–NL016
- [ ] T07 Đường cong tuổi
- [ ] T08 Bộ chạy nhịp nền trên server
- [ ] T09 Báo cáo lúc vắng
- [ ] T10 Bản đồ: ngày/đêm, mùa, 17 loại ô
- [ ] T11 Test EV tăng tốc
- [ ] T12 Hình cho 3 gene nền còn thiếu
- [ ] T13 Di chuyển chiến thuật trong trận
- [ ] T14 Đóng gói Android/iOS
- [ ] T15 Sửa chỗ lệch luật (PvP mất ô ngẫu nhiên, loại con yếu nhất; xung đột "mọi gene X")

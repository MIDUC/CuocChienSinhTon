# T06 — Lao động → nguyên liệu NL001–NL016

**Đọc:** `thiet-ke/04-vat-pham.md` §1, `thiet-ke/05-cong-trinh.md` (công trình thường). Hiện lao động mới ra gỗ và đá.

## Làm
1. Thêm trang **Nguyên liệu** trong Excel: NL001–NL016 (mã, tên, nguồn tài nguyên, loại ô yêu cầu, gene tăng sản lượng).
2. Công thức mỗi nhịp, với con có WRK > 0:
   `nguyên liệu = WRK × hệ số gene × (tài nguyên còn trên ô / tối đa) × 0.01` (số nguyên ×100, phần dư cộng dồn).
3. Lao động **tiêu tài nguyên ô** (cạnh tranh với việc ăn).
4. Kho của người chơi chứa nguyên liệu (bảng `inventory` hoặc bảng hiện có). Đổi "gỗ/đá" cũ sang NL001/NL002, giữ dữ liệu cũ bằng migration.
5. Người chơi chọn ô nào khai thác gì (API + nút đơn giản trên client).

## Xong khi
- Test: khai thác quá mức làm tài nguyên ô cạn về 0 và loài trên ô bắt đầu đói.
- Test: NL009 chỉ ra ở HANG_PHA_LE, NL010 chỉ ra ở NUI_LUA.
- Kho hiển thị đủ loại nguyên liệu đã có.

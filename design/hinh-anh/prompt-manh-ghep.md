# Prompt vẽ mảnh ghép (T34)

Dùng với ChatGPT (tạo ảnh) hoặc công cụ vẽ AI khác. Mỗi lần vẽ **một tờ 3×4 mảnh cùng slot**, kèm ảnh `to-mau-khung.png` để AI vẽ đúng góc và tỉ lệ. Danh sách mảnh cần vẽ theo giai đoạn: `manh-ghep-danh-sach.csv` (cột Giai đoạn).

## Bảng phong cách (đưa kèm mọi lần vẽ)

- Vẽ tay bán tả thực, kiểu sinh vật kỳ ảo trong sách minh họa; chi tiết vảy, lông vừa phải để thu nhỏ vẫn đọc được.
- Nhìn ngang, **hướng sang PHẢI**, góc 3/4 nhẹ. Ánh sáng từ **trên-trái**. Tô bóng 3 tông (sáng, giữa, tối).
- Nét viền tối, dày đều (~6 px ở ảnh gốc). Không đổ bóng xuống đất.
- **Nền trắng trơn**, mỗi mảnh tách rời, cách nhau rộng, không chồng lên nhau.
- Phần đổi màu theo loài (da, lông, vảy) vẽ **xám trung tính**; phần màu cố định (sừng ngà, móng, răng, mắt) vẽ màu thật.
- Cỡ M: con cao 512 px; đầu ~140 px, chi trước ~220 px.

## Tờ mẫu GĐ 0 (để Duc chốt phong cách)

> Vẽ một sinh vật bốn chân kiểu sói (đầu sói, lông dày, chân vuốt), có đôi cánh côn trùng trong suốt sau lưng và đuôi bọ cạp cong lên, nhìn ngang hướng sang phải, góc 3/4, ánh sáng trên-trái. Bên cạnh, vẽ **tách rời từng bộ phận** của chính con đó trên nền trắng như bảng giải phẫu: thân, đầu (sọ và hàm dưới tách riêng), chân trước (3 đoạn: trên, dưới, bàn), chân sau (3 đoạn), cánh (gốc + chót), đuôi bọ cạp (4 đốt). Da và lông tô xám trung tính để đổi màu sau; vuốt, răng, mắt, ngòi đuôi tô màu thật. Phong cách vẽ tay bán tả thực, nét viền tối đều, tô bóng 3 tông, không đổ bóng xuống đất. Tỉ lệ và góc nhìn theo ảnh khung mẫu đính kèm.

## Mẫu cho từng lô mảnh

> Vẽ tờ 3×4 gồm các mảnh **[slot]** cho sinh vật kỳ ảo, mỗi mảnh tách rời trên nền trắng, cùng góc nhìn ngang hướng phải, cùng cỡ: [liệt kê Tên mảnh từ CSV, kèm họ khung: bi = người đứng, quad = thú bốn chân, arth = chân đốt]. Chi chia 3 đoạn (trên, dưới, bàn) vẽ rời nhau, có phần tròn ở khớp chồng mí ~10 px. Phần đổi màu tô xám trung tính, phần ngà/móng/mắt tô màu thật. Phong cách giống ảnh mẫu đính kèm (tờ GĐ 0 đã chốt).

## Sau khi có ảnh

1. Tách nền, cắt đoạn theo mục 5.3 của T34, tách 3 lớp `line` (nét + bóng), `tint` (vùng đổi màu, thang xám), `fixed` (tuỳ chọn).
2. Lưu vào `design/hinh-anh/manh/<slot>/<mã mảnh>/<đoạn>-line.png`, `<đoạn>-tint.png`.
3. Mở `xem-manh.html` → "Kéo pivot" để lấy tâm xoay từng đoạn, ghi `part.json` (mẫu ở mục 5.2 của T34).
4. Chạy `pnpm parts` để kiểm tra.

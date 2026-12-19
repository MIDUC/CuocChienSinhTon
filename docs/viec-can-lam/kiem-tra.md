# Kế hoạch: ChatGPT làm → Claude kiểm tra → đến khi hoàn thành

## Cách vận hành

1. Duc đưa ChatGPT **một task** (file trong `tasks/`), kèm dòng: "Tách nhánh từ `claude/project-thread-e5l7sd`, mỗi mục một commit, đẩy lên nhánh `chatgpt/Txx-...`".
2. ChatGPT xong thì Duc nhắn Claude: "kiểm tra Txx, nhánh chatgpt/Txx-...".
3. Claude chạy bộ kiểm tra bên dưới.
   - **Đạt:** Claude gộp vào nhánh chính của dự án và đánh dấu ✅ trong bảng.
   - **Chưa đạt:** Claude viết file `tasks/Txx-sua-N.md` liệt kê lỗi, chỗ cần sửa và cách đo. Duc đưa file đó lại cho ChatGPT.
4. Lặp lại bước 2 và 3 cho tới khi đạt, rồi sang task tiếp theo.

## Thứ tự và tiến độ

| Bước | Task | Nội dung | Trạng thái |
|---|---|---|---|
| 1 | T25 | Lưới 10×10 ô nhỏ, đặt công trình theo hạng 3×3/4×4/5×5, tổ cấp 1 | ✅ Claude làm (18/12) |
| 2 | T26 | Hình SVG cho 26 công trình (bản thường và bản `-max`) và 18 tổ | 🟡 đang dùng hình vẽ bằng code tạm (`render/plots.ts`) |
| 3 | T27 §1–2 | Vòng đời 4 giai đoạn, sinh sản như thật | ⏳ |
| 4 | T27 §3 | Săn theo bầy, chọn mồi yếu, cảnh giới, ngày và đêm | ⏳ |
| 5 | T27 §4–5 | Tổ theo loài có 3 cấp, cấp công trình theo hạng | ⏳ |
| 6 | T27 §6–7 | Tác động người chơi, chỉ số `sim:quet`, 3 kịch bản | ⏳ |
| 7 | Claude | Kiểm tra tổng sinh thái và tiến hoá lần cuối, viết lại `docs/can-bang.md`, chụp ảnh | ⏳ |
| 8 | Các task cũ còn lại | T03 đến T08, T10 đến T20 theo `phan-cong.md` | ⏳ |

## Bộ kiểm tra chung (mọi task)

- [ ] `pnpm install && pnpm test && pnpm typecheck` đều xanh, CI xanh.
- [ ] Không có `Math.random`, `Date.now` hay hàm số thực trong logic game:
  ```
  grep -rn "Math.random\|Date.now\|Math.sin\|Math.cos\|Math.pow" packages/shared/src apps/server/src/sim
  ```
- [ ] `STAT_KEYS`, `COUNTER_KEYS` và `PROGRESS_KEYS` chỉ được thêm vào cuối.
- [ ] Không sửa tay `config/*.json`: chạy `pnpm run config` xong thì `git diff config/` phải trống.
- [ ] Migration SQL mới được đánh số tiếp theo, và nạp dữ liệu cũ không lỗi (có test round-trip).
- [ ] Công thức mới trong `shared` có test, gồm test "cùng seed cùng kết quả".
- [ ] Chạy thử web: đăng ký tài khoản mới, chơi 5 phút, không lỗi console. Có ảnh chụp.

## Tiêu chí sinh thái và tiến hoá (đo bằng `pnpm sim:quet 20 14` và cờ kịch bản)

| Nhóm | Chỉ tiêu đạt | Ngưỡng báo lỗi |
|---|---|---|
| Tồn tại | 20/20 seed còn ít nhất 1 loài; ≥ 18/20 còn đủ 3 loài mẫu | Có seed tuyệt chủng toàn bộ |
| Vòng đời | Chết già ≥ 30% với loài không bị săn; tuổi chết trung bình đạt 50% đến 90% tuổi thọ | Chết đói > 40% |
| Tháp tuổi | Năm 14 có đủ 4 giai đoạn; trưởng thành chiếm 35% đến 65% | Thiếu sơ sinh 2 năm liền |
| Sinh sản | ≥ 60% số sinh rơi vào mùa sinh sản của loài; cận huyết bậc 1 bằng 0 | Sinh đều 4 mùa như nhau |
| Săn | Tỉ lệ thành công 20% đến 50%; ≥ 50% mồi bị săn là sơ sinh hoặc già; đỉnh mồi đi trước đỉnh kẻ săn | Mồi tuyệt chủng do săn; kẻ săn chết hết ở > 15/20 seed (hiện là 15/20, cần cải thiện) |
| Tiến hoá | Chịu lạnh trên ô núi tăng tần số qua 14 năm; gene chạy nhanh tăng khi có kẻ săn; đa dạng gene năm 14 ≥ 70% năm 0 | Đa dạng gene sụp dưới 50% |
| Tổ | Năm 14: ≥ 1 tổ cấp 3 ở ≥ 15/20 seed; mỗi loài dùng đúng loại tổ | Tổ không bao giờ lên cấp 3 |
| Người chơi | Dân số kịch bản `cham` cao hơn `bo-mac` ≥ 20%; `bo-mac` vẫn sống; `pha` giảm rõ nhưng có cảnh báo trong nhật ký trước khi loài tuyệt chủng | `cham` không khác `bo-mac`, hoặc `bo-mac` tuyệt chủng |
| Kinh tế | Nguyên liệu năm 14 không vượt 10 lần chi phí nâng cấp đắt nhất | Tràn tài nguyên như trước lần chia 10 |
| Hiệu năng | Một nhịp 9 ô, 300 con chạy dưới 5 ms (đo bằng `sim:quet`) | Chậm hơn 2 lần so với trước |

## Bộ kiểm tra riêng

**T25:**
- Đặt công trình đè lên nhau hoặc lên ô bị chặn thì phải bị từ chối.
- Dữ liệu cũ chỉ có `building` thì tự chuyển sang `plots`.
- Chế độ đặt dùng được bằng chạm (thử bằng Playwright với viewport điện thoại).

**T26:**
- Mở `design/hinh-anh/cong-trinh/` bằng trang xem trước.
- Thu nhỏ còn 60 px vẫn nhận ra từng công trình.
- Mỗi file dưới 8 KB.
- Không có thẻ cấm (`<image>`, `<text>`, `filter`, `mask`, `blur`, `pattern`).

**T27:** từng mục của T27 có test và có bảng số ở cuối file T27. Claude chạy lại `sim:quet` độc lập và so sánh với bảng đó. Lệch quá 10% là chưa đạt.

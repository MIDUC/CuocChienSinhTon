# Phân công Claude / ChatGPT (17/12/2026)

Mục tiêu: bản chơi web hoàn chỉnh trước (vật phẩm, lối chơi, nhiệm vụ…), rồi kiểm tra cân bằng sinh thái/tiến hóa, cuối cùng làm đẹp hình ảnh theo hướng anime nhưng nhẹ.

Nguyên tắc chia: **Claude** làm phần chạm vào giao diện web, vòng chơi người chơi thấy (nhiệm vụ, chương PvE, báo cáo lúc vắng, cân bằng, giao diện). **ChatGPT** làm phần lõi mô phỏng và dữ liệu bảng Excel (ô, mùa, nguyên liệu, tuổi, nhịp nền…) để hai bên ít sửa trùng file.

Nhánh gốc để làm tiếp: `claude/project-thread-e5l7sd` (đã chứa toàn bộ `chatgpt/T01-luu-code` + phần Claude làm). ChatGPT tách nhánh mới từ nhánh này, không từ `main`.

## Claude (nhánh `claude/project-thread-e5l7sd`) — đã xong đợt 1 ngày 17/12

| Việc | Nội dung | File chính |
|---|---|---|
| ✅ T02 | Cân bằng mô phỏng, không tuyệt chủng; lệnh quét nhiều seed | `apps/server/src/sim/*`, `apps/server/src/sim-quet.ts` |
| ✅ T09 | Báo cáo lúc vắng (màn hình đầu khi mở game) | `apps/client/src/*` |
| ✅ T21 (mới) | **Hệ thống nhiệm vụ**: nhiệm vụ ngày (3 cái, đổi 0 giờ VN), điểm danh 7 ngày, chuỗi nhiệm vụ cốt truyện/hướng dẫn, phần thưởng | `apps/server/src/game/quests.ts`, `sql/007_quests.sql`, tab "Nhiệm vụ" |
| ✅ T22 (mới) | **Chương PvE**: 6 chương × 6 ải, trùm cuối chương, phe Thú Tử Địa, Bia Đá Cổ (mảnh truyện) | `apps/server/src/game/combat.ts`, `chapters.ts` |
| ✅ T23 (mới) | **Giao diện phong cách anime nhẹ**: bảng màu, nền trời, ngày/đêm, mùa trên bản đồ, thẻ, nút, chân dung; không dùng ảnh nặng (CSS + SVG) | `apps/client/src/*.css`, `game-map.ts` |
| ✅ Cuối | Kiểm tra lại cân bằng sinh thái, tiến hóa, kinh tế sau khi các phần trên vào | báo cáo trong `docs/can-bang.md` |

| Tiếp | **T24 hình sinh vật kiểu anime**: mắt to có ánh sáng, viền đậm, tô 2 tông (cel), má hồng; giữ SVG vẽ bằng code, không ảnh bitmap | `apps/client/src/render/svg.ts` |

## ChatGPT (giao lần lượt, mỗi task một nhánh `chatgpt/Txx-…`)

Thứ tự đề xuất: T15 → T03 → T04 → T05 → T06 → T07 → T11 → T08 → T10 → T12 → T13 → T16… Chi tiết từng task ở `tasks/`.

| Task | Nội dung | Ghi chú phối hợp |
|---|---|---|
| T15 | Sửa chỗ lệch luật (PvP mất ô ngẫu nhiên, loại con yếu nhất; xung đột "mọi gene X") | Không đụng `quests.ts` |
| T03 | Bảng Loại ô: nhiệt/ẩm/ánh sáng + 12 ô mới | Claude đã chuẩn bị màu cho 17 loại ô trong `game-map.ts` (bảng `TERRAIN_STYLE`); thêm mã ô mới vào đó |
| T04 | Độ hợp ô `tileFit` | Chạy `pnpm sim:quet` (Claude thêm) để chắc không tuyệt chủng |
| T05 | Mùa ảnh hưởng tài nguyên và sinh sản | Bản đồ đã tô màu theo mùa; chỉ cần cung cấp `seasonOf(tick)` trong `shared` nếu đổi công thức |
| T06 | Lao động → nguyên liệu NL001–NL016 | Nhiệm vụ ngày có loại "thu nguyên liệu" đọc từ kho; thêm mã NL vào `itemName` là đủ |
| T07 | Đường cong tuổi | |
| T08 | Bộ chạy nhịp nền trên server | |
| T10 | Bản đồ: thêm hoa văn cho 12 ô mới (phần ngày/đêm + mùa Claude làm) | Rút gọn: chỉ còn hoa văn ô mới |
| T11 | Test EV tăng tốc | |
| T12 | Hình 3 gene nền còn thiếu | |
| T13 | Di chuyển chiến thuật trong trận | |
| T14 | Đóng gói Android/iOS | Làm sau cùng |
| T16 (mới) | Cường hóa gene `:bậc` 1→5 (thiết kế 03, 04) | |
| T17 (mới) | Rèn trang bị ở Lò Rèn Xương, nâng +1…+5 | Cần T06 |
| T18 (mới) | Cấp Thần + phép thần | Nhiệm vụ của Claude sẽ đọc Cấp Thần nếu có |
| T19 (mới) | Khiên Thần 8 giờ sau khi thua + Khiên Người Mới 7 ngày | |
| T20 (mới) | Thời tiết, thiên tai (thiết kế 06 §6–7) | |
| T26 (mới) | **Hình công trình và tổ** bằng SVG kiểu anime, theo hạng 3×3 / 4×4 / 5×5; lời nhắn dán thẳng cho ChatGPT trong `tasks/T26-hinh-cong-trinh.md` | Làm cùng T25 |
| T27 (mới) | **Xã hội sinh vật như thật**: vòng đời 4 giai đoạn, mùa sinh sản, chọn bạn đời, săn theo bầy, tổ theo loài 3 cấp, cấp công trình theo hạng, tác động người chơi; `tasks/T27-xa-hoi-sinh-vat.md` | Claude kiểm tra theo `kiem-tra.md` |
| T25 (mới, ưu tiên) | **Lưới 10×10 ô nhỏ trong mỗi ô đất**: người chơi đặt nhiều công trình theo khối, sinh vật tự xây tổ; chi tiết `tasks/T25-luoi-o-nho.md` | Giữ chỉ tiêu `pnpm sim:quet` |

**Cách làm từ nay:** ChatGPT làm từng task → Claude kiểm tra → sửa đến khi đạt. Thứ tự, bộ kiểm tra và tiêu chí sinh thái ở `kiem-tra.md`.

## Quy tắc chung cho cả hai

- Tuân theo `CLAUDE.md` (không `Math.random()`, số nguyên ×100, Excel là nguồn dữ liệu…).
- Trước và sau mỗi task: `pnpm test`, `pnpm typecheck`, và từ nay thêm `pnpm sim:quet` (không seed nào tuyệt chủng toàn bộ).
- Không sửa file của bên kia khi chưa cần; nếu cần, ghi rõ trong mô tả commit.

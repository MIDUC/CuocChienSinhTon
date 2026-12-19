# T15 — Sửa các chỗ code lệch luật

Luật gốc: `design/nguon/rules.py`. Làm được ngay sau T01, không phụ thuộc T02–T14.

## Làm
1. **PvP mất ô ngẫu nhiên** (mục 18). Hiện `service.challenge` cho bên thách chọn ô, hoặc lấy ô cuối danh sách. Bỏ quyền chọn ô; khi bên thách thắng, chọn bằng `Rng` theo seed trận. Cột `game_challenges.tile_id` đang `NOT NULL` nên cần migration mới, không sửa file SQL cũ. Lời thách đang chờ vẫn xử lý được.
2. **PvP loại con yếu nhất** (mục 18). Hiện `captureTile` chỉ xét các con trên ô bị mất. Khi vượt sức chứa, phải loại con yếu nhất của **cả lãnh thổ** đến khi vừa; hòa thì theo mã.
3. **Xung đột "mọi gene X"** (mục 3). `tools/xuat_cau_hinh.py` chỉ hiểu tên gene và "nhóm …", nên bỏ sót ít nhất SS027 (mọi gene tăng sinh sản) và PP042 (mọi gene phép). Đổi thành danh sách mã khi xuất; gặp cụm không hiểu thì báo lỗi, không bỏ qua im lặng.

## Xong khi
- Mỗi mục có test riêng; hai mục PvP có test qua DB.
- Xuất config xong, `git diff config/genes.json` chỉ khác thêm ở `conflicts`.
- Ghi danh sách gene bị ảnh hưởng ở mục 3 vào cuối file.

## Kết quả

- Migration 012 cho phép để trống ô. Máy chủ bỏ qua ô cũ khi nhận lời, chỉ bốc từ danh sách hiện có theo mã tăng dần bằng seed trận nếu bên thách thắng. Kiểm thử qua DB cả trường hợp ô cũ đã mất.
- Giữ cách tính sức mạnh bằng ATK + HP tối đa, hòa loại mã nhỏ trước. Ưu tiên giữ chỗ cũ, nếu phân mảnh thì xếp lại con lớn trước vào ô vừa khít nhất. Đây là cách xếp gần đúng để giới hạn chi phí với đàn lớn. Đã kiểm thử mất ô và lưu lại đội thủ qua DB.
- Xuất lại Excel và cấu hình. Đối chiếu 1.012 bản ghi chỉ có thêm xung đột hai chiều, bỏ tự xung đột. Hiểu tăng sinh sản là FER dương ở mức cơ bản hoặc mỗi cấp, phép là nhóm Tâm linh - phép thuật. Cụm lạ làm dừng xuất. Workbook chỉ khác siêu dữ liệu nên giữ bản cũ.
- Chơi web hai tài khoản thử, lời mời ghi ô ngẫu nhiên, bên thách thắng nhận ô 3. Số ô đổi từ 10/9 thành 11/8.
- Đạt 191 test (58 dùng chung, 19 giao diện, 114 máy chủ) và kiểm tra kiểu.

| Quét 20 seed × 14 năm | Đủ loài | Còn loài |
|---|---|---|
| Mốc yêu cầu | 15/20 | 20/20 |
| Trước T15 (T31) | 17/20 | 20/20 |
| Sau T15 | 16/20 | 20/20 |

Giảm một lượt đủ loài so với T31 sau khi bổ sung xung đột gene, vẫn trên mốc yêu cầu. Không chỉnh thông số cân bằng.

96 gene thay đổi khi xuất lại gồm CB042, TC039, VK030, TA001, SS002, SS003, SS004, SS005, SS006, SS007, SS009, SS012, SS013, SS014, SS015, SS018, SS024, SS025, SS026, SS027, SS029, SS030, SS038, SS039, SS040, SS041, SS044, MD009, TN028, XH008, XH013, XH040, TK031, PP001, PP002, PP003, PP004, PP005, PP006, PP007, PP008, PP009, PP010, PP011, PP012, PP013, PP014, PP015, PP016, PP017, PP018, PP019, PP020, PP021, PP022, PP023, PP024, PP025, PP026, PP027, PP028, PP029, PP030, PP031, PP032, PP033, PP034, PP035, PP036, PP037, PP038, PP039, PP040, PP041, PP042, PP043, BD020, GL022, HY022, HY028, HY050, GQ046, SS045, SS046, SS047, SS048, SS050, XH043, XH046, PP044, PP045, PP046, PP047, PP048, PP049, PP050.

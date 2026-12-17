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

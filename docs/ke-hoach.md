# Kế hoạch triển khai GameQue

Làm một mình, chia nhỏ. Mỗi giai đoạn kết thúc bằng một thứ **chơi thử/nhìn thấy được**. Không sang giai đoạn sau khi giai đoạn trước chưa chạy.

| # | Giai đoạn | Việc chính | Chơi thử được khi xong | Ước lượng |
|---|---|---|---|---|
| 0 | Khung + cấu hình | Monorepo TS, xuất JSON từ bảng, RNG seed, tính chỉ số, test | `pnpm sim` in ra một loài ngẫu nhiên với chỉ số | Có sẵn trong khung |
| 1 | Mô phỏng nhịp (terminal, chưa DB) | Vòng nhịp: ăn → lao động → săn → sinh sản → già → chết → hồi ô → kinh nghiệm/lên cấp. Di truyền + đột biến, gene ẩn, điều kiện tiên quyết, xung đột | Chạy 1000 nhịp (~14 năm game), in dân số mỗi năm; loài sống, chết, tiến hóa hợp lý | 1–2 tuần |
| 2 | Server + PostgreSQL | Lược đồ `sql/001_init.sql`, bộ chạy nhịp theo lô, tính bù offline gộp, API: tạo người chơi, xem loài/cá thể | Để server chạy qua đêm, sáng mở API thấy loài đã sống thêm ~32 năm game | 1 tuần |
| 3 | Vẽ người que từ gene | Bộ xương PixiJS, gene Bộ phận thêm xương/hình, gene Hình ảnh đổi màu/nét/hoạt ảnh | Trang xem một con: bật/tắt gene thấy hình đổi | 1–2 tuần |
| 4 | Bản đồ ô isometric | Lưới ô, loại ô, tài nguyên, sức chứa, nhiều loài cùng lãnh thổ thành chuỗi thức ăn, ngày đêm/mùa | Nhìn lãnh thổ "sống": con đi lại, ăn, sinh, bị săn | 2 tuần |
| 5 | Đánh nhau theo seed | `simulateBattle` (shared) hoàn chỉnh: tầm đánh, phép, gene đặc biệt. Client phát lại từ seed. Ải PvE cho ô | Đánh ải, xem phát lại, thắng được ô | 2 tuần |
| 6 | Kinh tế | Điểm Tín Ngưỡng (chiến tranh + thụ động theo năm game), vé 10/100/1000, bảo hiểm, tăng tốc (tua N nhịp, ×2/×3), cửa hàng, công trình đặc biệt | Vòng kiếm điểm → quay → dùng đồ. Kiểm tra EV tăng tốc < giá vé | 1–2 tuần |
| 7 | Thách đấu PvP | Vé thách đấu, đồng ý/từ chối, hết hạn 24h hoàn vé, đội hình phòng thủ, mất ô + dồn con + loại con yếu | Hai tài khoản thách nhau, ô đổi chủ | 1 tuần |
| 8 | Đóng gói & tài khoản | Đăng nhập, Capacitor (Android/iOS), đánh bóng UI | Cài app lên điện thoại | 1–2 tuần |

## Nguyên tắc

- **Cân bằng trên terminal trước, vẽ sau.** Giai đoạn 1 là nơi chỉnh số. Đừng vẽ gì khi loài chưa sống ổn trong `pnpm sim`.
- **Logic game không dùng `Math.random()` và hạn chế số thực.** Dùng `Rng` theo seed và chỉ số nguyên ×100, để server và client ra cùng kết quả.
- **Mọi công thức dùng chung nằm trong `packages/shared`**, không phụ thuộc Node hay DOM.
- **Bảng Excel là nguồn gốc dữ liệu tĩnh.** Sửa bảng → `pnpm run config` → commit cả JSON. Không sửa JSON bằng tay.
- **Thứ tự chỉ số / bộ đếm chỉ thêm vào cuối.** Mã gene đã phát hành không đổi, không dùng lại.
- Mỗi giai đoạn một nhánh + một PR nhỏ; test cho mọi công thức.

## Trạng thái hiện tại

Đã có bản chơi thật: tài khoản, PostgreSQL nhúng/adapter PostgreSQL, API có phân quyền và xử lý lệnh một lần; bản đồ theo ô; tạo loài/cá thể, gene và trang bị; nhịp/bù offline; kho, cửa hàng, quay/bảo hiểm, công trình; PvE/PvP và phát lại trận theo seed.

Vòng xã hội chạy trên máy chủ: bầu thủ lĩnh, chia thức ăn/chăm con, phân công, hợp tác săn/canh gác, quan hệ cạnh tranh/cộng sinh/ký sinh, di cư có sức chứa và mạng thức ăn. Có bảng điều khiển trong game. Chi tiết ở [xa-hoi-sinh-thai.md](xa-hoi-sinh-thai.md).

Hình gene có đủ 295/295 mẫu cần định nghĩa, cộng ba bộ phận thuộc bộ xương chuẩn, và 49/49 trang bị. Sổ loài có 24 tổ hợp dùng chung bộ vẽ với game; cánh và khối thân được dựng riêng theo giải phẫu. Bản thử vẫn kiểm tra được 20.000 cá thể, có gộp đàn/culling/cache có giới hạn.

Web và APK Android debug đã build. Có dự án iOS và CI simulator, chưa build/ký trên macOS và chưa kiểm thử điện thoại vật lý. Danh sách xác nhận và phần còn lại ở [hoan-thien.md](hoan-thien.md); hướng dẫn chạy/build ở [van-hanh.md](van-hanh.md).

Mã nguồn đã lưu lên GitHub ở nhánh `chatgpt/T01-luu-code` (17/12/2026); chưa đưa lên máy chủ Internet. Việc còn lại xếp theo task trong [viec-can-lam/README.md](viec-can-lam/README.md). Chưa coi cân bằng toàn bộ gene, hoạt ảnh di chuyển chiến thuật và tải nhiều người chơi là hoàn tất chỉ vì kiểm thử đơn vị đã chạy qua.


Cập nhật 17/12 (Claude): thêm nhiệm vụ ngày, điểm danh 7 ngày, 23 nhiệm vụ cốt truyện, 6 chương PvE có trùm và 36 Bia Đá Cổ, báo cáo lúc vắng, giao diện phong cách anime (ngày/đêm theo giờ máy, mùa trên bản đồ, 17 loại ô có màu sẵn), cân bằng sinh thái và kinh tế. Kết quả đo: [can-bang.md](can-bang.md). Phân công tiếp: [viec-can-lam/phan-cong.md](viec-can-lam/phan-cong.md).

# Đàn lớn, chiến đấu và hình gene

## Cách thử

- `pnpm dev:client`: mở game thật; thêm `?demo=1` vào URL để xem Sổ loài và đàn thử 1.000 / 5.000 / 10.000 / 20.000 con, kéo, phóng gần và bấm Đánh thử.
- `pnpm bench`: đo 12 nhịp trên đàn 1.000 và 5.000 con; ba kịch bản ăn cỏ, săn mồi, sinh sản.
- `pnpm bench:battle`: trận hỗn hợp 1.000 và 10.000 quân, có bộ binh, bay cao, cưỡi thú, phép, độc và phản đòn.
- `pnpm dau`, `pnpm bo-phan`, `pnpm hinh`: sinh lại hình đầu/miệng, 97 mẫu bộ phận bổ sung và cấu hình hình đã kiểm tra.

## Kết quả đo trên máy phát triển

Node v24.11.1; đây là thời gian CPU mô phỏng, không phải FPS hay cam kết trên điện thoại.

| Phép đo | Trước | Sau tối ưu chỉ mục/cache |
|---|---:|---:|
| 5.000 con ăn cỏ, trung vị một nhịp | 84,76 ms | 17,95 ms |
| 5.000 con săn mồi, trung vị một nhịp | 53,64 ms | 10,47 ms |
| 5.000 con sinh sản, trung vị một nhịp | 134,23 ms | 33,05 ms |
| Trận 1.000 quân, toàn trận | 285,34 ms | 31,27 ms |
| Trận 10.000 quân, toàn trận | 38.793,03 ms | 237,92 ms |

Số liệu gốc và SHA-256 toàn trạng thái/sự kiện nằm trong `docs/benchmarks/`. Tại mốc đo trước/sau tối ưu, mọi dấu vân tay đều khớp. Kiểm thử trận 10.000 quân giữ nguyên 84.157 sự kiện và kết quả thắng thua. Các sửa lỗi điều kiện gene và thân lai sau đó có thể làm kết quả mô phỏng lãnh thổ thay đổi đúng theo luật đã sửa.

## Ngân sách hiển thị

- Mỗi cá thể vẫn giữ gene và chỉ số riêng. Không tính lại gene, bộ xương hay SVG mỗi khung hình.
- Chỉ mục không gian chỉ trả các cá thể thuộc vùng nhìn. Khi xa hoặc quá đông, gộp thành đàn; tối đa 512 biểu tượng trên màn hình.
- Khi gần, tối đa 192 hình chi tiết. Bộ phận dùng chung dữ liệu nguồn; cá thể có cùng hình, nét dáng và trang bị dùng chung texture. Cache LRU tối đa 192 texture; hình không dùng được giải phóng cả nguồn CPU/GPU khi bị thay.
- Mỗi texture 138 × 160 px; ngân sách bitmap RGBA của 192 hình khoảng 16,2 MiB cho một bản sao, chưa tính bản sao CPU/GPU và tài nguyên Pixi khác.
- Dựng tối đa hai ảnh đồng thời, không xếp hàng cả đàn. Ưu tiên những con gần tâm nhìn; con chưa dựng xong dùng ký hiệu tạm.
- Mỗi con tối đa 80 shape bộ phận, hai lớp phủ và hai hiệu ứng gene. Hình chi tiết dùng nét phác lì, không dùng mặt cầu bóng.

## Chiến đấu

Tập mục tiêu giữ nguyên thứ tự gốc và chọn theo hạng, thay các lần lọc toàn đội bằng cập nhật/chọn O(log N). Có tập riêng cho mục tiêu đánh gần; nó cập nhật khi con bay sà xuống, chết, hoặc thú cưỡi chết. Chọn nhiều mục tiêu vẫn không trùng. Thú cưỡi được chọn bằng chỉ mục kích thước, theo thứ tự ưu tiên tốc độ.

`battleTurns()` phát từng lượt. API `simulateBattle()` cũ vẫn dùng được khi cần đầy đủ nhật ký. Trận lớn trên client chạy trong Web Worker; máy chủ hiện dùng iterator trong worker để chốt kết quả có thẩm quyền.

Worker chỉ tính lượt tiếp theo khi client yêu cầu. Mỗi gói truyền các cặp chỉ mục/máu đã đổi bằng `Int32Array`, cùng tối đa 96 hiệu ứng mẫu. Giao diện chỉ vẽ tối đa 64 chớp trúng đòn đang thấy. Không tạo một đối tượng hoạt ảnh cho mỗi đòn trong hàng chục nghìn đòn.

Bản thử hiện phát thay đổi quân số và chớp trúng đòn, chưa phải hoạt ảnh di chuyển/va chạm chiến thuật đầy đủ. Chưa có số FPS trên thiết bị mục tiêu, tải nhiều người chơi đồng thời trên nhiều tài khoản đồng thời; cần đo các phần này trước khi chốt ngân sách phát hành.

## Kết hợp gene theo giải phẫu

- Thân dưới giữ đúng gene dáng cơ thể; Thân trên người không được xóa gene dáng đứng thẳng/nhân mã.
- Bậc gene cao đáp ứng điều kiện của bậc thấp cùng dòng. Gene thiếu điều kiện không chặn gene khác; một mã trùng không cộng chỉ số hai lần.
- `wingBase` là gốc cánh riêng: ở vai sau ngực của thân người/nhân mã, ở vai trên lưng của thú bốn chân. Mốc lưng thân dưới vẫn dành cho vây, bướu và lớp phủ.
- Đầu thú, chim, bò sát và côn trùng có hình miệng riêng. Mỏ cứng trên đầu chim gia cường mỏ có sẵn; không mọc thêm mỏ. Hàm khỏe không tự tạo nanh. Nanh gắn ở đầu mõm, không ở má.
- Đầu, mõm và bộ phận trên đầu đổi tỉ lệ cùng nhau; cổ đi vào đầu để tránh hở khớp khi đầu nhỏ.
- Nét phác thay trọn đường bao đầu theo loài. Đầu bò sát kết hợp Cánh rồng dùng sọ rồng thuôn dài, không giữ nền đầu tròn dưới mõm; cổ, ngực và khớp chân của dáng bốn chân được điều chỉnh tương ứng.
- Sổ loài dùng 24 bộ gene cố định để kiểm tra tổ hợp. Đàn minh họa dùng các mẫu giải phẫu nhất quán thay vì ghép ngẫu nhiên mọi loại bộ phận.

Đã có hình cho toàn bộ 152 gene Bộ phận (ba gene thuộc bộ xương chuẩn), 146 gene Hình ảnh và 49/49 trang bị. Có 295 định nghĩa gene cần hình cùng 49 định nghĩa trang bị; `pnpm hinh` không còn báo thiếu.
## Vòng xã hội và dữ liệu lưu thật

Đo trên máy phát triển với 20.000 cá thể: chuẩn bị/kết thúc xã hội lần đầu khoảng 375–425 ms; lượt dùng cache khoảng 137–142 ms. Trường hợp 4.000 loài vẫn giữ tối đa 4.096 quan hệ và 120 sự kiện. Số liệu tại `docs/benchmarks/social-20000.json`, không phải FPS hoặc cam kết trên điện thoại. Đây là hai lượt đo của mỗi kịch bản, chưa phải phân bố độ trễ khi chịu tải. Mỗi nhóm tối đa ba quan hệ mỗi nhịp, không có vòng lặp mọi cặp cá thể.

PostgreSQL nhúng trong RAM: ghi 20.000 cá thể khoảng 1.323 ms, đọc khoảng 827 ms, chụp trạng thái khoảng 246 ms; JSON chưa nén khoảng 4,48 MB. Số liệu ở `docs/benchmarks/game-20000.json`. Đây là phép đo lưu cả đàn, không đại diện PostgreSQL máy chủ hoặc tải nhiều tài khoản. API tránh lặp việc này bằng ETag/304 khi chưa có thay đổi, gzip dữ liệu lớn và xử lý CPU trong worker. Việc lưu hiện vẫn ghi lại toàn bộ trạng thái tài khoản trong một transaction; đây là điểm cần tiếp tục tối ưu khi đo tải nhiều người chơi.

Cánh chi tiết, hình vật liệu và các hiệu ứng được nướng vào texture, không dựng lại theo khung hình. Bản đồ chơi thật giới hạn ticker 30 FPS và dừng khi trang ẩn; khu thử đàn vẫn tách riêng để đo hiển thị. Chưa có kết quả FPS/pin/nhiệt trên điện thoại vật lý.



# T13 — Di chuyển chiến thuật trong trận

**Hiện trạng:** đánh nhau đã có đòn theo gene, gần/xa, bay, phát lại theo seed; chưa có di chuyển chiến thuật.

## Làm
1. Trong `simulateBattle` (shared): mỗi lượt con chọn tiến lại gần, giữ khoảng cách (đánh xa), hoặc rút lui khi máu thấp, theo SPD và tầm đánh.
2. Kẻ đánh xa ưu tiên đứng sau; con có STL cao tránh bị nhắm trước.
3. Client phát lại thể hiện vị trí di chuyển.

## Xong khi
- Test cùng seed cùng kết quả (server và client ra cùng nhật ký trận).
- Test: đội đánh xa thắng đội cận chiến chậm nhiều hơn so với trước khi có di chuyển.

## Kết quả

- Mỗi cá thể có vị trí riêng theo trục tiến quân sáu ô, tọa độ ×100. Tốc độ quyết định bước đi. Quân đánh xa xuất phát sau, giữ khoảng cách hai ô trong tầm bắn và có thể đánh gần khi bị áp sát. Còn tối đa 25% máu thì rút một lượt rồi tái chiến để tránh bế tắc.
- Trong ba lượt đầu, STL làm giảm ưu tiên bị nhắm. So sánh tối đa ba ứng viên theo seed trên cây thứ hạng để tránh quét mọi cặp. Đây là ưu tiên tương đối, cá thể ẩn vẫn có thể bị đánh.
- Máy chủ đánh dấu trận mới trong bản ghi. Trận cũ giữ thuật toán khoảng cách chung, khớp nhật ký chuẩn 1.000 và 10.000 quân. Worker gửi vị trí Int16 theo lượt. Tối đa 200 quân thì nội suy chuyển động, đông hơn thì cập nhật một lần mỗi lượt.
- Đối chiếu nhật ký sau khi truyền JSON, kiểm tra vị trí theo lượt, rút lui, ẩn thân và thứ tự đội hình. Cùng 100 seed từ 0 đến 99, ba con ném lao thắng ba con có vuốt SPD 1 trong 100 trận so với 94 trước T13. Chỉ phản ánh cặp đội hình thử này.
- Chơi web bằng tài khoản thử thường, thắng ải 1-1, thua ải 1-2 với bốn quân. Phát lại ải 1-2 đúng bốn lượt và còn 0/6 quân. Trận PvP cũ kết thúc đúng 15/0. Một lần đo riêng mô phỏng 10.000 quân seed 42 mất 1,244 giây cho 16 lượt, 116.937 sự kiện gồm 32.587 di chuyển, chưa tính dựng hình.
- Đạt 194 test (60 dùng chung, 20 giao diện, 114 máy chủ) và kiểm tra kiểu.

| Quét 20 seed × 14 năm | Đủ loài | Còn loài |
|---|---|---|
| Mốc yêu cầu | 15/20 | 20/20 |
| Trước T13 (T15) | 16/20 | 20/20 |
| Sau T13 | 16/20 | 20/20 |

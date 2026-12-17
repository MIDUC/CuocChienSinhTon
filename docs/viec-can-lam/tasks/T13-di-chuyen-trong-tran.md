# T13 — Di chuyển chiến thuật trong trận

**Hiện trạng:** đánh nhau đã có đòn theo gene, gần/xa, bay, phát lại theo seed; chưa có di chuyển chiến thuật.

## Làm
1. Trong `simulateBattle` (shared): mỗi lượt con chọn tiến lại gần, giữ khoảng cách (đánh xa), hoặc rút lui khi máu thấp, theo SPD và tầm đánh.
2. Kẻ đánh xa ưu tiên đứng sau; con có STL cao tránh bị nhắm trước.
3. Client phát lại thể hiện vị trí di chuyển.

## Xong khi
- Test cùng seed cùng kết quả (server và client ra cùng nhật ký trận).
- Test: đội đánh xa thắng đội cận chiến chậm nhiều hơn so với trước khi có di chuyển.

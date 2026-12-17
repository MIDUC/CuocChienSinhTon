# T08 — Bộ chạy nhịp nền trên server

**Hiện trạng:** nhịp chỉ chạy khi người chơi mở game/thao tác (bù tối đa 7 ngày, 36 nhịp mỗi lượt).

## Làm
1. Worker chạy mỗi 5 phút (1 nhịp), xử lý lãnh thổ theo lô (vd 200 lãnh thổ/lô), khóa theo lãnh thổ để không chạy trùng với lượt bù khi người chơi mở game.
2. Giữ cơ chế tính bù khi mở game cho phần còn thiếu; bỏ giới hạn 36 nhịp/lượt nếu worker đã chạy đều, hoặc chạy bù trong nền theo nhiều lượt.
3. Ghi thời điểm nhịp cuối của mỗi lãnh thổ; worker lỗi thì lần sau tự bù.
4. Đo: thời gian 1 nhịp cho 1.000 lãnh thổ (dùng công cụ đo hiệu năng đã có).

## Xong khi
- Để server chạy 1 giờ không ai mở game: mọi lãnh thổ đã qua 12 nhịp.
- Mở game giữa lúc worker đang chạy không làm nhịp chạy hai lần (test).
- Ghi số đo hiệu năng vào cuối file này.

# T14 — Đóng gói Android/iOS

**Hiện trạng:** có APK debug (Android), iOS mới có khung.

## Làm
1. Android: cấu hình bản release (ký bằng keystore riêng, KHÔNG commit keystore/mật khẩu), tên app, icon, màn hình chờ.
2. iOS: build được trên simulator (cần máy Mac; nếu không có thì ghi lại các bước còn thiếu).
3. Viết `docs/dong-goi.md`: lệnh build từng nền tảng.

## Xong khi
- Cài APK release lên điện thoại Android thật, đăng nhập và vào được lãnh thổ.
- `docs/dong-goi.md` có đủ lệnh.

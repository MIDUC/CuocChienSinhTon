# Phạm vi bản game hoàn chỉnh

Mục tiêu đã được yêu cầu: Web, Android và iOS dùng chung máy chủ, dữ liệu và luật chơi. Công việc đang triển khai từ khung mô phỏng và bộ vẽ đã có; danh sách này chỉ đánh dấu khi tính năng đã có kiểm thử hoặc chạy thử tương ứng.

- [x] Lưu SQL bằng PostgreSQL nhúng, adapter PostgreSQL máy chủ và kiểm tra đóng/mở lại dữ liệu.
- [x] Đăng ký, đăng nhập, đăng xuất, hash mật khẩu, phiên có hạn và phân quyền dữ liệu người chơi.
- [x] Tạo loài, chọn tập tính xã hội, xem cá thể/gene/chỉ số, đặt tên, bảo vệ và bật/tắt sinh sản.
- [x] Lãnh thổ isometric, gán cá thể vào ô, tài nguyên, sản lượng gỗ/đá và tác động môi trường.
- [x] Nhịp tự động khi đọc trạng thái, bù offline theo lô, tăng tốc có trần tín ngưỡng và kiểm tra xác định dài hạn.
- [x] Kho đồ, đeo/tháo trang bị, mẫu gene, phong ấn, hồi sinh và linh hồn anh hùng.
- [x] Tín ngưỡng, cửa hàng, quay/bảo hiểm và 17 loại công trình với tác dụng chủ động/thụ động.
- [x] PvE, thưởng/mở đất, đội hình và phát lại trận có kết quả máy chủ chốt.
- [x] PvP đồng ý/từ chối/hết hạn/hoàn vé, xử lý một lần và chuyển ô nguyên tử.
- [x] Xã hội theo đàn, lãnh đạo, chia sẻ/chăm con, quan hệ/cạnh tranh/ký sinh, di cư và mạng thức ăn.
- [x] Giao diện thật nối API, hướng dẫn, Sổ loài 24 tổ hợp; đủ mẫu cho 295 gene cần hình và 49 trang bị.
- [x] Web build được, PWA, dự án Android/iOS, cấu hình máy chủ và quy trình CI.
- [x] APK Android debug đã build thành công bằng JDK 21 / Gradle 8.14.3 / Android API 36.
- [x] Kiểm thử tích hợp có DB thật trong RAM, worker CPU, lưu/mở lại trên đĩa và chơi thử Web trong trình duyệt.
- [ ] Build/ký iOS và kiểm thử trên iPhone/Android vật lý.
- [ ] Đo tải nhiều người chơi đồng thời và FPS/nhiệt/pin trên thiết bị mục tiêu trước khi phát hành công khai.
- [ ] Cân bằng dài hạn mọi kiểu loài; hoàn thiện hiệu ứng tình huống riêng của mọi gene và hoạt ảnh di chuyển chiến thuật.

Build/ký/phát hành iOS cần máy macOS và chứng chỉ của chủ ứng dụng; Windows không thể xác nhận bước này. Các trạng thái build thật, tệp cài đặt và phần cần môi trường bên ngoài sẽ được ghi riêng, không xem mã nguồn nền tảng là ứng dụng đã phát hành.

CI Web/Android/iOS mới được thêm vào mã nguồn, chưa chạy trên dịch vụ Git trong phiên này. Mã đã commit và push lên nhánh `chatgpt/T01-luu-code` ngày 17/12/2026. Dockerfile/Compose dành cho triển khai PostgreSQL riêng; chưa có máy chủ Internet được triển khai trong phiên này. APK debug cần URL máy chủ truy cập được từ điện thoại; dữ liệu được giữ ở máy chủ.

Kiểm tra ngày 17/12/2026 (sau T00): 118 kiểm thử tự động đạt (62 máy chủ, 37 dùng chung, 19 client). APK debug tại `artifacts/GameQue-android-debug.apk`, SHA-256 `e52fa2d0ac86d67f765cc97ca7d3bdaddca5ab739372f82bfc33eea00b707749`. Đã chơi thử Web với tài khoản cục bộ và lưu chính sách cộng sinh; chưa kiểm thử APK trên điện thoại vật lý.

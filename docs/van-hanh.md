# Chạy và đóng gói GameQue

Node 22 trở lên và pnpm 10.28.0. Trong thư mục dự án chạy `pnpm install`, sau đó `pnpm dev:server` và `pnpm dev:client` ở hai terminal. Mở `http://127.0.0.1:5173/`. Trang `?demo=1` dành riêng cho thử hiển thị/chiến đấu tới 20.000 con. Đăng ký tài khoản riêng để chơi và lưu tiến trình thật.

**Đưa lên mạng cho người chơi thật: xem [trien-khai.md](trien-khai.md).** Tài liệu này nói về chạy tại máy và đóng gói.

Không đặt `DATABASE_URL` thì máy chủ dùng PostgreSQL nhúng tại `data/game-db/`. Lược đồ là các file `apps/server/sql/003_…` trở đi (001 và 002 là bản nháp, không dùng). Khi khởi động, máy chủ chạy những file chưa chạy và ghi tên vào bảng `game_schema`, nên mỗi file chỉ chạy một lần. Thêm file mới thì thêm tên vào `MIGRATIONS` trong `db.ts`; không sửa file đã phát hành. Kiểm thử với PostgreSQL thật: đặt `TEST_DATABASE_URL` trỏ tới một database trống rồi chạy từng file test có dùng database.

Bộ lạc máy: `NPC_CLANS` là số lượng (mặc định 60 khi chạy tại máy, 200 ở bản triển khai, 0 là tắt và dọn hết). Cách chúng chơi ở `docs/bo-lac.md`.

Máy chủ đọc `.env` ở gốc dự án. Biến môi trường đã có được ưu tiên. Cấu hình mẫu ở `.env.example`; `.env` và dữ liệu không được commit. `HOST=127.0.0.1` là mặc định chạy tại máy. Client Web dùng cùng origin/proxy. Native nhập URL máy chủ tại màn đăng nhập, hoặc nhận `VITE_API_URL` khi build.

Build Web bằng `pnpm build`. Máy chủ phục vụ luôn `apps/client/dist` tại cổng 3000 sau khi build, nên không cần Vite khi chạy bản sản phẩm. Cần HTTPS ở reverse proxy trước máy chủ khi dùng cookie Secure ở `NODE_ENV=production`. Đặt `ALLOWED_ORIGINS` gồm địa chỉ Web thực tế và origin Capacitor (`capacitor://localhost`, `https://localhost`, `http://localhost`).

Sao lưu bản nhúng: dừng máy chủ bình thường, sao chép toàn bộ thư mục `data/game-db/`, rồi khởi động lại. Khôi phục cả thư mục vào đúng đường dẫn khi máy chủ đã dừng. Bản triển khai Docker tự sao lưu mỗi 6 giờ. Kiểm thử có tình huống đóng/mở lại sau 12 nhịp, gồm quan hệ xã hội và mảng trạng thái công trình; việc sao lưu ngoài máy vẫn cần người vận hành thực hiện định kỳ.

Build Android trên Windows: có Android SDK API 36, JDK 21 và đặt `ANDROID_HOME`/`JAVA_HOME`, hoặc chạy `./tools/chuan-bi-android.ps1` để có JDK portable trong `tools/.jdk`. `./tools/build-android.ps1` build Web, sync Android/iOS và tạo `artifacts/GameQue-android-debug.apk`. `local.properties` là đường dẫn SDK cục bộ, không commit. Máy Android thật dùng URL HTTPS của máy chủ. Với emulator Android, APK debug cho phép riêng `http://10.0.2.2:3000` truy cập máy phát triển; bản release không có ngoại lệ HTTP debug.

Dự án iOS nằm ở `apps/client/ios/App/App.xcodeproj`, dùng Swift Package Manager. Trên macOS chạy `pnpm --filter @gameque/client exec cap sync ios`, mở Xcode, chọn team/chứng chỉ của chủ ứng dụng rồi build. Workflow CI có bước build simulator không ký, nhưng chưa được chạy trong phiên phát triển Windows. Không có IPA đã ký hay kết quả App Store ở đây.

Biểu tượng và màn hình mở dùng chung nguồn `apps/client/public/icon.svg`; `pnpm icon` xuất PNG cho các nền tảng. Hình sinh vật từ nguồn JSON gene, không gọi dịch vụ sinh ảnh khi chơi. Nguồn các mẫu mới: `pnpm bo-phan`, `pnpm dau`, `pnpm bieu-hien`; `pnpm hinh` kiểm tra và xuất cấu hình.

Máy chủ tách mô phỏng và trận đánh sang worker có hàng đợi/trần thời gian. Lệnh thay đổi dùng UUID để xử lý một lần và transaction khóa tài khoản. API trạng thái có ETag: đàn chưa đổi và chưa tới nhịp trả 304 thay vì đọc/gửi lại hàng nghìn cá thể. Dữ liệu JSON lớn được gzip ngoài luồng chính. Bù offline xử lý tối đa 36 nhịp/lượt; client chủ động lấy tiếp khi còn backlog.

APK debug hiện là bản cài thử. Chưa kiểm thử thiết bị vật lý, ký phát hành, tải nhiều tài khoản đồng thời hoặc toàn bộ tương tác tình huống của 1.012 gene. Giao dịch giữa loài hiện là trao đổi chuyên môn làm tăng hiệu quả lao động, chưa có thị trường sở hữu/định giá riêng từng loài. Xem trạng thái chi tiết ở `docs/hoan-thien.md`.

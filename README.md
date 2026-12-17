# GameQue

Game sinh vật lai tiến hóa: mỗi người chơi nuôi nhiều loài với gene riêng trên lãnh thổ isometric. Có tài khoản và tiến trình lưu thật, vòng sống theo ô, xã hội/bầy đàn, kinh tế, PvE và thách đấu PvP có đồng thuận.

```bash
pnpm install
pnpm test          # kiểm thử công thức dùng chung và mô phỏng
pnpm typecheck     # kiểm tra kiểu cho toàn bộ workspace
pnpm sim 1 14      # mô phỏng lãnh thổ seed 1 trong 14 năm game (1008 nhịp)
pnpm dev:server    # máy chủ và PostgreSQL nhúng, http://127.0.0.1:3000
pnpm dev:client    # mở terminal thứ hai, http://127.0.0.1:5173
pnpm bench         # đo mô phỏng với 1.000 và 5.000 con
pnpm bench:battle  # đo trận 1.000 và 10.000 quân
pnpm bench:social # đo xã hội 20.000 con, gồm trường hợp 4.000 loài
pnpm bench:game   # đo lưu/đọc/chụp trạng thái 20.000 con
pnpm build        # build Web
```

Không cần Docker để chơi tại máy. Mặc định dữ liệu nằm trong `data/game-db/`. Mở trang, tạo tài khoản rồi vào lãnh thổ; Sổ loài và khu thử đàn lớn vẫn xem được khi chưa đăng nhập. Dùng `DATABASE_URL` khi chuyển sang PostgreSQL riêng. Sao chép `.env.example` thành `.env` để cấu hình máy chủ.

Android: `./tools/build-android.ps1` build Web, đồng bộ hai dự án native rồi tạo `artifacts/GameQue-android-debug.apk`. Cần JDK 21 và Android SDK; `tools/chuan-bi-android.ps1` chuẩn bị JDK portable có kiểm SHA256. Bản iOS đã có dự án Xcode/SwiftPM, cần macOS để build/ký. Xem trạng thái xác nhận thực tế trong [docs/hoan-thien.md](docs/hoan-thien.md).

- Quy ước: [CLAUDE.md](CLAUDE.md)
- Kế hoạch: [docs/ke-hoach.md](docs/ke-hoach.md)
- Đàn lớn, hình gene và chiến đấu: [docs/hieu-nang.md](docs/hieu-nang.md)
- Xã hội, quan hệ loài và chuỗi thức ăn: [docs/xa-hoi-sinh-thai.md](docs/xa-hoi-sinh-thai.md)
- Cài đặt, sao lưu và đóng gói: [docs/van-hanh.md](docs/van-hanh.md)
- Luật chơi và 1000 gene: `design/GameQue_QuyTac_Gene.xlsx`

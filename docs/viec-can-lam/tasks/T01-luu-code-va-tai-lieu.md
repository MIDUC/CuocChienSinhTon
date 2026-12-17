# T01 — Lưu code lên GitHub + cập nhật tài liệu (làm NGAY)

**Vì sao:** hơn 9.000 dòng code chỉ nằm trên một máy. Mất máy là mất hết.

## Làm
1. Thêm vào `.gitignore`: `data/*.db`, `data/state_store.db`, file build Android/iOS (`android/app/build/`, `ios/App/Pods/`, `*.apk`), mọi file `.env` thật.
2. Kiểm tra không có mật khẩu/khóa API trong file sẽ commit (`git diff`, `git status`).
3. Tạo nhánh `chatgpt/T01-luu-code` từ nhánh hiện tại, chia commit theo phần: server, client, config/hình, Android/iOS, công cụ/CI. Push lên GitHub.
4. Sửa `docs/ke-hoach.md` phần "Trạng thái" cho đúng với code hiện tại (giai đoạn nào xong/dở).
5. Đánh dấu các mục đã xong trong `docs/hoan-thien.md`.

## Xong khi
- `git status` sạch (chỉ còn file bị ignore), nhánh đã có trên GitHub.
- `pnpm test` và `pnpm typecheck` qua trên bản đã commit (clone mới hoặc `git stash -u` thử).
- `docs/ke-hoach.md` không còn câu "server chỉ có /health".

## Kết quả ngày 17/12/2026 (Claude làm)

- Nhánh `chatgpt/T01-luu-code` tách từ `claude/khung-gameque` (1aef2d9), đã push lên GitHub.
- `.gitignore` thêm: `data/`, `.pnpm-store/`, `.env.*` (giữ `.env.example`), `*.apk`, `*.aab`, thư mục build/Pods iOS. Các mục `artifacts/`, `*.jks`, `*.keystore`, build Android, `.env` đã có sẵn.
- Đã soát: không có mật khẩu thật, token, khóa API hay keystore; không file nào trên 1 MB. Chỉ có mật khẩu giả trong test và `.env.example` để trống. Không commit: `data/state_store.db`, `.pnpm-store/`, `artifacts/GameQue-android-debug.apk`.
- 8 commit theo phần: .gitignore; server và lõi dùng chung; client; cấu hình và thiết kế; Android/iOS; công cụ, CI, Docker; tài liệu; cập nhật `ke-hoach.md`, `hoan-thien.md`.
- Kiểm tra trên bản sao sạch của commit (`pnpm install --offline`): `pnpm typecheck` qua, `pnpm test` qua 118/118 (shared 37, server 62, client 19).

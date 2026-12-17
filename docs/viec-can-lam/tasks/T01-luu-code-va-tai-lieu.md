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

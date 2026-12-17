# T12 — Hình cho gene Hình ảnh còn thiếu (~86 gene)

**Đọc:** `docs/hinh-anh-gene.md`, `design/hinh-anh/prompt-chatgpt.md`.

## Làm
1. Liệt kê các gene Hình ảnh chưa có JSON hình trong `design/hinh-anh/gene/` (ghi danh sách vào cuối file này).
2. Viết JSON hình theo đúng quy tắc, mỗi lần một nhóm 10–20 gene.
3. Chạy `pnpm hinh` sau mỗi nhóm, `pnpm xem` để xem trước.

## Xong khi
- `pnpm hinh` báo 0 gene thiếu hình, 0 lỗi.
- Commit theo từng nhóm.

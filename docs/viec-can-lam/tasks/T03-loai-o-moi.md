# T03 — Bảng Loại ô: nhiệt/ẩm/ánh sáng + 12 ô mới

**Đọc:** `thiet-ke/06-moi-truong.md` §1–2.

## Làm
1. Trong `design/nguon/extra.py`, bảng Loại ô thêm cột: `Nhiệt` (−3…+3), `Ẩm` (khô/thường/ướt/rất ướt/nước), `Ánh sáng` (tối/thường/sáng), `Phạt riêng` (mô tả + mã: NUOC, DOC, TOI, AP_SUAT, KHONG_KHI).
2. Giữ nguyên 5 ô cũ (không đổi mã), điền cột mới cho chúng theo bảng §2.
3. Thêm 12 ô: DAM_LAY, RUNG_NAM, HANG_TOI, HANG_PHA_LE, NUI_CAO, BANG_GIA, NUI_LUA, BIEN_SAU, BAI_BIEN, DAT_DOC, VUNG_TAY, DAT_THIENG (sức chứa, tài nguyên `tối đa/hồi` đúng như bảng).
4. `build.py` → `pnpm run config`, cập nhật kiểu trong `packages/shared/src/config.ts`.

## Xong khi
- `config` có đủ 17 loại ô với các cột mới; test đọc config kiểm tra 17 ô và giá trị nhiệt của BANG_GIA = −3, NUI_LUA = +3.
- Code cũ dùng 5 ô vẫn chạy, `pnpm test` qua.

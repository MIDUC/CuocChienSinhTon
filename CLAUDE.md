# GameQue — quy ước cho người và AI làm việc trên repo

Game người que tiến hóa. Người chơi nuôi nhiều loài trên lãnh thổ ô isometric; gene quyết định chỉ số, hình dáng, hành vi.
Luật chơi đầy đủ: `design/GameQue_QuyTac_Gene.xlsx`. Kế hoạch: `docs/ke-hoach.md`. Trả lời và viết comment bằng tiếng Việt.

## Cấu trúc
- `packages/shared` — kiểu dữ liệu, RNG theo seed, tính chỉ số, đánh nhau. Dùng chung server + client. Không import Node hay DOM.
- `apps/server` — Node.js + PostgreSQL. Chạy nhịp, tính bù offline, API. `sql/` là migration (đánh số 001_, 002_…).
- `apps/client` — TypeScript + PixiJS (Vite). Đóng gói Capacitor sau.
- `config/*.json` — dữ liệu tĩnh SINH TỪ bảng Excel bằng `pnpm config`. Không sửa tay.
- `design/` — bảng Excel và script Python sinh bảng (`design/nguon`).

## Quy tắc bất biến
1. Logic game không dùng `Math.random()`, `Date.now()` hay hàm số thực không xác định (sin, cos, pow phân số). Dùng `Rng` và số nguyên ×100.
2. Thứ tự `STAT_KEYS` và `COUNTER_KEYS` chỉ được thêm vào cuối. Chúng là chỉ mục mảng `int[]` trong DB.
3. Mã gene = 2 chữ nhóm + 3 số (HT001). Đã phát hành thì không đổi, không dùng lại.
4. Gene cá thể lưu dạng `MÃ:bậc`, gene ẩn có tiền tố `!`.
5. Dữ liệu tĩnh ở JSON trong RAM, không đưa vào DB. JSON trong DB chỉ cho tóm tắt trận.
6. Thời gian: 1 nhịp = 5 phút, 1 năm game = 72 nhịp, LIF tính theo quý game (18 nhịp). Hằng số ở `shared/src/time.ts`.

## Lệnh
- `pnpm install` · `pnpm test` · `pnpm typecheck`
- `pnpm sim [seed]` — mô phỏng trên terminal
- `pnpm dev:server` · `pnpm dev:client`
- `docker compose up -d db` — PostgreSQL cục bộ (tự chạy `apps/server/sql`)
- `pnpm config` — xuất lại `config/*.json` từ `design/GameQue_QuyTac_Gene.xlsx` (cần `pip install openpyxl`)

## Khi thay đổi
- Mọi công thức mới trong `shared` phải có test, gồm test "cùng seed cùng kết quả".
- Đổi luật: sửa `design/nguon/rules.py` → chạy `python3 build.py` trong `design/nguon` → `pnpm config`.

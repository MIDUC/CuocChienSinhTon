# GameQue — quy ước cho người và AI làm việc trên repo

Game người que tiến hóa. Người chơi nuôi nhiều loài trên lãnh thổ ô isometric; gene quyết định chỉ số, hình dáng, hành vi.
Luật chơi đầy đủ: `design/GameQue_QuyTac_Gene.xlsx`. Kế hoạch: `docs/ke-hoach.md`. Trả lời và viết comment bằng tiếng Việt.

## Cấu trúc
- `packages/shared` — kiểu dữ liệu, RNG theo seed, tính chỉ số, đánh nhau. Dùng chung server + client. Không import Node hay DOM.
- `apps/server` — Node.js + PostgreSQL. `src/sim/` là mô phỏng nhịp thuần (không DB): genetics, tick, world; hằng số cân bằng ở `src/sim/rules.ts`. `sql/` là migration (đánh số 001_, 002_…).
- `apps/client` — TypeScript + PixiJS (Vite). Đóng gói Capacitor sau.
- `apps/server/src/tribe/` — hướng mới: bộ lạc tu tiên, dân tính theo nhóm. Màn hình ở `apps/client/src/tribe/`. Luật và cách chạy ở `docs/bo-lac.md`.
- `apps/server/src/clan/` — bộ lạc bản mới: từng người dân, gia đình, thẻ công trình, tu luyện. Sẽ thay `tribe/`. Con số cân bằng ở `clan/rules.ts`, tài liệu ở `docs/bo-lac-dan-tung-nguoi.md`.
- `config/*.json` — dữ liệu tĩnh SINH TỪ bảng Excel bằng `pnpm run config`. Không sửa tay.
- `design/hinh-anh/` — hình gene (JSON do ChatGPT/người viết), quy tắc ở `docs/hinh-anh-gene.md`, kiểm tra bằng `pnpm hinh`.
- `design/` — bảng Excel và script Python sinh bảng (`design/nguon`). Bảng loại ô, chế độ ăn, khe gene nền, mốc hành động nằm ở `design/nguon/extra.py`.

## Quy tắc bất biến
1. Logic game không dùng `Math.random()`, `Date.now()` hay hàm số thực không xác định (sin, cos, pow phân số). Dùng `Rng` và số nguyên ×100.
2. Thứ tự `STAT_KEYS` và `COUNTER_KEYS` chỉ được thêm vào cuối. Chúng là chỉ mục mảng `int[]` trong DB.
3. Mã gene = 2 chữ nhóm + 3 số (HT001). Đã phát hành thì không đổi, không dùng lại.
4. Gene cá thể lưu dạng `MÃ:bậc`, gene ẩn có tiền tố `!`. Mỗi bậc của một dòng gene (Thân cao → Thân khổng lồ) là một MÃ riêng (`line`, `tier` trong genes.json), nên phần `:bậc` hiện luôn là 1, để dành cho cường hóa gene sau.
5. Dữ liệu tĩnh ở JSON trong RAM, không đưa vào DB. JSON trong DB chỉ cho tóm tắt trận. Bộ lạc bản mới lưu thành dãy byte có số phiên bản (`clan/codec.ts`): đổi cấu trúc thì tăng phiên bản và vẫn đọc được bản cũ.
6. Thời gian: 1 nhịp = 5 phút, 1 năm game = 72 nhịp, LIF tính theo quý game (18 nhịp). Hằng số ở `shared/src/time.ts`.

## Lệnh
- `pnpm install` · `pnpm test` · `pnpm typecheck`
- `pnpm sim [seed] [năm]` — mô phỏng lãnh thổ mẫu trên terminal, in dân số mỗi năm game
- `pnpm sim:bo-lac [seed] [ngày]` · `pnpm sim:bo-lac quet [lượt] [ngày]` — mô phỏng bộ lạc
- `pnpm sim:clan [seed] [ngày]` · `pnpm sim:clan quet [lượt] [ngày]` — mô phỏng bộ lạc bản mới
- `pnpm bo-lac` — xuất `config/clan-buildings.json`, `config/clan-traits.json` từ hai bảng CSV trong `design/bo-lac`
- `pnpm cong-trinh` — kiểm tra `design/bo-lac/cong-trinh.csv` và xuất `config/tribe-buildings.json`
- `pnpm --filter @gameque/client build:thu` — bản bộ lạc chơi thử không cần máy chủ, ra `apps/client/dist-thu`
- `pnpm dev:server` · `pnpm dev:client`
- `docker compose up -d db` — PostgreSQL cục bộ (tự chạy `apps/server/sql`)
- `pnpm run config` — xuất lại `config/*.json` từ `design/GameQue_QuyTac_Gene.xlsx` (cần `pip install openpyxl`)

## Khi thay đổi
- Mọi công thức mới trong `shared` phải có test, gồm test "cùng seed cùng kết quả".
- Đổi luật: sửa `design/nguon/rules.py` → chạy `python3 build.py` trong `design/nguon` → `pnpm run config`.

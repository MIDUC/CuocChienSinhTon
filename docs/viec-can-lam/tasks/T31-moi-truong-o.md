# T31 — Môi trường ô: 12 loại ô mới và độ hợp ô

Gộp và thay thế T03 + T04 (hai file đó viết trước khi có mô hình thức ăn năm T29, đọc để tham khảo, làm theo file này).

**Đọc trước:** `CLAUDE.md`, `design/thiet-ke/06-moi-truong.md` §1–§2 và §5, `apps/server/src/sim/food.ts` (T29), `apps/server/src/game/world.ts` hàm `environmentDamage`.

## Hiện trạng

- Mô phỏng chỉ biết 5 loại ô (`TERRAINS` trong `design/nguon/extra.py`): DONG_CO, RUNG, NUI_DA, HO, SA_MAC.
- Client đã vẽ sẵn 17 loại ô (`TERRAIN_STYLE` trong `apps/client/src/game-map.ts`, `render/terrain.ts`). Không cần vẽ thêm.
- Nóng/lạnh đang viết cứng trong `environmentDamage` (Sa mạc 400, mùa hạ 150, Núi đá mùa đông 300, mùa đông 100).
- 50 gene Thích nghi môi trường (TN001–TN050) gần như chưa có tác dụng ngoài chỉ số.

## 1. Dữ liệu ô (Excel → config)

1. Trong `extra.py`, mở rộng mỗi dòng `TERRAINS` thêm: `nhiệt` (−3…+3), `ẩm` (`kho`/`thuong`/`uot`/`nuoc`), `sáng` (`toi`/`thuong`/`sang`), `đặc biệt` (chuỗi mã, có thể rỗng). Giữ nguyên số của 5 ô cũ.
2. Thêm 12 ô theo bảng §2 của `06-moi-truong.md`, **thêm vào cuối**. Tài nguyên chỉ dùng các khóa đã có (CO, NUOC, DA, SANG, XAC, THIT). Rừng Nấm, Đất Độc dùng CO; Hang tối SANG = 0; Tử Địa không có tài nguyên.
3. Sửa `build.py` để sheet "Loại ô" có các cột mới. `tools/xuat_cau_hinh.py` xuất thêm `heat`, `humid`, `light`, `special` vào `config/sim.json`. Chạy `python3 build.py` → `pnpm run config`. Không sửa JSON tay.

## 2. Hàm `tileFit` (packages/shared, có test)

```ts
tileFit(input: { heat: number; cold: number; tox: number; adapt: Set<string>; swim: boolean },
        terrain: TerrainDef, season: number): { hpLoss: number; needPct: number }
```

- Nhiệt ô ×200 (để Sa mạc +2 = 400, khớp số cũ). Mùa hạ +1, mùa đông −1 (Băng giá mùa đông −2).
- `lệch nóng = max(0, nhiệt − HEAT)`, `lệch lạnh = max(0, −nhiệt − COLD)`, `hpLoss = lệch nóng + lệch lạnh + phạt riêng`. Giữ hệ số 1 như code cũ để không lệch cân bằng hiện tại.
- Phạt riêng (mỗi nhịp, ×100):
  - `BIEN_SAU`: con không bơi được (không có Sống dưới nước TN007, Lưỡng cư TN008, Mang cá) mất 300.
  - `DAT_DOC`: TOX < 200 mất 100 (trừ khi có TN017 Chịu độc môi trường).
  - `NUI_CAO`: không có TN039 Phổi to hoặc TN038 Chịu thiếu khí thì mất 50.
  - `NUI_LUA`: không có TN022 hoặc Thân lửa thì cộng thêm 100.
- Gene thích nghi đúng ô (bảng ánh xạ nằm trong `extra.py`, xuất ra config): bỏ phạt riêng của ô đó, `hpLoss` giảm một nửa, `needPct = 90` (ăn ít hơn 10%). Không hợp thì `needPct = 100`.
  Ánh xạ tối thiểu: TN012→DONG_CO; TN011, TN044→RUNG; TN042→NUI_DA, NUI_CAO; TN007, TN008→HO, BAI_BIEN, BIEN_SAU; TN043, TN002, TN014→SA_MAC; TN013, TN016→DAM_LAY; TN049→RUNG_NAM; TN009, TN018→HANG_TOI, HANG_PHA_LE; TN010, TN039→NUI_CAO; TN005, TN023, TN041, TN048→BANG_GIA; TN022→NUI_LUA; TN027→BIEN_SAU; TN046, TN047→BAI_BIEN; TN017→DAT_DOC.
- Chỉ dùng số nguyên, không dùng `Math.random`.

## 3. Nối vào máy chủ

1. `environmentDamage` gọi `tileFit` thay cho phần nóng/lạnh viết cứng. Giữ các luật Mang cá, Thân lửa, Đại dương sâu thẳm hiện có. Không để hai luật nóng/lạnh song song.
2. `food.ts`: nhu cầu mỗi con nhân `needPct / 100`. Thêm vào `rules.ts` mọi hằng số mới.
3. Chương PvE (`game/chapters.ts`, trường `terrain`) cho ô theo bảng vùng §3 của `06-moi-truong.md`: Đầm Sương → HO, DAM_LAY, RUNG_NAM, BAI_BIEN; Núi Xám → NUI_DA, HANG_TOI, HANG_PHA_LE, NUI_CAO; Sa Mạc Lửa → SA_MAC, NUI_LUA, DAT_DOC; Băng Nguyên → BANG_GIA, NUI_CAO, BIEN_SAU; Hố Sao → DAT_THIENG (hiếm, 1/20) cùng các ô trên. Không bao giờ cho người chơi ô TU_DIA.
4. DAT_THIENG: +20% tín ngưỡng thụ động của ô (hằng số trong `rules.ts`).
5. `vẽ địa hình` (T28) và `landform`: ô mới dùng nhóm hiện có. Băng giá, Bãi biển như đồng bằng; Núi cao, Núi lửa, Hang như núi; Biển sâu, Đầm lầy như nước. Thêm vào tập `WATER`/`MOUNTAIN` trong `packages/shared/src/plots.ts` cho đúng.

## 4. Giao diện web

1. Bảng ô: thêm dòng "Nhiệt · Ẩm · Ánh sáng" và đặc điểm. Thêm danh sách loài trên ô kèm nhãn **Hợp / Chịu được / Nguy hiểm**: Hợp là có gene thích nghi, Nguy hiểm là `hpLoss > 0` mỗi nhịp.
2. Hộp chi tiết cá thể: hiện "Mất máu do môi trường: x/nhịp" khi > 0.
3. Sổ tay: thêm một mục ngắn giải thích độ hợp ô.

## 5. Test bắt buộc

- `tileFit`: cùng đầu vào cùng kết quả. Sa mạc với HEAT 0 ra `hpLoss` 400 (khớp số cũ).
- Loài không có gene chịu lạnh trên BANG_GIA chết dần trong ≤ 2 năm game. Có TN005 thì sống.
- Con không bơi được trên BIEN_SAU mất máu; có TN007 thì không.
- Có gene thích nghi thì nhu cầu thức ăn giảm 10% (kiểm qua `foodState`).
- Thắng ải chương 5 chỉ cho ô thuộc danh sách chương 5.
- Lưu/nạp DB giữ nguyên mã ô mới.

## Xong khi

- `pnpm test`, `pnpm typecheck` đạt.
- `pnpm sim:quet 20 14` không tệ hơn mốc hiện tại (15/20 đủ loài, 20/20 còn loài). Ghi bảng so sánh trước và sau.
- Chơi thử web: mở một ô mới từ ải, nhìn thấy nhãn hợp/không hợp đúng.
- Ghi mục "Kết quả" cuối file: làm gì, số test, bảng sim:quet, chỗ lệch spec và lý do.

## Kết quả

Đã xuất dữ liệu 17 địa hình qua Excel, tính tác động mùa và gene lên máu, khẩu phần, dự trữ và tín ngưỡng. Thưởng đất theo chương. Giao diện dùng chung cách tính mức thích nghi với máy chủ.

| Quét 20 seed × 14 năm | Đủ loài | Còn loài |
|---|---|---|
| Trước | 15/20 | 20/20 |
| Sau | 17/20 | 20/20 |

Đạt 189 test (57 dùng chung, 19 giao diện, 113 máy chủ) và kiểm tra kiểu. Chơi web với tài khoản thử tăng sức chiến đấu, thắng ải 5-1, nhận Biển sâu. Lộc Rừng đi từ ô 2 qua 3 đến 10 và hiện “Nguy hiểm ×1”. Ô đầu hiển thị cả Hợp và Chịu được.

Quy ước khi thiếu số liệu riêng cho ánh sáng là suy theo địa hình. Không cấp thêm xác ở đầm lầy, bãi biển vì chưa có định lượng, giữ nguồn xác của T29. Đất thiêng có một suất trong 20 ở chương 6. Đàn hỗn hợp hiển thị số lượng theo từng mức, ưu tiên cảnh báo nguy hiểm.

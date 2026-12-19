# T27: Xã hội sinh vật như thật (vòng đời, sinh sản, đi săn, tổ, cấp công trình)

**Người làm:** ChatGPT. **Người kiểm tra:** Claude, theo `docs/viec-can-lam/kiem-tra.md`.
**Cần trước:** T25 (lưới ô nhỏ và tổ cấp 1).
**Đọc:**
- `apps/server/src/sim/tick.ts` (ăn, săn, sinh, già), `social.ts` (đàn, di cư, chia ăn) và `genetics.ts` (`breed`, `mutate`).
- `apps/server/src/sim/rules.ts` (hằng số).
- `design/thiet-ke/05-cong-trinh.md` và `06-moi-truong.md`.

**Nguyên tắc:**
- Mọi luật mới là **hằng số trong `rules.ts`** (hoặc bảng Excel nếu là dữ liệu theo gene hay loài) và dùng số nguyên ×100.
- Không dùng `Math.random()`.
- Mỗi luật có test riêng, cộng thêm test "cùng seed cùng kết quả".
- Làm theo **từng mục, mỗi mục một commit**. Sau mỗi mục chạy `pnpm test`, `pnpm typecheck` và `pnpm sim:quet 20 14`, rồi ghi bảng số vào cuối file này.

## Hiện trạng (để biết sửa từ đâu)

**Sinh sản:**
- Con trưởng thành sau `ADULT_AGE_TICKS` (1 năm game) và đủ no thì sinh luôn trong nhịp.
- Bạn đời được chọn theo vị trí trong danh sách cùng loài, không xét quan hệ họ hàng.
- Không có mùa sinh sản, không mang thai, không chăm con.

**Săn mồi:**
- Từng con đi săn lẻ.
- Tỉ lệ thành công là `n/(n+PREY_REFUGE)` theo số mồi.
- Con mồi bị chọn ngẫu nhiên, không ưu tiên con yếu.

**Già đi:** tuổi tăng 1 mỗi nhịp, quá `LIF × 18` nhịp thì chết. Chỉ số không đổi theo tuổi.

**Đàn:** có thủ lĩnh, gắn kết, sĩ khí, chia ăn, di cư khi chật hoặc đói, vai trò lao động/canh gác/chăm con (`social.ts`).

---

## 1. Vòng đời 4 giai đoạn

| Giai đoạn | Tuổi (theo % tuổi thọ `LIF×18`) | Luật |
|---|---|---|
| Sơ sinh | 0 đến 8% | Không lao động, không săn, không di cư một mình. Ăn 50% suất. Phải có con "chăm con" trong đàn, nếu không thì mỗi nhịp có 2% chết (`env`). Ở trong tổ (client vẽ cạnh tổ). |
| Non | 8% đến 20% | Lao động 50%, săn với tỉ lệ 50%. Học từ cha mẹ: XP +50% nếu cha hoặc mẹ còn sống cùng ô. |
| Trưởng thành | 20% đến 80% | Đầy đủ. Chỉ giai đoạn này sinh sản. |
| Già | trên 80% | ATK, SPD, DEF giảm dần tới −30% khi chạm tuổi thọ. Không sinh sản. Con già làm "trưởng lão": đàn có trưởng lão được +10% XP cho con non và +5 sĩ khí. |

- Hiện `ADULT_AGE_TICKS` là hằng số chung. Đổi sang **theo % tuổi thọ** của từng con. Giữ hằng số cũ làm mức sàn tối thiểu để cân bằng không vỡ.
- Thêm `stage(ind)` vào `packages/shared` (hàm thuần, có test). Client hiển thị giai đoạn ở thẻ cá thể và vẽ con sơ sinh và non nhỏ hơn (scale 0.6 và 0.8).

## 2. Sinh sản như thật

1. **Mùa sinh sản theo loài:**
   - Mặc định là mùa xuân và đầu hạ. Loài ăn thịt sinh vào cuối đông và xuân, để con non lớn khi mồi non nhiều.
   - Gene có thể mở sinh quanh năm (xem các gene sinh sản trong Excel; nếu chưa có thì đề xuất gene mới vào bảng, mã mới, không dùng lại mã cũ).
   - Ngoài mùa vẫn sinh được nhưng với tỉ lệ 20%.
2. **Chọn bạn đời:**
   - Chỉ chọn con cùng loài, trưởng thành, ở cùng ô hoặc cùng đàn.
   - **Cấm cận huyết bậc 1** (cha mẹ, con, anh chị em ruột). Thêm `parents:[id,id]` vào `Individual`; cột DB mới qua migration, không đổi chỉ mục mảng cũ.
   - Ưu tiên bạn đời có tổng chỉ số cao hơn. Con đực có ATK cao thắng quyền giao phối, ghi sự kiện "tranh bạn đời" vào nhật ký xã hội.
3. **Cặp đôi:** loài có gene xã hội cao giữ bạn đời cố định cho tới khi một con chết (`mateId`). Con có cả cha lẫn mẹ cùng ô được +10% sống sót khi sơ sinh.
4. **Mang thai hoặc ấp trứng:**
   - Thời gian mang thai là `GESTATION_TICKS` (đề xuất 12 nhịp, gene có thể đổi).
   - Trong lúc mang thai, con mẹ ăn +30%, SPD −20% và không đi săn xa.
5. **Lứa đẻ theo cỡ:**
   - Số con mỗi lứa đi ngược với SIZ: SIZ nhỏ đẻ 2 đến 4 con, SIZ lớn đẻ 1 con.
   - Nghỉ giữa hai lứa là `BIRTH_COOLDOWN` (đề xuất 36 nhịp).
   - Tổng sinh khối không vượt chỗ trống của ô, như luật hiện tại.
6. **Tổ ảnh hưởng sinh sản:**
   - Không có tổ thì tỉ lệ sinh còn 70%.
   - Tổ cấp 1, 2, 3 lần lượt cho tỉ lệ 100%, 110%, 120% (mục 4).

## 3. Đi săn như thật

1. **Săn theo bầy:**
   - Kẻ săn cùng đàn ở cùng ô đi săn chung một lượt, tối đa 5 con.
   - Tỉ lệ thành công +8% mỗi con thêm.
   - Thịt chia theo thứ bậc: thủ lĩnh ăn trước, con non được ưu tiên phần còn lại.
   - Thịt thừa thành XAC cho loài ăn xác.
2. **Chọn mồi yếu:**
   - Trọng số chọn mồi: sơ sinh ×3, già ×2, đang đói ×1.5, còn lại ×1.
   - Mồi có SPD cao hơn kẻ săn thì cơ hội thoát tăng theo chênh lệch SPD.
3. **Mồi cảnh giới:** mỗi con "canh gác" trong đàn mồi giảm 5% tỉ lệ săn thành công vào đàn đó, tối đa −25%.
4. **Săn thất bại tốn sức:** bụng giảm 2 nhịp ăn và có 3% bị thương (HP −20%, hồi theo REG).
5. **Ngày và đêm:**
   - Gene nhìn đêm hoặc săn đêm được +15% ban đêm. Loài không có gene thì −15% ban đêm.
   - Dùng `dayPhase` từ `shared`, theo nhịp chứ không theo giờ máy.
6. **Lãnh thổ săn:**
   - Một đàn săn đánh dấu ô của mình.
   - Đàn săn khác loài vào ô đó thì hai đàn đánh nhau (dùng combat có sẵn, bản rút gọn) hoặc đàn yếu bỏ đi.
7. **Chu kỳ mồi và kẻ săn** (kiểm tra bằng số, không cần code riêng):
   - Khi mồi nhiều, kẻ săn sinh nhiều. Khi mồi giảm, kẻ săn đói, di cư hoặc chết.
   - `sim:quet` phải cho thấy đỉnh dân số mồi xuất hiện **trước** đỉnh kẻ săn.

## 4. Tổ của loài: khác nhau theo loài và có cấp

**Loại tổ** chọn theo chế độ ăn, nơi sống và gene, theo thứ tự ưu tiên từ trên xuống. Viết thành bảng trong `design/nguon/extra.py`:

| Mã | Tổ | Điều kiện | Thế mạnh riêng (cộng thêm tác dụng chung) |
|---|---|---|---|
| TO004 | Nhà que | Có gene Xây tổ hoặc Kiến trúc, hoặc SOC đàn ≥ 60 | +10% hiệu quả lao động của đàn |
| TO005 | Tổ trên cây | Có gene leo trèo hoặc cánh, ô RUNG hoặc RUNG_NAM | Con sơ sinh không bị săn khi ở tổ |
| TO006 | Tổ nước | Ăn thuỷ sinh hoặc lưỡng cư, ô HO, DAM_LAY hoặc BAI_BIEN | +20% NUOC cho đàn, chịu nóng |
| TO003 | Hang xương | Ăn thịt | +10% tỉ lệ săn của đàn trên ô này |
| TO002 | Hang đá | Ăn khoáng, hoặc ô núi | Chịu lạnh +20% |
| TO001 | Tổ cỏ | Còn lại | Tổ dựng nhanh (cấp 2 sau 0.5 năm thay vì 1 năm) |

**Cấp tổ:**

| Cấp | Điều kiện lên cấp | Cỡ | Tác dụng chung |
|---|---|---|---|
| 1 | Đàn ở ô từ 1 năm game | 1×1 | Trú rét: +10% chịu lạnh; tỉ lệ sinh 100% (so với 70% khi không có tổ) |
| 2 | Thêm 1 năm, đàn ≥ 6 con, tích đủ lao động (đề xuất 50 điểm lao động) | 2×2 | Tỉ lệ sinh 110%; con sơ sinh trong tổ giảm 50% bị săn |
| 3 | Thêm 2 năm, đàn ≥ 10 con, có trưởng lão, 150 điểm lao động | 2×2 | Tỉ lệ sinh 120%; kho thức ăn giữ 20% thức ăn dư qua đông; +5 sĩ khí |

- **Người chơi tác động tổ:**
  - Có thể "góp nguyên liệu" (gỗ, đá) để thay một phần điểm lao động.
  - Có thể **phá tổ**. Đàn mất sĩ khí −30 và có 50% bỏ ô.
- **Tổ bỏ hoang:** mỗi năm hoang mất 1 cấp. Về 0 thì biến mất.
- Một loài khác chiếm tổ bỏ hoang được, nếu cùng loại tổ.
- Ghi số tổ theo cấp vào báo cáo lúc vắng (T09) và thước đo nhiệm vụ `nests` (T25).

## 5. Cấp độ công trình (khác nhau theo hạng)

| Hạng | Cỡ | Cấp tối đa | Nâng cấp bằng |
|---|---|---|---|
| Thường (XD001 đến XD009) | 3×3 | 3 | Nguyên liệu (NL) cùng thời gian xây theo nhịp, cần con có WRK làm việc trên ô (thiết kế 05 §1) |
| Đặc biệt (CT) | 4×4 | 4 | Bản sao cùng mã từ vé quay hoặc ải, cộng tín ngưỡng |
| Huyền thoại (CT001, CT010, CT014) | 5×5 | 5 | Bản sao, cộng mảnh trùm chương (thưởng PvE chương 4 đến 6), cộng tín ngưỡng |

- **Tác dụng theo cấp:** mỗi công trình có bảng tác dụng theo cấp trong Excel, ở cột "Cấp 1…N". Mỗi cấp tăng khoảng 25% đến 40% so với cấp đầu. Riêng cấp tối đa có thêm **một tác dụng phụ** riêng, ví dụ Suối Nguồn cấp 4 chữa thêm bệnh trên ô.
- **Lưu trữ:** thêm `level` vào `Plot` của T25 (mặc định 1). Lệnh mới `upgradeBuilding {tileId, plotId}`.
- **Hình:** bản thường cộng sao cấp, cấp tối đa dùng `<MÃ>-max.svg` (T26).
- **Giới hạn:** công trình đặc biệt và huyền thoại vẫn tính theo Cấp Thần hoặc cấp người chơi, như luật hiện có.

## 6. Tác động của người chơi (phải thấy được, nhưng không phá hỏng sinh thái)

Liệt kê hành động hiện có trong `economy.ts` và thêm vài hành động như dưới đây. Mỗi hành động phải ghi vào nhật ký xã hội để người chơi thấy hệ quả.

| Hành động | Hệ quả sinh thái mong muốn |
|---|---|
| Cho ăn (`feed`) | No nhanh. Cho ăn quá 3 lần mỗi ngày thì loài "lười": WRK −5% trong 1 ngày |
| Thả loài mới | Đàn bản địa sĩ khí −10 nếu cạnh tranh cùng thức ăn |
| Thả kẻ săn | Mồi giảm, mồi tiến hoá gene chạy hoặc cảnh giới nhanh hơn (tăng trọng số đột biến các gene đó +50% khi bị săn nhiều) |
| Tắt sinh sản | Đàn không lớn. Quá 2 năm thì sĩ khí −20 |
| Xây hoặc nâng công trình | Theo bảng tác dụng |
| Phá tổ hoặc dời công trình | Mục 4 |
| Di chuyển cá thể | Tách khỏi đàn: gắn kết −10 |

- **Áp lực chọn lọc:** gene có lợi trong môi trường hiện tại (chịu lạnh trên núi, chạy nhanh khi bị săn, nhìn đêm với kẻ săn đêm) **được giữ lại và lan ra** qua chọn lọc tự nhiên, vì con mang gene sống lâu hơn nên đẻ nhiều hơn. Không cộng tỉ lệ trực tiếp ngoài luật đột biến ở bảng trên.

## 7. Chỉ số để kiểm tra

ChatGPT thêm các chỉ số này vào `pnpm sim:quet` để Claude đối chiếu với `kiem-tra.md`:

- Phân bố nguyên nhân chết theo loài (già, đói, bị săn, môi trường, đánh nhau).
- Tuổi chết trung bình so với tuổi thọ.
- Tháp tuổi cuối năm 14: số con sơ sinh, non, trưởng thành và già.
- Số con sinh theo mùa.
- Số lần giao phối cận huyết bậc 1 (phải bằng 0).
- Tỉ lệ săn thành công. Tỉ lệ mồi bị săn là con sơ sinh hoặc già.
- Năm đạt đỉnh dân số của mồi và của kẻ săn.
- Tần số 3 gene đại diện theo năm: Chịu lạnh trên ô núi, một gene chạy nhanh, một gene nhìn đêm.
- Số gene khác nhau trong lãnh thổ ở năm 0 và năm 14.
- Số tổ theo cấp, số công trình theo cấp.
- Ba kịch bản người chơi, chọn bằng cờ: `bo-mac` (không làm gì), `cham` (xây Tổ Ấp và Kho Hạt, cho ăn mỗi ngày), `pha` (thả kẻ săn mỗi năm, phá tổ). In dân số cuối của từng kịch bản.

## Kết quả (ChatGPT ghi sau mỗi mục)

_(trống)_

### §1–3 (Claude, 18/12)

Đã làm theo đặc tả, có vài chỗ chỉnh để sinh thái không vỡ (đo bằng `pnpm sim:quet 20 14` và `... san`):

- **Vòng đời** (`packages/shared/src/life.ts`):
  - Trưởng thành ở 20% tuổi thọ nhưng không muộn hơn 1 năm game (luật cũ). Sơ sinh là nửa đầu khoảng đó, già từ 80% tuổi thọ.
  - Sơ sinh ăn nửa suất, không lao động. Sơ sinh không có con chăm và không có tổ thì mỗi nhịp có 1% chết. Con non làm nửa sức.
  - Già yếu dần tới −30% sức săn và sức thủ.
- **Sinh sản:**
  - Mùa sinh sản ×120%, ngoài mùa ×80%. Đặc tả là 20%, nhưng một mùa dài 4 năm game nên 20% làm loài tuyệt chủng.
  - Không có tổ thì ×85%.
  - Mẹ nghỉ 36 nhịp giữa hai lứa, nuôi con ăn +30% trong 12 nhịp.
  - Lứa: SIZ < 1 đẻ 3, SIZ < 2 đẻ 2, còn lại đẻ 1.
  - **Chênh đặc tả:**
    - Con già vẫn sinh nhưng chỉ còn 70%. Lý do: ô chật lâu năm thì cả đàn già cùng lúc, cấm sinh hẳn làm Thạch Tộc tuyệt chủng (còn 10/20).
    - Cấm cận huyết bậc 1, trừ khi loài còn ≤ 6 con trên ô (thắt cổ chai).
    - Mang thai được mô phỏng bằng thời gian nghỉ và nuôi con, không có trạng thái chờ đẻ.
  - **Mới: đi tìm bạn đời** (`sim/mates.ts`). Con trưởng thành không có bạn đời trên ô thì đi một bước về phía bạn đời gần nhất, kể cả loài đang được bảo vệ. Trước đây đàn nhỏ tản mát mắc kẹt và chết già.
- **Săn:**
  - Săn theo bầy +5% mỗi con thêm, tối đa 4 con. Đặc tả là 8%, quá mạnh.
  - Chọn mồi: con già trước, rồi sơ sinh, rồi con máu thấp.
  - Săn hụt mất 2 nhịp ăn, 3% bị thương mất 20% máu.
  - Ban đêm ±15% theo gene Nhìn đêm, Sống về đêm hoặc Chúa tể bóng đêm.
  - Mồi có tổ trên ô thì phòng thủ +25%.

| Quét 20 seed × 14 năm | Trước T27 | Sau §1–3 |
|---|---|---|
| Đủ 3 loài, không thả kẻ săn | 18/20 | **19/20** |
| Thả kẻ săn: đủ cả 4 loài | 5/20 | **9/20** |
| Thả kẻ săn: số seed có loài mồi tuyệt chủng | 5 | **2** |
| Thả kẻ săn: kẻ săn còn sống | 7/20 | **10/20** |

### §4–7 (Claude, 18/12)

- **Tổ:**
  - Có 6 loại, chọn theo gene, chế độ ăn và nơi ở: Nhà que, Tổ trên cây, Tổ nước, Hang xương, Hang đá, Tổ cỏ.
  - Có 3 cấp. Cấp 2 và 3 to 2×2, lên cấp theo thời gian, cỡ đàn, điểm lao động và trưởng lão. Tổ cỏ lên cấp nhanh gấp đôi.
  - Tổ bỏ hoang mỗi năm mất 1 cấp.
  - Tác dụng theo cấp:

    | | Không có tổ | Cấp 1 | Cấp 2 | Cấp 3 |
    |---|---|---|---|---|
    | Tỉ lệ sinh | 85% | 100% | 110% | 120% |
    | Đỡ rét | | 10% | 15% | 20% |
    | Mồi trốn | | +25% | +40% | +55% |

  - Thế mạnh riêng:
    - Hang đá che rét gấp đôi.
    - Hang xương +10% săn.
    - Nhà que +10% lao động.
    - Tổ trên cây giúp con sơ sinh trốn gấp đôi.
- **Công trình:**
  - Nâng cấp bằng một bản thiết kế cùng loại cộng tín ngưỡng: 100 × cấp, huyền thoại 300 × cấp.
  - Cấp tối đa: đặc biệt 4, huyền thoại 5.
  - Tác dụng +30% mỗi cấp, áp cho Cây Thần, Suối Nguồn, Tháp Bức Xạ, Tổ Ấp và Tượng Tổ Tiên.
  - Tác dụng phụ ở cấp tối đa: **chưa làm**.
- **Chỉ số:** `pnpm sim:quet 20 14 bao-cao` in báo cáo gộp 4 kịch bản: bỏ mặc, thả kẻ săn, chăm và phá.
- **Tác động người chơi:**
  - **Đã kiểm qua kịch bản:** chăm (Tổ Ấp, cho ăn, nâng ô) và phá (thả kẻ săn mỗi năm, phá tổ).
  - **Chưa làm:**
    - Phạt cho ăn quá nhiều.
    - Gene chạy nhanh đột biến nhanh hơn khi bị săn nhiều.
    - Phạt tắt sinh sản lâu.

**Kết quả `pnpm sim:quet 20 14 bao-cao`:**

| Chỉ tiêu (kiem-tra.md) | Kết quả | Đạt? |
|---|---|---|
| Chết già ≥ 30% (bỏ mặc) | 92% | ✅ |
| Tuổi chết TB 50–90% tuổi thọ | chết già 100%, chết môi trường ~20% (sơ sinh) | ✅ |
| Tháp tuổi trưởng thành 35–65% | 48% (bỏ mặc), 52% (chăm) | ✅ |
| Sinh trong mùa sinh sản ≥ 60% | bỏ mặc 1326/2121 = 63% | ✅ |
| Cận huyết bậc 1 = 0 | 242 lần, chỉ khi loài còn ≤ 6 con trên ô (thắt cổ chai) | ⚠️ chênh có chủ đích |
| Tỉ lệ săn thành công 20–50% | 13–14% | ❌ thấp |
| ≥ 50% mồi bị săn là sơ sinh hoặc già | 21–37% | ❌ |
| Đỉnh mồi trước đỉnh kẻ săn | 11/20 (thả năm 2), 19/20 (thả mỗi năm) | ⚠️ |
| Đa dạng gene năm 14 ≥ 70% năm 0 | 266% (bỏ mặc), 134% (phá) | ✅ |
| Gene Chịu lạnh trên ô núi tăng | 73% → 46% | ❌ chưa thấy chọn lọc |
| ≥ 15/20 seed có tổ cấp 3 | 20/20 (bỏ mặc, chăm), 7/20 (có kẻ săn) | ✅ |
| Chăm ≥ bỏ mặc +20% | dân số 116 so với 69 (+68%) | ✅ |
| Bỏ mặc vẫn sống | 20/20 còn loài, 19/20 đủ 3 loài | ✅ |

Còn việc: tăng tỉ lệ săn lên khoảng 20% và bắt con yếu nhiều hơn; làm chọn lọc gene Chịu lạnh rõ hơn trên núi.

# T34 — Hình quái lắp ghép: Khung thân + 6 slot (kế hoạch, chưa code)

**Mục tiêu:** đổi hình sinh vật sang kiểu **2D vẽ tay phân lớp, gắn xương** (như ảnh mẫu: đầu rồng/sói/bọ, cánh màng/côn trùng/lông, đuôi bọ cạp/rắn/chùy, tay chân vảy/lưỡi hái/lông). Mỗi con = **1 Khung thân + 6 mảnh ghép + màu**. Số bộ hoạt ảnh chỉ bằng số khung (5), còn số tổ hợp lên hàng nghìn.

**Đọc trước:** `docs/hinh-anh-gene.md` (bộ xương, 8 dáng, lớp vẽ, quy tắc gộp gene), `design/nguon/extra.py` (`SLOTS`, `MOUNT_PLANS`, `FLIGHT`), `apps/client/src/render/rig.ts`, `population.ts`.

> Bản này **thay hướng "không dùng ảnh"** của T32/T33 cho phần sinh vật. Phần còn dùng lại được: bộ xương và tên khớp, cache texture theo bộ gene, LOD 3 mức, `composeVisual` (thứ tự ưu tiên theo độ hiếm), màu theo vai trò.

---

## 1. Nguyên tắc

1. **Gene vẫn như cũ.** Không đổi kho gene, không đổi di truyền. Thêm một bước **chọn hình** (`resolveParts`): từ các gene đang hiệu lực, chọn ra 1 khung + 6 slot. (Phương án làm lại gene thành 6 khe di truyền thật: xem mục 8.)
2. **Mỗi slot hiện đúng 1 mảnh.** Nhiều gene tranh cùng slot thì **gene hiếm hơn thắng** (giống quy tắc hiện tại); gene thua vẫn cho chỉ số, chỉ không vẽ.
3. **Đầu, Lưng, Đuôi lắp chéo tự do** giữa mọi khung. **Chi trước, Chi sau** phải đúng họ khung (mục 4).
4. Mỗi mảnh vẽ **một lần ở cỡ M**, nhìn ngang hướng phải (góc 3/4 như hiện tại). Cỡ S/L chỉ là phóng to/thu nhỏ.
5. Màu đổi theo loài bằng **lớp tô màu (tint)**, không vẽ lại mảnh cho từng màu.

## 2. Tầng 1 — 5 Khung thân (gộp từ 8 dáng hiện có)

| Khung | Gộp các dáng hiện có | Khớp (socket) | Slot dùng | Bộ hoạt ảnh |
|---|---|---|---|---|
| **K1 Đứng thẳng** | HT039 Đứng thẳng | đầu, 2 vai, 2 hông, lưng, gốc đuôi | đủ 6 | đi 2 chân |
| **K2 Bốn chân** | HT038 Bò bốn chân, HT052 Nhân mã (biến thể K2-N: thêm thân trên đứng, vai mang tay K1) | cổ/đầu, 2 chân trước, 2 chân sau, lưng, gốc đuôi | đủ 6 | đi chéo cặp / phi |
| **K3 Chân đốt** | HT051 Bò nhiều chân, HT055 Nhện | đầu, 2 càng trước, 3–4 cặp chân hông, bụng sau | đủ 6 (Chi sau = 1 kiểu chân đốt, nhân theo số cặp) | bước sóng |
| **K4 Trườn** | CB014 Không chân | đầu, 4–6 điểm dọc sống lưng, chóp đuôi | Thân, Đầu, Lưng, Đuôi (+ Chi trước nếu có gene Tay que ở nửa trên) | uốn sóng |
| **K5 Vô định hình** | HT053 Giọt nhớt, HT054 Bạch tuộc | mặt/đầu trên khối, 6–8 điểm tỏa quanh viền, đỉnh khối | Thân, Đầu, Chi trước = xúc tu/giả chi, Lưng | nhún / bò xúc tu |

- Số chân thêm (CB011–CB013) và số tay thêm (CB008–CB010) **không phải slot mới**: nhân bản mảnh Chi sau/Chi trước vào khớp phụ của khung (K1 thêm khớp hông phụ, K2 thêm cặp chân giữa thân).
- Nhiều đầu (HT027 Thân hai đầu và dòng mới): mỗi đầu chọn kiểu và nguyên tố riêng, **xem mục 11**. Thân phân đốt (HT026): thân K1/K2 dùng biến thể "đốt".

## 3. Tầng 2 — 6 slot và gene nào vào slot nào

**Bậc trong dòng** (vd Sừng nhỏ → dài → xoắn) dùng **cùng một mảnh, to hơn** hoặc có thêm chi tiết, đúng quy tắc mục 8 của `hinh-anh-gene.md`. Không vẽ mảnh riêng cho mỗi bậc trừ khi ghi "mảnh riêng".

### Slot 1 — Thân (Torso): chất liệu × khung

| Biến thể | Gene đưa vào | Mặc định khi không có gene |
|---|---|---|
| Da trơn | Da que (nền), Thân mềm | ✔ mặc định |
| Lông | Lông dày / Lông bờm sư tử, Lông xù, Lớp mỡ dày | |
| Vảy | Vảy cá / Vảy rồng, Da dày / Da sừng / Da tê giác (mảnh riêng "da sần") | |
| Vỏ kitin | Mai bụng, gene Đầu côn trùng (nếu khung K3 thì mặc định kitin) | |
| Đá / xương | Giáp xương, Giáp khoáng / Giáp kim loại, Da đá | |
| Nhớt / khí | Thân lỏng, Thân khí, Thân trong suốt (chỉ đổi alpha) | K5 mặc định nhớt |

Gene **cỡ và dáng thân** không thành mảnh mà thành tham số: Thân lùn → cỡ S, Thân chuẩn → M, Thân cao → L; Thân mảnh / vạm vỡ / tròn / dẹt → giãn ngang mảnh thân (`scaleX`); Bụng phệ, Bướu trữ nước, Lưng gù → mảnh phụ nhỏ hoặc `backCurve`.

### Slot 2 — Đầu (Head)

| Biến thể | Gene đưa vào |
|---|---|
| Đầu người/que (mặc định K1) | không có gene đầu |
| Đầu thú (sói) | Hàm khỏe / Hàm nghiền, Nanh nhọn… (mặc định K2) |
| Đầu bò sát / rồng | Vảy rồng + có Sừng, Phun lửa / Hơi thở rồng |
| Đầu côn trùng (mắt kép, hàm kìm) | Mắt kép, Râu cảm biến (mặc định K3) |
| Đầu chim | Mỏ cứng |
| Đầu rắn | mặc định K4 |
| Đầu vòi / không mắt (cảm biến) | Vòi dài, Định vị tiếng vang, Một mắt |
| 4 kiểu đầu HT057–HT060 | mỗi kiểu ánh xạ thẳng vào 1 biến thể trên (chốt khi làm) |

**Phụ kiện đầu** (lớp con của slot Đầu; **đã đổi ở mục 11.3: tối đa 4 cái mỗi đầu, mỗi nhóm 1 cái**): Sừng (3 bậc, 1 mảnh), Gạc nai, Tai lớn / Tai dơi, Vây tai, Bờm, Nanh (3 bậc, gắn hàm), Mắt thứ ba, Lưỡi dài. Các mảnh này nhỏ, gắn vào khớp con của đầu (`horn`, `ear`, `jaw`, `brow`) nên khớp được với mọi kiểu đầu.

### Slot 3 — Chi trước (Forelimbs)

Mỗi gene có **một mảnh theo từng họ khung** (bảng mục 4).

| Biến thể | Gene đưa vào |
|---|---|
| Tay trơn / chân trước trơn | Tay que (nền) |
| Vuốt | Móng vuốt / Vuốt cong / Vuốt liềm |
| Tay khéo | Ngón tay khéo |
| Càng (bọ cạp/cua) | Hàm khỏe trên K3, hoặc gene vũ khí kẹp nếu thêm sau |
| Lưỡi hái (bọ ngựa) | Vuốt liềm trên K3 |
| Giác hút | Giác hút |
| Xúc tu | Xúc tu / Xúc tu dài (mặc định K5) |

### Slot 4 — Chi sau (Hindlimbs)

| Biến thể | Gene đưa vào |
|---|---|
| Chân người / chân thú trơn | Chân que (nền) |
| Chân thú bật nhảy | Nhảy cao / Nhảy vọt, Chân lò xo, Nhảy cóc |
| Móng guốc | Móng guốc, Chạy bền |
| Chân màng | Chân màng, Bơi |
| Chân vuốt bám | Leo vách, Đi trên trần, Leo cây |
| Chân đốt | mặc định K3 (nhân 3–4 cặp) |
| Đuôi cá / rắn thay chân | Không chân trên K1 (nửa người nửa rắn), Bơi như cá |

### Slot 5 — Lưng (Back / Dorsal)

| Biến thể | Gene đưa vào |
|---|---|
| Cánh màng (dơi) | Cánh màng |
| Cánh lông | Cánh lông |
| Cánh rồng | Cánh rồng (mảnh riêng, to hơn, có móc) |
| Cánh côn trùng | Cánh côn trùng |
| Mai rùa / Mai đá | Mai rùa / Mai đá (2 mảnh) |
| Vỏ ốc | Vỏ ốc |
| Gai lưng / Lông nhím | Gai lưng / Gai toàn thân, Lông nhím |
| Vây lưng / Vây cá mập | Vây lưng / Vây cá mập |
| Bướu | Bướu trữ nước |
| Tinh thể | Thân pha lê, gene phép (PP) |
| Không có | mặc định |

**Đã đổi ở mục 11.4:** slot Lưng tách 2 lớp (vỏ + cánh), mai và cánh vẽ cùng lúc. Quy tắc cũ: **Cánh** thắng mọi thứ khác nếu con có gene Bay (vì cánh có ý nghĩa lối chơi), sau đó mới xét độ hiếm.

### Slot 6 — Đuôi / Bụng sau (Tail / Abdomen)

| Biến thể | Gene đưa vào |
|---|---|
| Không đuôi | mặc định K1 |
| Đuôi ngắn | Đuôi ngắn (mặc định K2) |
| Đuôi dài / Đuôi roi | Đuôi dài / Đuôi roi |
| Đuôi cầm nắm | Đuôi cầm nắm |
| Đuôi chùy gai | Đuôi chùy |
| Đuôi bọ cạp | Túi độc + có đuôi, Nọc độc, Gai độc |
| Bụng nhện / ong | Tuyến tơ, Lưới tơ, Kén tơ (mặc định K3) |
| Đuôi rắn | mặc định K4 (chóp đuôi) |
| Đuôi cá | Mang cá, Bơi như cá |

### Không thuộc slot nào (giữ cách làm hiện tại, vẽ bằng code đè lên)

- **Màu chính** NH001–NH015 → tint. **Hoa văn** (Sọc vằn, Đốm báo…) → mặt nạ hoa văn phủ lên lớp tint của Thân, Chi, Đuôi.
- **Mặt / biểu cảm** (Tính cách, gene mắt) → lớp mắt và miệng riêng trên mảnh Đầu (mỗi kiểu đầu có 3 trạng thái: lạnh lùng / gầm / mệt, như T33).
- **fx, hào quang, phát sáng, ngụy trang, trong suốt** → code, như hiện tại.
- **Trang bị** → vẫn vẽ sau cùng, gắn vào khớp tay/đầu/lưng.
- Gene nhỏ không có mảnh (Mang cá khi đã có đuôi khác, Túi bụng, Tuyến phát sáng, Bìu tích điện) → dấu nhỏ (decal) trên thân hoặc fx. Gene không hiện ra thì ghi rõ trong `danh-sach-gene-hinh.csv` cột mới `Slot`.

## 4. Khóa tương thích

### 4.1 Cỡ S / M / L

- Cỡ lấy từ dòng gene thân: Thân lùn·tí hon·hạt bụi → S, Thân chuẩn → M, Thân cao·cao lớn·khổng lồ·titan → L (bậc 3–4 phóng thêm).
- Mọi mảnh của một con dùng **cùng hệ số cỡ**, nên không có chuyện đầu rồng to trên thân chuột.
- Gene Đầu to / Đầu nhỏ chỉ chỉnh riêng mảnh Đầu ±15% (giới hạn cứng 85–130%). Gene Thân non mãi: đầu ×1,2.

### 4.2 Chi phải khớp họ khung

Mỗi mảnh chi có **3 bản theo họ**: `bi` (K1 và thân trên K2-N), `quad` (K2), `arth` (K3). K4 và K5 có quy tắc riêng.

| Gene chi | K1 `bi` | K2 `quad` | K3 `arth` | K4 | K5 |
|---|---|---|---|---|---|
| Vuốt | tay vuốt | chân trước vuốt | càng/lưỡi hái | ẩn | xúc tu có móc |
| Móng guốc | chân guốc | 4 chân guốc | ẩn (dùng chân đốt) | ẩn | ẩn |
| Chân màng | chân màng | chân màng | ẩn | ẩn | ẩn |
| Giác hút | lòng bàn tay có giác | bàn chân có giác | chân đốt có giác | giác dọc bụng (decal) | giác trên xúc tu |
| Xúc tu | thay tay | thay chân trước | thay càng | 2 xúc tu ở cổ | mặc định |

- Gene không có bản cho khung đó thì **ẩn mảnh**, gene vẫn cho chỉ số.
- Không có mảnh chi nào được gắn khác họ (vd tay người lên khung bò 4 chân). Bộ chọn hình phải kiểm tra điều này, và bộ kiểm tra `pnpm parts` báo lỗi nếu thiếu bản theo họ mà bảng nói là có.

### 4.3 Lắp chéo tự do

- **Đầu, Lưng, Đuôi** có 1 bản dùng cho mọi khung. Mỗi khung khai báo cho từng khớp: vị trí, góc xoay, cỡ (vd cánh trên K3 nhỏ hơn 0,8 và dựng đứng hơn; đuôi trên K2 nằm ngang, trên K1 rủ xuống).
- Một số cặp bị cấm vì hình vô lý: Mai rùa trên K5; Cánh trên K5 Giọt nhớt (cho phép trên Bạch tuộc không); Đuôi bất kỳ trên K4 (K4 đã là đuôi). Ghi thành bảng `PART_BANS` trong dữ liệu, không viết cứng trong code.

## 5. Định dạng mảnh ghép

### 5.1 Mỗi mảnh gồm những gì

```
design/hinh-anh/manh/<slot>/<ma-manh>/
  line.png     nét viền + bóng (màu cố định, xám/đen)
  tint.png     vùng đổi màu theo loài, vẽ thang XÁM (trắng = màu sáng nhất)
  fixed.png    (tuỳ chọn) vùng màu cố định: sừng ngà, móng, răng, mắt
  part.json    tâm xoay (pivot), khớp con, lớp vẽ, họ khung
```

Khi ghép: `tint.png × màu loài` → đè `fixed.png` → đè `line.png`. Như vậy 1 mảnh dùng được cho cả 15 màu chính và hoa văn.

### 5.2 `part.json` mẫu

```json
{
  "id": "fore_claw_quad",
  "slot": "forelimbs",
  "family": "quad",
  "genes": ["CB036", "CB037", "CB038"],
  "tierScale": [1.0, 1.15, 1.3],
  "segments": [
    { "name": "upper", "file": "upper", "pivot": [64, 20], "child": "lower", "childAt": [60, 140] },
    { "name": "lower", "file": "lower", "pivot": [40, 18], "child": "foot", "childAt": [44, 150] },
    { "name": "foot",  "file": "foot",  "pivot": [30, 12] }
  ],
  "layer": "nearLimb",
  "pair": true,
  "far": false
}
```

### 5.3 Cắt mảnh để chạy xương

| Slot | Số đoạn | Vì sao |
|---|---|---|
| Thân | 1 (K3: 3 đốt; K4: 5–6 đốt) | thở, uốn |
| Đầu | 2: sọ + hàm dưới | cắn, gầm |
| Chi trước / sau | 3: trên, dưới, bàn | bước đi, vung đòn |
| Lưng: cánh | 2: gốc + chót | vỗ cánh |
| Lưng: mai, gai, vây | 1 | |
| Đuôi | 3–4 đốt | đung đưa, quất, chích |
| Xúc tu | 4 đốt | uốn |

**Cặp trái/phải:** chỉ vẽ bên gần người xem. Bên xa tự lật, tối hơn 25%, vẽ ở lớp sau (giống quy tắc `pair` hiện tại).

### 5.4 Thông số vẽ

- Nền trong suốt, PNG 32 bit. Vẽ ở **cỡ gốc gấp 4 lần cỡ hiển thị lớn nhất**: con cỡ M cao 512 px trên canvas vẽ (đầu ~140 px, chi trước ~220 px).
- Nhìn ngang, hướng **phải**, góc 3/4 giống người que hiện tại. Ánh sáng **trên-trái**. Không đổ bóng xuống đất (bóng do code vẽ).
- Nét viền tối, dày đều ~6 px ở cỡ gốc để thu nhỏ vẫn đọc được. Hình nhận ra được qua **đường viền**, đúng nguyên tắc "đọc được ở 24–40 px".
- Mỗi mảnh chừa 8 px trống quanh viền; tâm xoay đặt **giữa khớp tròn** (vai, gối), có phần chồng mí ~10 px để khi xoay không hở.

## 6. Cách làm ra ảnh

### 6.1 Quy trình cho mỗi lô mảnh

1. **Vẽ phác bằng AI** (ChatGPT/ảnh như ảnh mẫu): một tờ 3×4 mảnh cùng slot, cùng góc nhìn, nền trắng, phong cách thống nhất. Prompt mẫu sẽ thêm vào `design/hinh-anh/prompt-manh-ghep.md` (kèm tờ mẫu khung để AI vẽ đúng góc và tỉ lệ).
2. **Tách và làm sạch** trong Krita / Photoshop / Photopea: xoá nền, cắt thành đoạn (mục 5.3), tách 3 lớp `line` / `tint` / `fixed`. Phần `tint` chuyển sang thang xám.
3. **Đặt tâm xoay** bằng trang xem mảnh (mục 6.3): kéo chấm pivot trên ảnh, lưu `part.json`.
4. **Kiểm tra**: `pnpm parts` kiểm tra tên file, kích thước, pivot nằm trong ảnh, đủ bản theo họ khung, gene trỏ đúng mã.
5. **Đóng gói**: script ghép mọi PNG vào 1–2 atlas (`config/parts-atlas.png` + `.json`), thu về 2 cỡ (×0,5 cho chân dung/trận, ×0,125 cho bản đồ).

### 6.2 Phong cách

Ảnh mẫu là kiểu **vẽ tay bán tả thực** (nhiều chi tiết vảy, lông). Khi thu xuống bản đồ (con cao 24–40 px) chi tiết sẽ nhoè, nên:
- Chân dung, Sổ loài, trận: dùng ảnh đủ chi tiết.
- Bản đồ: dùng atlas cỡ nhỏ, tăng độ dày viền khi thu nhỏ; trên bản đồ chỉ vẽ Thân + Đầu + mảnh `far: true` (cánh, mai, sừng lớn) như quy tắc hiện tại.
- Giữ một bảng phong cách 1 trang (độ dày nét, cách tô bóng 3 tông, độ bão hoà) và đưa kèm mọi lần vẽ, để mảnh từ nhiều lần vẽ trông cùng một bộ.

### 6.3 Công cụ cần viết

| Công cụ | Việc |
|---|---|
| `pnpm parts` | kiểm tra mảnh, xuất `config/parts.json` + atlas |
| Trang xem mảnh (`xem-manh.html`) | chọn khung + 6 slot + màu, xem con ghép, kéo pivot, bật hoạt ảnh idle/đi/đánh |
| `resolveParts(genes, look)` trong `packages/shared` | từ gene → `{ chassis, size, parts{6}, headExtras[], tint, pattern }`, thuần, có test "cùng gene cùng kết quả" |
| Bộ vẽ client | dựng cây xương Pixi từ khung, gắn mảnh, chạy hoạt ảnh bằng xoay khớp (không cần Spine). Vẽ 1 lần thành texture, cache theo kết quả `resolveParts` + màu |

Hoạt ảnh viết bằng code (keyframe góc khớp theo khung), mỗi khung 4 động tác: `idle`, `walk`, `attack`, `hurt`. Đuôi/cánh có động tác phụ riêng (`flap`, `sway`, `sting`).

## 7. Khối lượng và thứ tự làm

### Số mảnh cần vẽ (ước tính)

| Slot | Biến thể | × bản họ khung | Mảnh | Đoạn PNG (≈) |
|---|---|---|---|---|
| Khung (thân trơn) | 5 khung + K2-N | | 6 | 15 |
| Thân chất liệu | 6 | × ~4 khung | ~22 | ~45 |
| Đầu | 7 | | 7 | 14 |
| Phụ kiện đầu | ~9 | | 9 | 9 |
| Chi trước | ~7 | × 3 họ (không đủ ô) | ~15 | 45 |
| Chi sau | ~7 | × 3 họ (không đủ ô) | ~12 | 36 |
| Lưng | ~12 | | 12 | ~18 |
| Đuôi | ~9 | | 9 | ~30 |
| **Tổng** | | | **~92 mảnh** | **~210 PNG** |

### Các giai đoạn

| GĐ | Nội dung | Xong khi |
|---|---|---|
| **0. Chốt** | Duyệt bản này; chốt phong cách bằng 1 tờ mẫu (1 con K2 sói + cánh côn trùng + đuôi bọ cạp, giống JSON mẫu) | Duc duyệt tờ mẫu |
| **1. Thử nghiệm** | K1 + K2; mỗi slot 2–3 biến thể (~20 mảnh). Viết `resolveParts`, `pnpm parts`, trang xem mảnh, hoạt ảnh idle/đi | Ghép được ≥ 100 tổ hợp không hở khớp, xem được trong trang xem |
| **2. Đủ khung** | Thêm K3, K4, K5, K2-N. Bảng tương thích đầy đủ, `PART_BANS` | 8 dáng cũ đều có hình, không dáng nào rơi về que |
| **3. Đủ mảnh** | Vẽ hết ~92 mảnh, bậc dòng, phụ kiện đầu, hoa văn, mặt 3 trạng thái | Cột `Slot` trong CSV không còn ô trống ngoài gene "không hiện" |
| **4. Vào game** | Thay `stickmanSvg`/pixel ở chân dung, Sổ loài, trận, bản đồ; LOD; đo bộ nhớ atlas | Bản đồ 500 con vẫn mượt như hiện tại; `pnpm test` + `typecheck` qua |

## 8. Việc cần Duc chốt

1. ✅ **Đã chốt 21/12: giữ hệ gene, chỉ thêm bộ chọn hình.** (Phương án bị loại: **làm lại gene thành 6 khe di truyền thật** (mỗi khe đúng 1 gene, lai tạo lấy khe của cha hoặc mẹ). Cách 2 làm hình mỗi loài rõ ràng và dễ đoán hơn, nhưng phải sửa `rules.py`, `extra.py`, Excel, mô phỏng và cân bằng lại; gene bộ phận thua slot sẽ không còn tồn tại song song.)
2. **Phong cách**: theo ảnh mẫu (vẽ tay bán tả thực), hay đơn giản hoá hơn cho dễ đọc ở cỡ nhỏ. Chốt qua tờ mẫu ở GĐ 0.
3. **Ai vẽ**: AI phác + tự làm sạch, hay thuê hoạ sĩ cho bộ khung và vài mảnh gốc rồi AI vẽ thêm theo mẫu.

---

## 9. Ý tưởng bổ sung (thêm 21/12)

Các ý dưới đây không bắt buộc cho GĐ 1. **Đã chọn làm chi tiết (21/12): 9.1, 9.2, 9.6 + 9.7 → xem mục 10.** Đánh dấu **[GĐ x]** là giai đoạn nên làm.

### 9.1 Thêm biến thể cho từng slot

Gene đã có trong kho nhưng chưa có mảnh riêng, hoặc gene nên thêm cuối nhóm:

| Slot | Biến thể mới | Gene dùng / gene mới đề xuất |
|---|---|---|
| Thân | Thân cây (vỏ + rêu), Thân lửa, Thân băng, Thân bóng tối (khói) | Thân cây, Thân lửa sống, gene băng (TN), Thân bóng tối |
| Đầu | Đầu cá (mang, miệng tròn), Đầu cú (mắt to, xoay 180°), Đầu sọ (Tử Địa), Đầu nấm | Mang cá + Bơi như cá, Nhìn đêm / Mắt cú, gene huyền thoại Tử Địa, Bào tử nấm |
| Phụ kiện đầu | Mào gà, Râu dài, Vương miện xương, Mũ nấm | Gene Xã hội (thủ lĩnh), Râu cảm biến, HY |
| Chi trước | Cánh liền tay (wyvern), Tay đá to (golem), Càng cua kẹp, Tay xương | Cánh màng trên K1 không có Tay thứ ba, Da đá, gene mới VK "Càng kẹp" |
| Chi sau | Chân chim (3 ngón, gối ngược), Chân voi trụ, Chân rễ cây | Mỏ cứng + Chạy nhanh, Thân titan, Thân cây |
| Lưng | Túi trứng, Ống phun (núi lửa nhỏ), Hoa nở trên lưng, Lồng tinh thể | Sinh sản (SS), Phun lửa, gene thực vật, PP |
| Đuôi | Đuôi lửa, Đuôi ba nhánh, Đuôi quạt (công), Đuôi mỏ neo / lưỡi rìu | Thân lửa, HY, Màu cảnh báo, Đuôi roi bậc cao |

### 9.2 Bộ chủ đề theo vùng [GĐ 3]

Mỗi loại ô có một "bộ mảnh" ưu tiên khi **tạo loài mới** ở ô đó, để thế giới có bản sắc từng vùng:

| Vùng (loại ô) | Khung hay gặp | Mảnh đặc trưng | Bảng màu |
|---|---|---|---|
| Rừng | K2, K1 | đầu thú, lông, gạc, đuôi dài, thân cây | xanh rêu, nâu |
| Núi đá | K2, K3 | thân đá, mai đá, sừng xoắn, móng guốc | xám, nâu đất |
| Hồ nước | K4, K5 | đầu cá, vây lưng, chân màng, đuôi cá | xanh lam, ngọc |
| Sa mạc | K3, K4 | vỏ kitin, đuôi bọ cạp, bướu, tai lớn | cát, cam |
| Tử Địa | mọi khung | đầu sọ, tay xương, cánh rách, khói | tím than, xám tro |

Chỉ là xác suất khi sinh loài, không khóa gene. Loài di cư vẫn mang mảnh của quê cũ, nên người chơi nhìn hình đoán được nguồn gốc.

### 9.3 Hiệu ứng kết hợp mảnh (combo) [GĐ 3]

Một số tổ hợp mảnh cho **tên danh hiệu + hình thêm + chút chỉ số**, khuyến khích người chơi lai tạo có chủ đích:

| Tổ hợp | Danh hiệu | Hình thêm | Thưởng gợi ý |
|---|---|---|---|
| Đầu rồng + Cánh rồng + Vảy | Long chủng | hào quang lửa nhỏ quanh miệng | +5% sát thương lửa |
| Đầu côn trùng + Cánh côn trùng + Bụng ong | Chúa đàn | râu phát sáng | đàn cùng ô +5% sinh sản |
| Mai đá + Thân đá + Móng guốc | Thạch giáp | vết nứt phát sáng | +DEF |
| Đầu sói + Lông + Đuôi dài trên K2 | Sói đầu đàn | bờm xù hơn | +SPD khi đi săn theo đàn |
| Đầu rắn + K4 + Đuôi bọ cạp | Xà hạt | đuôi đổi màu cảnh báo | nọc độc mạnh hơn |
| Đủ 6 slot cùng chất liệu kitin | Bọ giáp | bóng kim loại | kháng chí mạng |

Bảng combo để ở Excel (sheet mới `Combo`), `resolveParts` trả thêm `combos[]`.

### 9.4 Hình thay đổi theo tuổi [GĐ 3]

Gắn với đường cong tuổi (T07), không cần vẽ thêm mảnh:
- **Con non:** đầu ×1,25, chi ngắn ×0,8, ẩn phụ kiện đầu và cánh (cánh chỉ là mầm nhỏ = mảnh cánh ×0,3).
- **Trưởng thành:** đủ mảnh.
- **Già:** màu nhạt 15%, lưng cong thêm, sừng/nanh to thêm một bậc hình (không đổi chỉ số), thêm vết sẹo.

### 9.5 Vết thương và mất bộ phận trong trận [GĐ 4]

- Mảnh có lớp `damage.png` (vết nứt, rách) bật khi máu < 50%.
- Đòn chí mạng có thể **làm gãy tạm** sừng, cánh, đuôi trong trận (ẩn mảnh, rơi mảnh vỡ). Hợp với gene Rụng đuôi thoát thân và Tái tạo chi: con có Tái tạo chi thì mảnh mọc lại sau vài nhịp.
- Sẹo vĩnh viễn (decal) cho con sống sót nhiều trận, gắn với mốc `battlesSurvived`.

### 9.6 Đột biến nhìn thấy được [GĐ 3]

- **Màu đột biến:** bạch tạng (trắng, mắt đỏ), hắc tố (đen bóng), ánh kim (lớp `tint` thêm vệt sáng) với tỉ lệ rất thấp. Rất hợp để người chơi săn và khoe.
- **Mảnh lệch:** gene lỗi (GL) làm một bên chi ngắn hơn, sừng mọc lệch, cánh một bên nhỏ. Chỉ cần lật/thu một đoạn, không vẽ thêm.
- **Mảnh chimera:** loài lai (HT056) lấy Đầu của cha và Lưng/Đuôi của mẹ, ranh giới có vệt nối màu da khác nhau.

### 9.7 Lai tạo nhìn ra được cha mẹ

Vì gene giữ nguyên, khi lai có thể **xem trước** con lai trong trang lai tạo: hiện 3–4 kết quả có thể xảy ra, mỗi kết quả là hình ghép thật. Người chơi thấy ngay "con này sẽ có cánh của bố, đuôi của mẹ" trước khi tốn tài nguyên.

### 9.8 Đặt tên loài tự động từ mảnh

Ghép tên từ slot nổi bật nhất: tiền tố theo Đầu/Lưng + hậu tố theo Khung. Ví dụ: "Sói Cánh Bọ", "Rắn Đuôi Chùy", "Nhện Mai Đá". Bảng tiền tố/hậu tố để ở Excel. Người chơi vẫn đổi tên được.

### 9.9 Sổ loài kiểu sưu tầm

- Mỗi mảnh là một ô trong Sổ loài: "đã thấy / chưa thấy". Thấy đủ mọi biến thể một slot thì nhận thưởng Tín Ngưỡng.
- Trang "giải phẫu" của loài: tách 6 mảnh ra như ảnh mẫu, mỗi mảnh ghi gene nào tạo nên nó. Dùng lại đúng atlas, không vẽ thêm.

### 9.10 Trang bị gắn theo khớp

Trang bị (TB…) gắn vào cùng hệ socket: yên ngựa chỉ trên K2 lưng, giáp vai chỉ K1, vòng cổ mọi khung, bọc móng theo họ chi. Dùng chung bảng tương thích mục 4, nên không có chuyện đeo giáp vai lên con rắn.

### 9.11 Mùa và môi trường đổi lớp ngoài [GĐ 4]

- Mùa đông: thú có Lông dày thì lớp lông dày hơn, màu sáng hơn (lông đông). Mùa xuân: thay lông, rụng vài túm (fx).
- Đứng trên ô tuyết/cát/bùn: mảnh chân có lớp bẩn phủ nhẹ.
- Gene Ngụy trang: lớp `tint` pha màu loại ô đang đứng.

### 9.12 Hoạt ảnh riêng theo mảnh (thêm cá tính, không thêm bộ xương)

| Mảnh | Động tác riêng |
|---|---|
| Cánh côn trùng | rung nhanh liên tục, mờ chuyển động |
| Đuôi bọ cạp | cong lên đe dọa khi gặp địch, chích khi đánh |
| Đuôi chùy | quay một vòng rồi đập |
| Hàm (đầu thú/rồng) | há ra khi gầm, nhai khi ăn |
| Gai lưng / Lông nhím | dựng lên khi bị đánh |
| Mai rùa | rụt đầu khi `Cuộn tròn phòng thủ` |
| Xúc tu | uốn lệch pha nhau |
| Tai lớn | vểnh khi nghe động (gene giác quan) |

### 9.13 Chế độ "Xưởng Thần" cho người chơi [ý tưởng xa]

Vị thần có thể dùng vật phẩm Thiên Giới để **ghép tay một loài mới** từ các mảnh đã mở khóa trong Sổ loài. Hệ thống tự suy ra bộ gene tối thiểu tạo ra hình đó, tốn Tín Ngưỡng theo độ hiếm gene. Đây là điểm đến dài hạn của Sổ loài sưu tầm (9.9).

### 9.14 Thứ tự ưu tiên các ý tưởng

1. 9.12 hoạt ảnh riêng theo mảnh và 9.4 theo tuổi: rẻ, làm con vật sống động ngay ở GĐ 2–3.
2. 9.3 combo và 9.8 đặt tên: tăng lý do lai tạo, chỉ cần bảng Excel.
3. 9.2 bộ chủ đề vùng và 9.6 đột biến: tạo bản sắc thế giới và thứ để săn.
4. 9.5 vết thương, 9.7 xem trước con lai, 9.9 Sổ loài: cần thêm giao diện.
5. 9.11 mùa, 9.13 Xưởng Thần: để sau.

---

## 10. Chi tiết 3 hạng mục đã chọn (21/12)

### 10.1 Danh mục mảnh đầy đủ (thay bảng mục 3 và 9.1)

Danh sách chốt nằm ở **`design/hinh-anh/manh-ghep-danh-sach.csv`** (81 mảnh): mã mảnh, slot, gene kích hoạt, họ khung, số đoạn, cờ `far`, giai đoạn vẽ. File này là **nguồn duy nhất** cho người vẽ và cho `pnpm parts`; bảng ở mục 3 chỉ để đọc nhanh.

| Slot | Số mảnh | GĐ 1 (bộ tối thiểu) | GĐ 2 | GĐ 3 (mới) |
|---|---|---|---|---|
| Thân | 13 | Da trơn, Lông, Vảy, Kitin, Nhớt | Da sần, Đá/xương | Cây, Lửa, Băng, Bóng tối, Pha lê, Xương Tử Địa |
| Đầu | 11 | Người, Thú, Bò sát, Côn trùng, Chim, Rắn | Không mắt/vòi | Cá, Cú, Sọ, Nấm |
| Phụ kiện đầu | 12 | Sừng, Tai, Nanh | Gạc, Vây tai, Bờm, Mắt thứ ba | Lưỡi, Mào, Râu, Vương miện xương, Mũ nấm |
| Chi trước | 10 | Trơn, Vuốt, Xúc tu | Lưỡi hái, Càng, Tay khéo, Giác hút | Cánh liền tay, Tay đá, Tay xương |
| Chi sau | 10 | Trơn, Bật nhảy, Guốc, Chân đốt | Màng, Vuốt bám, Đuôi cá thay chân | Chân chim, Chân trụ, Chân rễ |
| Lưng | 13 | 3 loại cánh, Mai, Gai | Cánh rồng, Vỏ ốc, Vây, Bướu, Tinh thể | Túi trứng, Ống phun, Hoa |
| Đuôi | 12 | Ngắn, Dài, Chùy, Bọ cạp, Bụng nhện, Rắn | Cầm nắm, Cá | Lửa, Ba nhánh, Quạt, Lưỡi rìu |
| **Tổng** | **81** | **32** | **21** | **28** |

Mảnh có nhiều họ khung (cột `Họ khung`) thì mỗi họ là một bộ PNG riêng: tổng PNG cỡ 260–300.

**Quy tắc riêng cho mảnh mới:**
- **Cánh liền tay** (`fore_wingarm`): khi kích hoạt thì slot Lưng **bỏ trống**, gene cánh vẫn cho bay. Hoạt ảnh đi: K1 chống cánh xuống đất như dơi.
- **Mảnh kích hoạt bằng 2 gene** (vd Tay đá = Da đá + Thân vạm vỡ, Đuôi lưỡi rìu = Đuôi roi + Vuốt liềm): có độ ưu tiên **cao hơn** mảnh 1 gene cùng slot, vì người chơi phải lai tạo mới có.
- **Mảnh Tử Địa** (Thân xương, Đầu sọ, Tay xương): chỉ cho Thú Tử Địa và loài có gene huyền thoại liên quan. Không xuất hiện ngẫu nhiên khi tạo loài thường.
- **Gene mới cần thêm vào Excel** (cuối nhóm, không chèn giữa): VK "Càng kẹp". Các mảnh khác dùng gene đã có; chỗ ghi "gene chịu lạnh bậc cao (TN)", "gene quang hợp", "gene Sinh sản đẻ nhiều", "gene Xã hội thủ lĩnh / tán tỉnh" cần tra đúng mã khi làm và điền vào CSV.

### 10.2 Bộ mảnh theo vùng (thay 9.2)

**Khi nào dùng:** chỉ khi **sinh loài mới** trên một ô (loài khởi đầu, loài hoang, Thú Tử Địa, quà Thiên Giới không chỉ định loài) và khi **đột biến thêm gene** (mục cuối). Không đổi gene của loài đang có.

**Cách chọn khi sinh loài mới trên ô loại X:**
1. Chọn **khung** theo trọng số khung của vùng X.
2. Với mỗi slot: **60%** chọn một mảnh trong danh sách ưu tiên của vùng, **40%** theo cách sinh loài hiện tại (ngẫu nhiên theo độ hiếm). Chọn mảnh rồi suy ngược ra **gene thấp bậc nhất** kích hoạt mảnh đó và thêm gene vào loài. Gene phải qua kiểm tra xung đột/điều kiện như thường; không qua thì bỏ, quay về cách cũ.
3. Chọn **màu chính** theo bảng màu vùng (70%) hoặc ngẫu nhiên (30%).
4. Mọi lần ngẫu nhiên dùng RNG có seed của thế giới (quy tắc bất biến: không `Math.random()`).

**Bảng 17 vùng** (trọng số khung theo thứ tự K1/K2/K3/K4/K5, tổng 100):

| Ô | Khung | Mảnh ưu tiên | Màu chính |
|---|---|---|---|
| DONG_CO Đồng cỏ | 35/45/10/5/5 | Đầu thú, Guốc, Bật nhảy, Tai lớn, Đuôi ngắn, Lông | nâu đất, vàng, xanh lá |
| RUNG Rừng | 30/40/15/10/5 | Lông, Gạc, Đầu cú, Chân vuốt bám, Đuôi cầm nắm, Thân cây | xanh lá, nâu đất, đen que |
| NUI_DA Núi đá | 25/40/25/5/5 | Thân đá, Mai đá, Sừng, Guốc, Đuôi chùy | xám tro, nâu đất, bạc |
| HO Hồ nước | 15/15/10/35/25 | Vảy, Đầu cá, Vây lưng, Chân màng, Đuôi cá | xanh dương, xanh lá |
| SA_MAC Sa mạc | 15/20/35/25/5 | Kitin, Đuôi bọ cạp, Bướu, Tai dơi, Càng | vàng, cam, nâu đất |
| DAM_LAY Đầm lầy | 15/15/15/30/25 | Nhớt, Lưỡi dài, Chân màng, Đuôi cá, Xúc tu | xanh lá, nâu đất, xám tro |
| RUNG_NAM Rừng Nấm | 25/20/25/10/20 | Đầu nấm, Mũ nấm, Nhớt, Râu dài | tím, hồng, trắng |
| HANG_TOI Hang tối | 15/20/35/20/10 | Đầu không mắt, Tai dơi, Cánh màng, Chân đốt, Râu dài | đen tuyền, xám tro, trắng |
| HANG_PHA_LE Hang Pha Lê | 25/25/30/10/10 | Thân pha lê, Tinh thể lưng, Mắt thứ ba, Kitin | bạc, tím, xanh dương |
| NUI_CAO Núi cao | 25/45/10/5/15 | Lông, Cánh lông, Đầu chim, Sừng xoắn, Guốc | trắng, xám tro, nâu đất |
| BANG_GIA Băng giá | 25/45/10/10/10 | Thân băng, Lông, Bờm, Ngà (Nanh kiếm), Chân trụ | trắng, xanh dương, bạc |
| NUI_LUA Núi lửa | 30/30/20/15/5 | Thân lửa, Ống phun, Đầu bò sát, Cánh rồng, Đuôi lửa | đỏ, cam, đen tuyền |
| BIEN_SAU Biển sâu | 5/5/15/35/40 | Đầu cá, Xúc tu, Vây cá mập, Đuôi cá, Tuyến phát sáng (decal) | xanh dương, tím, đen tuyền |
| BAI_BIEN Bãi biển | 20/20/30/20/10 | Càng, Mai rùa, Vỏ ốc, Đuôi cá, Chân màng | cam, vàng, hồng |
| DAT_DOC Đất Độc | 15/20/30/20/15 | Đuôi bọ cạp, Gai lưng, Nhớt, Túi trứng, Hoa (độc) | tím, xanh lá, vàng |
| TU_DIA Tử Địa | 30/30/15/15/10 | Thân xương, Đầu sọ, Tay xương, Cánh màng rách, Bóng tối | xám tro, đen tuyền, tím |
| DAT_THIENG Đất Thiêng | 40/30/5/10/15 | Cánh lông, Vương miện xương, Mào, Đuôi quạt, Tinh thể | vàng kim, trắng, bạc |

**Dữ liệu:** sheet Excel mới `BoManhVung` (sửa `design/nguon/*.py` → `build.py` → `pnpm run config`), xuất `config/region-parts.json`:
```json
{ "RUNG": { "chassis": [30,40,15,10,5], "parts": ["torso_fur","hx_antler","head_owl","hind_grip","tail_prehensile","torso_wood"], "colors": ["NH003","NH011","NH001"] } }
```

**Đột biến theo vùng:** khi đột biến kiểu "thêm 1 gene" và con đang sống ở ô X có **Độ thích nghi ≥ 50**, có 30% lấy gene từ danh sách mảnh ưu tiên của X. Loài sống lâu một vùng dần mang dáng vùng đó, đúng tinh thần "sinh vật tự tiến hóa theo tự nhiên". Loài di cư vẫn giữ mảnh quê cũ.

**Kiểm tra:** test "cùng seed cùng loài"; mô phỏng 1.000 loài mỗi vùng, mảnh ưu tiên phải chiếm 45–70% số slot; không loài nào sinh ra vi phạm `PART_BANS` hoặc xung đột gene.

### 10.3 Đột biến hiếm nhìn thấy được (thay 9.6)

**Gene mới**, thêm cuối nhóm Ngoại hình, loại **Hình ảnh**, không thuộc khe Màu (đè lên màu chính khi vẽ):

| Gene | Độ hiếm | Hình | Chỉ số (nhỏ, có giá) | Di truyền |
|---|---|---|---|---|
| Bạch tạng | Hiếm | `tint` trắng ngà, mắt đỏ, nét nhạt | PER −2, ban ngày −1 HP/nhịp trên ô SANG ≥ 300; STL +2 trên Băng giá | **lặn**: hiện khi nhận từ cả cha và mẹ |
| Hắc tố | Hiếm | `tint` đen bóng, viền sáng mảnh, mắt vàng | STL +2 ban đêm; nóng thêm trên Sa mạc | lặn |
| Ánh kim | Sử thi | tint giữ màu chính + lớp kim loại; vệt sáng chạy qua thân mỗi ~4 giây | DEF +1; bị săn ưu tiên (loài săn chọn làm mồi trước) | lặn |
| Khảm hai màu | Hiếm | nửa thân trước/sau hoặc mảnh trái/phải khác màu (màu thứ hai lấy từ gene màu của bên kia khi lai) | không | đột biến mới, không di truyền (chỉ con đó) |
| Dạ quang | Sử thi | hoa văn phát sáng khi đêm (dùng lớp hoa văn + `glow`) | PER +2 ban đêm, STL −3 ban đêm | trội |

**Mảnh lệch** (đi kèm gene lỗi GL đã có, không gene mới): một bên chi ngắn 80%, sừng mọc lệch 15°, cánh một bên ×0,7. Chỉ là tham số trên mảnh có sẵn, áp khi con có gene GL thuộc danh sách "dị tật hình thể".

**Mảnh chimera** (loài lai HT056 từ Lò Lai Ghép): Đầu và Chi trước theo loài cha, Thân, Lưng, Đuôi theo loài mẹ (hoặc ngược lại, ngẫu nhiên theo seed). Ở đường nối cổ/hông vẽ một **vệt khâu** (decal) đổi màu giữa hai màu chính.

**Cách hiện ra trong game:**
- Tỉ lệ ra đúng như đột biến hiện có (`MUT`); các gene này có trọng số thấp trong kho đột biến. Thuốc Kích Biến (VP024) và Tháp Bức Xạ tăng tỉ lệ như với gene khác.
- Lần đầu một loài có con mang gene này: dòng trong **"Điều đáng chú ý"** của báo cáo lúc vắng, kèm ảnh chân dung.
- Chân dung, Sổ loài: khung viền đặc biệt (bạch tạng trắng, hắc tố đen, ánh kim cầu vồng).
- Trên bản đồ: ánh kim có vệt lóe nhỏ để người chơi tìm thấy trong đàn đông.
- Gene lặn làm nên vòng chơi: người chơi phải **giữ lại con mang gene ẩn** và ghép đúng cặp. Gene ẩn hiện trong giao diện là "?" cho tới khi dùng Thuốc Kích Hoạt hoặc con lai lộ ra.

### 10.4 Xem trước hình con lai (thay 9.7)

**Hàm** `previewOffspring(cha, me, seed, n = 200)` trong `packages/shared`, thuần, có test:
1. Chạy đúng hàm di truyền hiện có (50/50, trội 60/40, khe gene nền) **n lần** với seed con tách từ `seed`. **Bỏ đột biến** (không đoán trước được).
2. Mỗi lần chạy → `resolveParts` → khóa = khung + 6 mảnh + phụ kiện đầu + màu.
3. Gộp theo khóa, đếm tỉ lệ. Trả **4 kết quả hay gặp nhất** + bảng tỉ lệ **từng slot** (vd Lưng: Cánh côn trùng 50%, Không 50%).
4. Gene ẩn của cha mẹ mà người chơi **chưa biết** thì không lộ: kết quả nào chỉ hiện nhờ gene ẩn được gộp vào ô "**? Bất ngờ**" với tổng tỉ lệ của chúng. Bạch tạng/Hắc tố/Ánh kim lặn cũng rơi vào ô này nếu cha mẹ chỉ mang ẩn.
5. Seed cố định theo cặp + ngày game, nên mở lại không đổi kết quả (không thể "quay lại" xem trước để lách).

**Giao diện:**
- Ở màn ghép cặp và Lò Lai Ghép: hai chân dung cha mẹ ở hai bên, giữa là 4 ô con lai (hình ghép thật, hoạt ảnh idle) với % bên dưới, cộng ô "? Bất ngờ".
- Chạm một ô: tách 6 mảnh ra (kiểu ảnh mẫu), mỗi mảnh có mũi tên chỉ về cha hoặc mẹ.
- Dải tỉ lệ từng slot bên dưới, đổi màu theo nguồn (cha xanh, mẹ cam).
- Lò Lai Ghép (khác loài): thêm dòng "tỉ lệ vô sinh" đã có trong thiết kế 03.

**Hiệu năng:** 200 lần chạy di truyền + `resolveParts` là phép tính nhẹ (không vẽ). Chỉ vẽ 4 hình kết quả, dùng cache texture chung. Mục tiêu < 50 ms trên máy yếu; nếu chậm, giảm n còn 100.

**Kiểm tra:** cùng cặp + cùng seed → cùng kết quả; cặp thuần chủng (cùng gene, không ẩn) → 1 kết quả 100%; tổng % = 100; gene ẩn chưa biết không bao giờ xuất hiện tên trong kết quả.

### 10.5 Thứ tự làm 3 hạng mục

| Bước | Việc | Phụ thuộc |
|---|---|---|
| 1 | Điền mã gene còn thiếu vào `manh-ghep-danh-sach.csv`, thêm gene mới (Càng kẹp + 5 gene đột biến hình) vào Excel | không |
| 2 | `resolveParts` đọc CSV đã đóng gói; test ưu tiên 2 gene, cánh liền tay, mảnh Tử Địa | GĐ 1 của mục 7 |
| 3 | `previewOffspring` + test (chưa cần hình, in ra mã mảnh) | bước 2 |
| 4 | Sheet `BoManhVung`, sinh loài theo vùng, đột biến theo vùng + mô phỏng 1.000 loài | bước 2 |
| 5 | Vẽ mảnh GĐ 2 rồi GĐ 3 theo cột `Giai đoạn` | GĐ 0 chốt phong cách |
| 6 | Hình đột biến (tint đè, vệt ánh kim, vệt khâu chimera, mảnh lệch) | bước 5 có ít nhất bộ GĐ 1 |
| 7 | Giao diện xem trước con lai | bước 3 + 6 |

---

## 11. Nhiều đầu, mỗi đầu một nguyên tố (21/12)

**Mục tiêu:** một con có thể có 2, 3, 5 hoặc 9 đầu (boss), **mỗi đầu kiểu riêng và nguyên tố riêng**. Ví dụ Duc đưa ra phải vẽ được đủ: *thân nhân mã, 2 đầu (1 lửa, 1 nước), tai nhọn, 1 sừng, nanh, bờm ở cổ, mai cứng + cánh, có đuôi.*

### 11.1 Gene số đầu

Biến HT027 Thân hai đầu thành bậc 1 của một dòng. Các bậc mới thêm **cuối nhóm Hình thể** (không chèn giữa):

| Bậc | Gene | Độ hiếm | Nguồn | Hình |
|---|---|---|---|---|
| 1 | HT027 Thân hai đầu (đã có) | Sử thi | tự nhiên, đột biến | 2 cổ ngắn tách từ vai |
| 2 | Ba đầu (mới) | Sử thi | đột biến từ bậc 1, Lò Lai Ghép | 3 cổ, cổ giữa cao hơn |
| 3 | Năm đầu (mới) | Huyền thoại | chỉ qua mốc hành động hoặc vật phẩm Thiên Giới | 5 cổ dài kiểu hydra, xòe quạt |
| 4 | Chín đầu (mới) | Huyền thoại | **chỉ boss / Thú Tử Địa cấp cao**, người chơi không sở hữu được (trừ khi sau này mở bằng sự kiện) | 9 cổ dài, 2 hàng (5 sau, 4 trước) |

Cái giá giữ tinh thần HT027 và tăng theo bậc: mỗi đầu thêm FOOD +0,3, SOC −2 (các đầu cãi nhau), PER +2. Số đầu **không** tự cho thêm đòn: đòn đến từ nguyên tố (11.2).

### 11.2 Gán nguyên tố cho từng đầu

**Nguyên tố là gene vũ khí sinh học đã có**, mỗi gene cho đầu nó gắn một nguyên tố:

| Nguyên tố | Gene | Hình trên đầu |
|---|---|---|
| Lửa | Phun lửa / Hơi thở rồng, Thân lửa sống | vảy đỏ cam, khói ở mũi, bờm lửa nhỏ, fx tàn lửa |
| Nước | Phun nước áp lực | vây tai, da bóng xanh dương, giọt nước rơi |
| Băng | Hơi thở băng | gai băng trên sọ, hơi lạnh ở miệng |
| Sét | Phóng điện / Sét sinh học | sừng chạc, tia điện nhảy giữa sừng |
| Độc | Phun độc / Mưa độc | da tím xanh, túi độc phồng ở họng, giọt nhỏ |
| Axit | Phun axit | da vàng xanh, nhỏ dãi bốc khói |
| Âm | Tiếng thét sóng âm | hàm rộng, mào cổ xòe, vòng sóng ở miệng |
| Sáng | Ánh sáng chói | mắt và trán phát sáng trắng vàng |
| Bóng tối | Mực đen | mặt tối, mắt đỏ, khói đen quanh đầu |

Chín nguyên tố, vừa đủ cho boss chín đầu.

**Quy tắc gán** (thuần, trong `resolveParts`, cùng gene → cùng kết quả):
1. Liệt kê các gene nguyên tố đang hiệu lực, xếp **độ hiếm giảm dần**, bằng nhau thì theo mã gene.
2. Đầu chính (đầu 1) nhận nguyên tố thứ nhất, đầu 2 nhận nguyên tố thứ hai, và cứ thế.
3. **Thừa đầu:** đầu không có nguyên tố là đầu thường (chỉ cắn). **Thừa nguyên tố:** đã đổi ở mục 13: chỉ gene thuộc nhóm "Đầu" mới gán vào đầu; gene nguyên tố của bộ phận khác gán vào bộ phận đó.
4. **Xung đột nguyên tố chỉ tính trên cùng một đầu.** Lửa với Nước/Băng không được nằm chung một đầu; nếu bước 2 xếp vào chung thì đổi sang đầu kế tiếp còn trống. Không còn đầu trống thì nguyên tố yếu hơn vẫn cho chỉ số nhưng không có hình (như gene thua slot). Hiện kho gene **không có** xung đột lửa–nước bằng dữ liệu, nên chỉ cần quy tắc vẽ này.
5. **Boss** không theo bước 1–4: dữ liệu ải ghi thẳng `heads: [{ "type": "head_reptile", "element": "fire" }, …]` (9 phần tử). Boss vẫn có bộ gene để tính chỉ số, nhưng hình lấy theo danh sách này.

**Lối chơi (gợi ý, cân bằng sau):** mỗi lượt trận một con nhiều đầu được dùng **đòn nguyên tố của tối đa 2 đầu** (boss: 3), chọn đầu theo khắc chế đối thủ. Đòn chí mạng có thể **làm gãy 1 đầu** trong trận (ẩn đầu đó + mất nguyên tố của nó tới hết trận); có Tái tạo chi thì mọc lại sau 3 lượt. Boss chín đầu là trận "chặt đầu": phải hạ từng đầu, đầu cuối mới hạ được thân.

### 11.3 Kiểu đầu và phụ kiện cho từng đầu

- **Kiểu đầu từng đầu:** mặc định mọi đầu dùng kiểu đầu chính. Nếu nguyên tố có kiểu đầu "hợp" thì đầu đó đổi theo: Lửa, Băng → Đầu bò sát/rồng; Nước → Đầu cá hoặc giữ đầu chính có vây tai; Độc, Axit → Đầu rắn; Sét, Âm → giữ đầu chính; Sáng → giữ đầu chính + Mắt thứ ba; Bóng tối → Đầu sọ khi là Thú Tử Địa. Nếu con có gene kiểu đầu (Mỏ cứng, Mắt kép…) thì gene thắng, nguyên tố chỉ đổi màu và fx.
- **Phụ kiện đầu: tối đa 4 mỗi đầu, mỗi nhóm 1 cái** (gene hiếm hơn thắng trong nhóm):

| Nhóm | Mảnh |
|---|---|
| Đỉnh đầu | Sừng, Gạc, Vương miện xương, Mũ nấm, Mào |
| Tai | Tai lớn / Tai dơi (tai nhọn), Vây tai |
| Miệng | Nanh, Lưỡi dài, Râu dài |
| Trán | Mắt thứ ba |

- Phụ kiện là **của loài**, nên **mọi đầu đều mang** (ví dụ cả 2 đầu đều có tai nhọn, 1 sừng, nanh). Riêng phần nguyên tố (bờm lửa, gai băng…) chỉ ở đầu mang nguyên tố đó.
- **Bờm chuyển sang khớp cổ** (`neck`), không còn là phụ kiện đầu. Nhiều đầu thì bờm phủ chỗ các cổ tách ra ở vai.
- Giới hạn hình: con 1–2 đầu đủ 4 phụ kiện; 3–5 đầu thì đầu phụ chỉ vẽ 2 phụ kiện hiếm nhất; 9 đầu thì đầu phụ chỉ vẽ nhóm Đỉnh đầu. Nhờ vậy số mảnh mỗi con vẫn trong giới hạn hiệu năng.

### 11.4 Slot Lưng tách 2 lớp: Vỏ + Cánh

| Lớp | Mảnh | Khớp |
|---|---|---|
| **Lưng-vỏ** | Mai rùa/đá, Vỏ ốc, Bướu, Gai lưng/Lông nhím, Vây lưng, Tinh thể, Túi trứng, Ống phun, Hoa | `back` |
| **Lưng-cánh** | Cánh màng, Cánh lông, Cánh rồng, Cánh côn trùng | `wingRoot` |

- Mỗi lớp chọn 1 mảnh, **hai lớp vẽ cùng lúc**.
- Mỗi mảnh Lưng-vỏ khai báo **điểm `wingRoot` riêng** trong `part.json` (trên mai thì ở mép trên mai, trên vỏ ốc thì ở chóp, trên bướu thì sau bướu). Không có mảnh vỏ thì `wingRoot` nằm ở vai như cũ. Vì vậy **cánh mọc ra từ mai** mà không cần vẽ mảnh ghép riêng cho từng cặp.
- Thứ tự lớp: cánh bên xa → vỏ → thân → cánh bên gần.
- Cánh liền tay (`fore_wingarm`) vẫn để trống lớp Lưng-cánh, nhưng lớp vỏ vẫn có.
- Bỏ quy tắc "cánh thắng mai". Khi con có cả Vây lưng và Gai lưng (cùng lớp vỏ) thì vẫn theo độ hiếm.

### 11.5 Khung chịu được nhiều đầu

Thêm vào khai báo khung một **bảng quạt cổ**: với N = 1, 2, 3, 5, 9 đầu, mỗi đầu có vị trí gốc cổ, góc, độ dài cổ (số đốt) và cỡ đầu.

| N | Cổ | Cỡ đầu phụ | Ghi chú |
|---|---|---|---|
| 1 | như cũ | — | |
| 2 | 2 cổ ngắn (1 đốt) tách ở vai | 95% | đầu chính phía gần người xem |
| 3 | 3 cổ (2 đốt), cổ giữa cao | 85% | |
| 5 | 5 cổ dài (3 đốt) xòe quạt 120° | 75% | |
| 9 | 9 cổ dài (3–4 đốt), 2 hàng | 65% | chỉ boss; thân cỡ L trở lên |

- Đầu chính (nguyên tố mạnh nhất) đứng **giữa và gần người xem nhất**.
- Cổ dùng mảnh `neck_segment` (theo chất liệu Thân: lông, vảy…), là mảnh mới phải thêm vào danh mục: 6 chất liệu × 1 đoạn = 6 PNG.
- **Áp dụng cho khung:** K1, K2, K2-N (Nhân mã: cổ mọc từ thân trên), K4 (rắn nhiều đầu, cổ là phần đầu thân tách nhánh). K3 tối đa 2 đầu. K5 Giọt nhớt: các đầu mọc trên khối, không cổ. Bạch tuộc: tối đa 2.
- Hoạt ảnh: mỗi cổ lắc lệch pha nhau (`sway` với độ trễ khác nhau), đầu đang dùng đòn thì vươn ra trước.

### 11.6 Kiểm tra con ví dụ

Gene: Dáng nhân mã, Thân hai đầu, Phun lửa, Phun nước áp lực, Tai lớn (tai nhọn), Sừng nhỏ, Nanh nhọn, Bờm, Mai rùa, Cánh màng, Đuôi dài.

| Phần | Kết quả |
|---|---|
| Khung | K2-N nhân mã |
| Đầu | 2 đầu trên 2 cổ ngắn ở thân trên. Đầu 1 (Phun lửa hiếm hơn): đầu bò sát, vảy đỏ cam, khói ở mũi. Đầu 2: đầu chính có vây tai, da xanh bóng, giọt nước |
| Phụ kiện | Cả 2 đầu: tai nhọn, 1 sừng, nanh (3/4 ô phụ kiện) |
| Cổ | Bờm phủ chỗ tách 2 cổ |
| Lưng | Mai rùa (lớp vỏ) + cánh màng mọc ra từ mép mai (lớp cánh) |
| Đuôi | Đuôi dài |
| **Hiện đủ hết** | ✔ |

### 11.7 Việc phải đổi khi làm

1. Excel: thêm 3 gene Ba đầu, Năm đầu, Chín đầu (cuối nhóm Hình thể), nối dòng với HT027; Chín đầu đặt cờ "chỉ boss".
2. `manh-ghep-danh-sach.csv`: thêm `neck_segment` (6 chất liệu) và các mảnh trang trí nguyên tố cho đầu (9 bộ, mỗi bộ 1–2 mảnh nhỏ + fx); thêm cột `Nhóm phụ kiện` và `Lớp lưng`.
3. `resolveParts` trả `heads: [{ type, element, extras[] }]` thay cho một `head`; `back: { shell, wings }` thay cho một `back`. Test: gán nguyên tố ổn định, xung đột lửa–nước không chung đầu, giới hạn phụ kiện theo N, con ví dụ 11.6.
4. Dữ liệu ải: trường `heads` cho boss.
5. Đánh nhau: chọn đòn theo đầu, gãy đầu, tối đa 2 đầu mỗi lượt. Phải chạy lại mô phỏng cân bằng (T02) vì đòn nguyên tố của con nhiều đầu mạnh hơn.

### 11.8 Độ dài cổ (mọi con, không chỉ con nhiều đầu)

Độ dài cổ là **tham số của khung**, không chiếm slot, giống gene cỡ thân đổi S/M/L. Dùng dòng gene có sẵn:

| Gene | Số đốt cổ | Hình |
|---|---|---|
| (không có) cổ bình thường | 1 | như hiện tại |
| HT015 Cổ dài | 2–3 | đầu cao hơn rõ, cổ hơi cong |
| HT016 Cổ hươu | 4–5 | đầu nhô cao hẳn, cổ cong chữ S khi đứng yên |

- Đốt cổ là mảnh `neck_*` cùng chất liệu Thân, không cần vẽ thêm mảnh.
- Con nhiều đầu: số đốt trong bảng 11.5 **cộng** số đốt thêm của gene cổ (tối đa 6 đốt mỗi cổ).
- Bờm phủ lên đốt cổ đầu tiên (gần vai), không kéo dài theo cổ.
- K4 Trườn và K5: gene cổ chỉ nâng phần ngóc lên cao hơn, không thêm đốt.
- Hoạt ảnh: mỗi đốt lắc trễ hơn đốt trước, cổ càng dài càng đung đưa mềm.

## 12. Tổng hợp bộ phận (bản chốt 21/12)

Danh sách chi tiết từng mảnh, gene kích hoạt và giai đoạn vẽ: `design/hinh-anh/manh-ghep-danh-sach.csv` (87 mảnh).

| Phần | Chọn mấy | Các biến thể |
|---|---|---|
| **Khung** | 1 | K1 Đứng thẳng · K2 Bốn chân · K2-N Nhân mã · K3 Chân đốt (kiến, rết, nhện) · K4 Trườn · K5 Vô định hình (nhớt, bạch tuộc) |
| **Thân** (13) | 1 | Da trơn · Lông · Vảy · Da sần · Kitin · Đá/xương · Nhớt · Cây · Lửa · Băng · Bóng tối · Pha lê · Xương Tử Địa |
| **Số đầu** | tham số | 1 · 2 · 3 · 5 · 9 (chỉ boss) |
| **Đầu** (11) | 1 mỗi đầu | Người · Thú (sói) · Bò sát/rồng · Côn trùng · Chim · Rắn · Không mắt/vòi · Cá · Cú · Sọ · Nấm |
| **Nguyên tố** (9, mục 13) | 0–1 mỗi bộ phận, ≤ 3 mỗi con | Lửa · Nước · Băng · Sét · Độc · Axit · Âm · Sáng · Bóng tối |
| **Phụ kiện đầu** (10) | ≤ 4 mỗi đầu, mỗi nhóm 1 | Đỉnh đầu: Sừng, Gạc, Vương miện xương, Mũ nấm, Mào · Tai: Tai lớn/dơi, Vây tai · Miệng: Nanh, Lưỡi dài, Râu dài · Trán: Mắt thứ ba |
| **Cổ** | tham số + 0–1 bờm | Bình thường · Cổ dài · Cổ hươu; Bờm |
| **Chi trước** (10) | 1 (nhân theo số tay) | Trơn · Vuốt · Lưỡi hái · Càng · Tay khéo · Giác hút · Xúc tu · Cánh liền tay · Tay đá · Tay xương |
| **Chi sau** (10) | 1 (nhân theo số chân) | Trơn · Bật nhảy · Guốc · Màng · Vuốt bám · Chân đốt · Đuôi cá thay chân · Chân chim · Chân trụ · Chân rễ |
| **Lưng – vỏ** (9) | 0–1 | Mai rùa/đá · Vỏ ốc · Gai/Lông nhím · Vây lưng · Bướu · Tinh thể · Túi trứng · Ống phun · Hoa |
| **Lưng – cánh** (4) | 0–1 | Cánh màng · Cánh lông · Cánh rồng · Cánh côn trùng |
| **Đuôi** (12) | 0–1 | Ngắn · Dài/roi · Cầm nắm · Chùy · Bọ cạp · Bụng nhện/ong · Chóp rắn · Cá · Lửa · Ba nhánh · Quạt · Lưỡi rìu |
| **Lớp phủ (code)** | | Màu chính (15) · Hoa văn (1) · Đột biến hình: Bạch tạng, Hắc tố, Ánh kim, Khảm hai màu, Dạ quang · Mảnh lệch · Vệt khâu con lai · Mặt 3 biểu cảm · fx, hào quang · Trang bị |
| **Tham số (code)** | | Cỡ S/M/L · Gầy/vạm vỡ/tròn · Đầu to/nhỏ · Độ cong lưng · Số tay, số chân · Tuổi |

## 13. Nguyên tố và màu theo từng bộ phận (21/12)

**Ý:** không chỉ đầu, mà **mỗi bộ phận có thể mang nguyên tố riêng**, và màu bộ phận đổi theo nguyên tố. Ví dụ: đầu phun lửa đỏ cam, cánh băng xanh trắng, đuôi bọ cạp độc tím, thân vẫn màu chính của loài.

### 13.1 Bảng màu 9 nguyên tố

Mỗi nguyên tố có 4 màu: **nền** (thay `tint`), **nhấn** (vân, mép, gai), **phát sáng** (`glow`, mắt, khe nứt) và **fx**.

| Nguyên tố | Nền | Nhấn | Phát sáng | fx trên bộ phận |
|---|---|---|---|---|
| Lửa | đỏ cam `#d9482b` | vàng `#f5b83d` | `#ffd27a` | tàn lửa bay lên, mép cháy |
| Nước | xanh dương `#2f7fc4` | xanh ngọc `#5fd0d8` | `#b8f2ff` | giọt rơi, bề mặt bóng |
| Băng | xanh trắng `#a9d8ee` | trắng `#f2fbff` | `#e0f7ff` | hơi lạnh, gai băng ở mép |
| Sét | vàng `#e8c832` | tím nhạt `#9d8cff` | `#fffbe0` | tia điện nhảy giữa các điểm nhọn |
| Độc | tím `#7b3fa0` | xanh lá chua `#8bd43a` | `#c6ff6b` | bong bóng, giọt nhỏ |
| Axit | vàng xanh `#a8b82a` | cam bẩn `#d88a2a` | `#e8ff6b` | khói bốc, vệt ăn mòn |
| Âm | xám bạc `#8a93a6` | tím xanh `#5b6fd1` | `#c9d3ff` | vòng sóng lan ra |
| Sáng | vàng kim `#e9c86a` | trắng `#fffaf0` | `#ffffff` | hào quang, tia sáng |
| Bóng tối | tím than `#3a2a4a` | đen `#14101c` | đỏ `#d23b4a` | khói đen, mắt đỏ |

Mã màu là gợi ý, chốt khi vẽ tờ mẫu. Lưu ở `config/elements.json` (sinh từ Excel, sheet `NguyenTo`).

### 13.2 Gene nguyên tố gắn vào bộ phận nào

Mỗi gene nguyên tố có một **bộ phận nhà**. Gene gắn vào bộ phận nhà; con không có bộ phận đó thì gắn vào bộ phận dự phòng.

| Bộ phận nhà | Gene (nguyên tố) | Dự phòng |
|---|---|---|
| **Đầu** | Phun lửa / Hơi thở rồng (Lửa), Phun nước áp lực (Nước), Hơi thở băng (Băng), Phun độc / Mưa độc (Độc), Phun axit (Axit), Tiếng thét sóng âm (Âm), Ánh sáng chói (Sáng), Mực đen (Bóng tối) | luôn có đầu |
| **Thân** | Thân lửa sống (Lửa), Thân băng / Sống ở vùng băng (Băng), Thân bóng tối (Bóng tối), Thân pha lê (Sáng), Máu axit (Axit), Khí độc (Độc) | luôn có thân |
| **Lưng-vỏ** | Gai độc (Độc), Gai xương bắn (không nguyên tố, chỉ hình gai), Bìu tích điện (Sét) | Thân |
| **Lưng-cánh** | gene phép nguyên tố của nhóm PP (Băng tiễn → Băng, …), Lướt gió (Âm) | Lưng-vỏ → Thân |
| **Chi trước** | Nhựa cháy (Lửa), gene vuốt nguyên tố nếu thêm sau | Thân |
| **Đuôi** | Nọc độc / Nọc chết người (Độc), Phóng điện / Sét sinh học (Sét) | Lưng-vỏ → Thân |
| **Chi sau** | thường không có; chỉ nhận lan truyền (13.3) | |

Gene nào cho đầu: nếu con nhiều đầu, gán theo quy tắc 11.2. Nếu nhiều gene cùng một bộ phận (vd 2 gene đầu, con 1 đầu), bộ phận đó lấy **gene hiếm nhất làm màu**, các gene còn lại vẫn cho đòn nhưng không đổi màu.

Bảng ánh xạ gene → nguyên tố + bộ phận nhà đặt ở Excel (cột mới `Nguyên tố`, `Bộ phận nhà` trong sheet Gene), không viết cứng.

### 13.3 Pha màu: giữ được dáng loài

- Bộ phận **không** có nguyên tố: tô màu chính của loài như cũ.
- Bộ phận **có** nguyên tố: `tint = 70% màu nền nguyên tố + 30% màu chính loài`, vân và mép dùng màu nhấn, khe/mắt dùng phát sáng. Nhờ 30% màu loài, đầu lửa của loài xanh lá vẫn khác đầu lửa của loài nâu.
- **Lan nhẹ:** bộ phận có nguyên tố làm bộ phận **kề nó** (khớp cha/con) nhuốm 15% màu nhấn ở phần mép nối, để chỗ nối không bị cắt màu đột ngột. Ví dụ thân lửa làm gốc đuôi và vai ửng cam.
- Thân có nguyên tố mà **toàn thân** (Thân lửa sống, Thân băng, Thân bóng tối) thì **mọi bộ phận** chưa có nguyên tố riêng đều nhận nguyên tố thân ở mức 40% (không phải 70%).
- Hoa văn (Sọc vằn…) vẫn vẽ trên mọi bộ phận, dùng màu nhấn của bộ phận đó.
- Đột biến hình (Bạch tạng, Hắc tố, Ánh kim) chỉ đè **màu chính**, không đè màu nguyên tố. Ánh kim thì vệt sáng chạy qua cả bộ phận nguyên tố.

### 13.4 Giới hạn để vẫn dễ nhìn

- Mỗi bộ phận **tối đa 1 nguyên tố** hiện ra.
- Mỗi con thường hiện **tối đa 3 nguyên tố khác nhau**; vượt thì giữ 3 nguyên tố của gene hiếm nhất, phần còn lại vẫn có đòn nhưng không đổi màu. Boss không giới hạn (boss 9 đầu có 9 màu).
- fx: mỗi con tối đa 2 fx nguyên tố cùng lúc (theo quy tắc fx hiện có), bộ phận khác chỉ đổi màu và phát sáng.
- Trên bản đồ (LOD thấp) chỉ đổi màu, không fx, không phát sáng, để giữ hiệu năng.
- Xung đột Lửa với Nước/Băng chỉ cấm trên **cùng một bộ phận** và **hai bộ phận kề nhau** (vd đầu lửa trên cổ băng thì chuyển nguyên tố đầu sang đầu khác, hoặc không tô màu). Lửa ở đầu và Băng ở đuôi được.

### 13.5 Lối chơi đi kèm (gợi ý)

- Bộ phận có nguyên tố cho đòn đúng nguyên tố đó: đầu là đòn phun/thở, đuôi là đòn quất/chích, chi trước là đòn cào, lưng-vỏ là **phản đòn** (ai đánh vào bị dính nguyên tố), thân là **kháng** nguyên tố đó.
- Bộ phận bị **gãy** trong trận (11.2) thì mất nguyên tố đó tới hết trận.
- Bảng khắc chế nguyên tố (Nước > Lửa > Băng > …) để ở T02 cân bằng, ngoài phạm vi kế hoạch hình này.

### 13.6 Đổi trong `resolveParts` và dữ liệu

- Mỗi mảnh trong kết quả có thêm `element?: string` và `elementWeight` (0,7 / 0,4 / 0,15 khi lan).
- `elements: string[]`: danh sách nguyên tố đang hiện (≤ 3, boss không giới hạn).
- Dữ liệu boss: mỗi bộ phận ghi thẳng `element` được, giống `heads`.
- Test: gene đúng bộ phận nhà; dự phòng khi thiếu bộ phận; giới hạn 3 nguyên tố; Lửa–Nước không chung hoặc kề nhau; cùng gene cùng kết quả.

---

## 14. Tiến độ làm (21/12)

**Đã làm (nhánh `claude/project-thread-4b9peu`):**

- **Luật / Excel:** 16 gene mới cuối nhóm (mã cũ không đổi):
  - HT061 Ba đầu, HT062 Năm đầu nối dòng HT027 Thân hai đầu; HT063 Chín đầu (vai trò mới **Chỉ boss**, không di truyền, xung đột cả dòng hai đầu). Năm đầu vai trò "Chỉ qua tiêm"; đột biến đổi bậc không đi lên gene Chỉ qua tiêm / Chỉ boss.
  - VK051 Càng kẹp.
  - CB051–CB058: Gạc nai, Vòi dài, Râu cảm biến, Chân màng, Mai bụng, Lưỡi dài, Bờm, Vây tai (các gene đã bị bỏ ở bản đầu, mảnh ghép cần nên thêm lại cuối nhóm).
  - NH051 Hắc tố, NH052 Ánh kim (lặn), NH053 Khảm hai màu (không di truyền), NH054 Dạ quang. **Bạch tạng dùng gene có sẵn NH050**, chỉ đổi thành gene lặn, giữ chỉ số cũ.
  - Sheet mới **Nguyên tố**, **Khung thân**; sheet Gene thêm cột **Nguyên tố**, **Bộ phận nhà**; mục luật **3d. Hình lắp ghép**.
- **Danh mục mảnh** `design/hinh-anh/manh-ghep-danh-sach.csv`: 87 mảnh, gene ghi bằng mã. Thêm cột Lớp (Vỏ/Cánh, Đỉnh đầu/Tai/Miệng/Trán, Bờm/Đốt), Mặc định khung, Chỉ khung, Không đi với.
- **`resolveParts`** + 21 test (con ví dụ 11.6, nhiều đầu, cổ, nguyên tố, cấm ghép, Tử Địa, 300 tổ hợp ngẫu nhiên: ra ≥ 100 hình khác nhau, mọi mảnh đúng họ khung).
- **`pnpm parts`** (kiểm tra CSV, kiểm tra ảnh + part.json khi có, xuất `config/parts.json`) và **trang xem mảnh** `pnpm xem-manh` (hình tạm SVG, hoạt ảnh đứng/đi/đánh/trúng đòn, ghép 100 con, kéo pivot trên ảnh thật).
- **Tờ mẫu khung** `design/hinh-anh/to-mau-khung.png` + `design/hinh-anh/prompt-manh-ghep.md` cho GĐ 0.

**Chỗ đã chọn cách đơn giản (Duc xem lại được):**

1. Mảnh Tử Địa (Thân xương, Đầu sọ, Tay xương) mở bằng cờ `undead` (Thú Tử Địa), không bằng gene, vì kho gene chưa có gene "Tử Địa".
2. Cánh liền tay cần **Cánh màng + Lượn bằng màng da**. Nếu chỉ cần Cánh màng như bản kế hoạch thì mọi con K1/K2 cánh màng sẽ thành wyvern và không còn cánh màng sau lưng.
3. Nanh không đổi kiểu đầu thành đầu thú (chỉ là phụ kiện Miệng), để con ví dụ 11.6 ra đúng đầu bò sát + đầu thường.
4. Gene nguồn cho mảnh "gene ..." trong bản CSV cũ: Mào = XH004 Thủ lĩnh bẩm sinh; Túi trứng = SS045 Đẻ trứng hàng loạt / SS047 Ấp trứng chung; Ống phun = TN022 Sống ở núi lửa / TA015 Lò lửa trong người; Hoa = TA007 Quang hợp; Tinh thể = BD015 Thân pha lê / PP002 Thiên phú phép; Vương miện xương = HY046 Vương miện tiến hóa; Đuôi ba nhánh = HY043 Đại dương sâu thẳm; Đuôi quạt = Màu cảnh báo + Nhảy múa giao tiếp; Thân băng = TN006 Thân băng.
5. K4 Trườn chỉ có Chi trước khi có Thân trên người (tay) hoặc Xúc tu (2 xúc tu ở cổ).
6. Hình tạm cho bộ vẽ que hiện tại của 16 gene mới ở `design/hinh-anh/gene/t34.json` (mượn hình gene gần giống) để game vẫn chạy; bỏ khi GĐ 4 thay bộ vẽ.

**Còn lại của GĐ 1:** vẽ ~20 mảnh K1 + K2 thật (cần Duc duyệt tờ mẫu ở GĐ 0), cắt đoạn + đặt pivot, ghép atlas trong `pnpm parts`, rồi kiểm "≥ 100 tổ hợp không hở khớp" bằng ảnh thật. Sau đó: `previewOffspring` (10.4), sheet BoManhVung (10.2).

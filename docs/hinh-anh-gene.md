# Quy tắc hình ảnh gene

Áp dụng cho các gene loại **Bộ phận** và **Hình ảnh**. Gene Vô hình không vẽ. Danh sách gene còn thiếu hình luôn được cập nhật ở `design/hinh-anh/danh-sach-gene-hinh.csv` mỗi lần chạy `pnpm hinh`.
Kiểu dữ liệu và bộ kiểm tra nằm ở `packages/shared/src/visual.ts`. Ví dụ mẫu: `design/hinh-anh/mau.json`.

## 1. Nguyên tắc chung

1. Người que vẽ hoàn toàn bằng code (đường, hình tròn, đa giác), **không dùng ảnh**. Mỗi gene là một đoạn JSON mô tả cách vẽ.
2. Hình đến từ gene **đang hiệu lực**: gene ẩn, gene thiếu điều kiện tiên quyết hay gene bị xung đột che thì không vẽ.
3. Mỗi con luôn có: đầu tròn, thân, 2 tay 2 khớp, mắt chấm (gene nền Tay que, Chân que, Mắt que, **không cần** JSON), cộng **đúng 1 dáng cơ thể** (mục 3) và **đúng 1 màu chính** (mục 4). Dáng và màu đã được viết sẵn trong `design/hinh-anh/gene/_co-ban.json`.
4. Phong cách: nét đơn, tối giản, đọc được ở kích thước nhỏ (cao khoảng 24–40 px trên bản đồ). Hình gene phải nhận ra được qua **dáng**, không dựa vào chi tiết nhỏ.
5. Cùng một gene thì mọi cá thể giống nhau. Khác biệt giữa các cá thể đến từ tổ hợp gene và màu, không đến từ việc gene tự vẽ khác đi.

## 2. Hệ tọa độ và bộ xương

- Đơn vị: **1 = 1% chiều cao người que chuẩn** (người que chuẩn cao 100).
- Gốc (0, 0): mặt đất, chính giữa hai chân. **x dương = hướng mặt** (người que nhìn sang phải, góc 3/4). **y âm = đi lên.**
- Tọa độ của một bộ phận tính **từ khớp gắn (anchor)**, trong khoảng −80 … 80.

| Khớp | Vị trí chuẩn | Ghi chú |
|---|---|---|
| `head` | (0, −88) | tâm đầu, bán kính 10 |
| `eye` | (5, −90) | mắt phía gần |
| `mouth` | (8, −85) | miệng / mõm |
| `neck` | (0, −76) | |
| `chest` | (0, −68) | |
| `back` | (−3, −62) | lưng, chỗ gắn cánh, mai, gai lưng |
| `pelvis` | (0, −40) | hông |
| `tailBase` | (−3, −40) | gốc đuôi |
| `shoulderL` `elbowL` `handL` | (1,−70) (7,−56) (11,−43) | tay phía gần người xem |
| `shoulderR` `elbowR` `handR` | (−1,−70) (−6,−56) (−9,−43) | tay phía xa |
| `hipL` `kneeL` `footL` | (1,−40) (5,−20) (8,0) | chân phía gần |
| `hipR` `kneeR` `footR` | (−1,−40) (−4,−20) (−6,0) | chân phía xa |

**L = phía gần người xem, R = phía xa.** Bộ phận có cặp (tai, cánh, móng) chỉ định nghĩa cho bên L rồi đặt `"pair": true`: bên R tự lật, vẽ ở lớp sau và tối hơn.

## 3. Dáng cơ thể

Khe gene nền **Dáng cơ thể** có 8 lựa chọn. Mỗi dáng có bộ vị trí khớp riêng (`BODY_PLANS` trong `visual.ts`). **Tên khớp giữ nguyên ở mọi dáng**, nên bộ phận gắn vào `head`, `back`, `tailBase`, `handL`… tự đi đúng chỗ; gene bộ phận **không cần** viết riêng cho từng dáng.

| Gene | Dáng | Bộ xương | Tay | Dáng đi |
|---|---|---|---|---|
| HT039 | Đứng thẳng (mặc định) | như bảng mục 2 | rảnh | hai chân bước xen kẽ |
| HT038 | Bò bốn chân | lưng nằm ngang cao ~30, đầu chìa trước | thành chân trước chạm đất | đi chéo cặp (trot) |
| HT052 | Nhân mã | thân dưới thú 4 chân nằm ngang; thân trên đứng thẳng từ phía trước | rảnh | phi nước kiệu (gallop) |
| HT051 | Bò nhiều chân (kiến, rết) | bụng to phía sau, eo thắt, ngực mang 3 cặp chân gối cao tỏa trước/giữa/sau | râu/hàm ngắn trước đầu | chân bước theo sóng (wave) |
| HT055 | Nhện | bụng tròn to, đầu ngực nhỏ, 4 cặp chân dài gối cao vượt lưng | chân xúc giác ngắn | bò 8 chân (crawl8) |
| CB014 | Không chân (rắn, giun) | thân dài nhiều đốt nằm đất, nửa trên ngóc lên | còn, ở nửa trên | trườn uốn sóng (slither) |
| HT053 | Giọt nhớt (slime) | một khối vòm mềm đáy bẹt, mép nhỏ giọt, mặt nằm trên khối, không có đầu riêng | giả chi ngắn hai bên | nhún nhảy (ooze) |
| HT054 | Bạch tuộc | túi thân to ngả ra sau (là đầu), mắt ở dưới túi, 8 xúc tu cong có giác hút | không, xúc tu thay tay | bò bằng xúc tu (crawl8) |

Dáng côn trùng/nhện khai báo chân bằng `legs` (chuỗi điểm hông → gối → bàn chân, chỉ phía gần; phía xa tự sinh). `spineW` cho độ dày từng đốt thân, `headScale` cho cỡ đầu, `form` cho thân không phải que (`blob`, `octopus`). Part gắn `head` ở hai dáng này nằm trên khối thân/túi thân.

### Ghép thân trên + thân dưới + đầu (loài lai)

Dáng cơ thể ở trên là **thân dưới**. Ghép thêm hai phần bằng gene thường (không phải khe nền, có được qua đột biến/lai):

- **Thân trên người (HT056):** thân người đứng thẳng có hai tay rảnh mọc lên từ phía trước thân dưới (`hybridPlan()` trong `visual.ts`; chỗ mọc = `upperAt` của dáng, mặc định khớp `chest`). Nhện + HT056 = nhện người, Bò nhiều chân + HT056 = rết người, Không chân + HT056 = rắn người, Bạch tuộc + HT056, Giọt nhớt + HT056; Bò bốn chân + HT056 = nhân mã. Có HT056 thì có tay (cầm vũ khí, cưỡi thú), nhớt người mặc được giáp, và không làm thú cưỡi.
- **Kiểu đầu:** Đầu thú (HT057: mõm, mũi đen, tai nhọn), Đầu côn trùng (HT058: râu, hàm kìm, mắt kép), Đầu chim (HT059: mỏ, chỏm lông), Đầu bò sát (HT060: mõm dẹt dài, gai gáy). Không có = đầu que. Hợp với mọi dáng: người đầu thú = Đứng thẳng + Đầu thú (+ lông), nhện người đầu côn trùng = Nhện + HT056 + HT058. Hình đầu là part gắn `head`, nên vẽ thêm kiểu đầu mới chỉ cần thêm gene + JSON.

Với gene số chân (dòng Chân thứ ba → Bốn chân → Tám chân): Đứng thẳng thành 3/4/8 chân (8 chân như thân dưới nhện); Bò 4 chân và Nhân mã thêm cặp chân dọc thân; Bò nhiều chân chỉ đổi khi có Tám chân; Không chân xung đột với cả dòng.

`pose.stance` các giá trị `upright` `quadruped` `centaur` `multiLeg` `spider` `slither` `blob` `octopus` **chỉ** gene dáng được dùng. Gene khác chỉ đổi **tư thế** trên nền dáng đó: `hunched` (gù), `crouch` (khom), `proud` (ưỡn ngực), `oneLeg`, `sway`, `float`.

### Nét dáng riêng từng con

Ngoài gene, mỗi con có 4 số **nét dáng** (`LOOK_KEYS`, lưu cột `look`). Loài mới nhận giá trị ngẫu nhiên; con non lấy trung bình cha mẹ ± một chút, nên cả đàn giống nhau nhưng không y hệt:

| Nét | Khoảng | Tác dụng khi vẽ |
|---|---|---|
| `backCurve` | 0–40° | độ cong lưng: xoay ngực/cổ/đầu về trước quanh hông. 0 = thẳng tắp, 15 = hơi khom, 30+ = gù. Gene Lưng gù và `pose.lean` của gene cộng thêm vào. |
| `limbLen` | 85–115% | độ dài tay chân |
| `headSize` | 85–115% | cỡ đầu |
| `shade` | −20…+20% | độ sáng màu so với màu gene |

## 4. Màu sắc

- Khe gene nền **Màu**: mỗi con đúng 1 màu chính (NH001–NH015). Màu di truyền theo khe (lấy của cha hoặc mẹ); đột biến có thể đổi màu. Bảng màu chuẩn: `COLOR_PALETTE` trong `visual.ts`.
- **Vai trò màu** khi vẽ:
  - `line`: màu nét, từ gene màu chính, chỉnh sáng/tối theo `shade`.
  - `fill`: màu tô thân và đầu. Mặc định **không tô** (người que rỗng); gene giáp, lông, thân lửa… có thể đặt.
  - `accent`: màu bộ phận (cánh, sừng, hoa văn). Mặc định là `line` sáng hơn 30%.
  - `eye`: màu mắt. Mặc định trắng nếu nét tối, đen nếu nét sáng.
- Gene bộ phận nên dùng vai trò màu để đổi theo loài; chỉ dùng mã hex khi bộ phận luôn cùng một màu (ngà, lửa, băng, xương).
- Hoa văn (Sọc vằn, Đốm báo, Hoa văn rắn, Hình xăm…) là gene đặc trưng; mỗi con hiện **1 hoa văn** (gene hiếm nhất).
- Gene đổi độ trong, phát sáng, ngụy trang chỉnh `alpha` hoặc `glow`. Nhiều gene cùng đổi một thuộc tính màu thì **gene hiếm hơn thắng**.

## 4b. Khuôn mặt

Mỗi con có mặt nhìn góc 3/4: 2 mắt (mắt xa nhỏ hơn), lông mày, miệng. Gene đổi mặt bằng mục `face`:
- `mood` (biểu cảm, chủ yếu nhóm Tính cách): `neutral` `happy` `angry` `sad` `fear` `crazy` `sleepy` `proud` `calm`
- `eyes` (kiểu mắt, nhóm Giác quan): `round` (mặc định) `big` `dot` `slit` (đồng tử dọc) `compound` (mắt kép) `glow` (phát sáng) `squint` (ti hí) `wink` `none`
- `mouth`: `line` `smile` `grin` `frown` `open` `fangs` `beak` `none` (bỏ trống thì suy từ mood)
- `eyeColor`: màu tròng mắt
Nhiều gene cùng đổi mặt thì gene hiếm hơn thắng từng thuộc tính. Đã viết sẵn cho 23 gene Tính cách và 7 gene mắt.

## 4b2. Lớp phủ và dáng thân: que không cố định

Hình gene phải đổi **đường viền** của con, không chỉ đổi màu.

**Độ dày, độ dài.** `skeleton.scale` với `body`, `arms`, `legs`, `neck`: `x` = độ DÀY, `y` = độ DÀI (%). Thân mảnh: x 55–60. Thân vạm vỡ: x 165–230, ngực tự nở hình chữ V. Thân tròn: thân x 200, y 70 và thêm part hình tròn. Với `all`, `head`: x, y là kích thước.

**Lớp phủ** (`style.cover`): vẽ dọc theo thân, tay chân, đầu, thò ra ngoài viền que.

| kind | trông thế nào | gene ví dụ |
|---|---|---|
| `fur` | túm lông ngắn, xù khắp viền | Lông dày, Lông trắng tuyết, Lông độc |
| `shaggy` | lông dài rủ xuống | Lông xù |
| `mane` | bờm to (thường `where: "head"`) | Lông bờm sư tử |
| `feathers` | lông vũ xếp lớp | |
| `scales` / `hide` | vảy tròn / da sần | Vảy cá, Vảy rồng / Da dày |
| `spikes` / `quills` | gai tam giác / lông kim dài (chỉ phía lưng) | Gai lưng, Gai toàn thân / Lông nhím |
| `plates` / `metal` | tấm giáp lưng / giáp thép có đinh tán | Da sừng, Giáp xương / Giáp kim loại |
| `rock` / `bark` | mảng đá / vỏ cây | Da đá, Giáp khoáng / Giáp vỏ cây |
| `crystal` | tinh thể mọc ra | Thân pha lê |
| `slime` | giọt nhớt chảy | Thân lỏng |
| `wisps` / `flame` | khói / lửa liếm viền | Thân khí, Khói mù, Thân bóng tối |
| `leaves` / `moss` | lá / rêu | Thân cây |

Trường: `kind`, `where` (`all` · `body` · `head` · `limbs` · `back` · `neck`), `length` 1–10, `density` 1–10, `color` (mặc định màu nét). Mỗi con hiện tối đa 2 lớp phủ; cùng `where` thì gene hiếm hơn thắng.

Mai, vỏ ốc, bướu, bụng phệ là **part** (khối lớn ở `back`/`pelvis`), có thể kèm lớp phủ. Xem `pnpm lop-phu`. File mẫu: `design/hinh-anh/gene/lop-phu.json`, `dang-than.json`.

## 4b3. Hình trang bị

Trang bị (mã `TB…`, bảng ở `config/equipment.json`) có hình ở `design/hinh-anh/trang-bi.json`, cùng định dạng với hình gene, và `pnpm hinh` cũng kiểm tra file này. Hình trang bị được vẽ **sau mọi gene**, nên đè lên:

- Vũ khí cầm tay: đặt `pose.grip` để đổi tư thế tay: `ready` giơ kiếm/rìu/gậy chếch lên trước, `spear` hai tay cầm giáo chéo 40° (đuôi thấp sau lưng, mũi cao trước mặt, giáo dài hơn người), `bow` giương cung (tay xa kéo dây), `shoulder` vác búa lên vai, `staff` chống trượng, `crossbow` hai tay nâng nỏ, `plant` tay nắm cán dựng đứng ngang ngực. Part gắn `handL`, lớp `front` (phần nằm sau lưng như đầu búa: lớp `back`), đặt `follow: true` để xoay theo độ cong lưng. Vẽ món đồ theo tư thế tay đó.
- Dáng nghỉ: `pose.rest = { grip, turn, plant? }` là dáng lúc đứng nghỉ (mặc định trên bản đồ); `pose.grip` là thế đánh. `turn` xoay vũ khí quanh bàn tay so với hình vẽ lúc đánh, `plant: true` trượt vũ khí cho đầu dưới chạm đất, `grip: "none"` để tay buông. Giáo: `{ "grip": "plant", "turn": -40, "plant": true }` (chống cán) hoặc `{ "grip": "none", "turn": 80 }` (cầm xuôi, mũi chúi xuống). Renderer chọn bằng `action: "rest" | "fight"`.
- Mỗi loại vũ khí (`kind` trong equipment.json: kiem, riu, gay, giao, cung, no, bua, truong, mong…) có nhiều kiểu dáng, mỗi kiểu một mã riêng. Cùng loại thì cùng `grip`, chỉ khác hình.
- Hình vũ khí cầm tay và móng được **sinh bằng script** `python3 tools/tao-hinh-trang-bi.py` (vẽ theo trục dọc vũ khí rồi xoay theo góc của dáng cầm). Sửa script rồi chạy lại, đừng sửa tay các mã đó trong trang-bi.json.
- Vũ khí gắn ngoài: móng gắn `footL`/`handL` có `pair`: ba vuốt cong hình trăng khuyết chĩa tới và chúi xuống, kèm đai buộc ở cổ chân để thấy là đồ đeo, bọc sừng gắn `head`, nanh gắn `mouth`, lưỡi đuôi và ngòi gắn `tailBase`.
- Giáp: `style.cover` với `where: "body"` (thay lớp phủ thân của gene).
- Mũ: part gắn `head`, lớp `head`. Bùa: part gắn `neck`. Yên: part gắn `back`.

Xem bằng `pnpm lop-phu`.

## 4c. Phong cách vẽ và hiệu năng

**Đã chốt kiểu A (nét mực thuôn)** làm mặc định. B, C chỉ còn để so sánh (`pnpm so-sanh`). Đều có: tay chân thuôn dần, khớp tròn, viền tối, ánh sáng từ trên-trái, bóng đổ mềm, đầu có biểu cảm, nền ô isometric.

Hiệu năng: mỗi cá thể được vẽ **một lần** thành ảnh nhỏ (texture) và lưu cache theo (bộ gene hiệu lực + nét dáng); bản đồ chỉ vẽ lại ảnh đó. Vì vậy độ chi tiết của từng con không làm chậm bản đồ đông con; chỉ vẽ lại khi con đó đổi gene/lên cấp. Hoạt ảnh (đi, thở) chạy bằng cách xoay các mảnh tay chân đã cache.

## 5. Lớp vẽ (từ sau ra trước)

`shadow` → `back` (cánh, đuôi, mai) → `farLimb` (tay chân phía xa) → `body` (thân, giáp, vảy) → `nearLimb` (tay chân phía gần) → `head` (sừng, tai, nanh, mắt) → `front` (hào quang, vũ khí cầm tay) → `fx` (lửa, khói, lấp lánh).

## 6. Một gene được mô tả bằng gì

Một gene có thể dùng một hoặc nhiều mục dưới đây:

| Mục | Dùng cho | Ví dụ |
|---|---|---|
| `skeleton` | Đổi bộ xương: phóng to/thu nhỏ (`scale`), thêm chi (`addLimb`), bỏ chi (`removeLimb`), thêm đốt (`segments`) | Thân cao, Chân thứ ba, Không chân, Thân phân đốt |
| `parts` | Thêm hình gắn vào một khớp | Sừng, cánh, đuôi, nanh, mai rùa |
| `style` | Đổi màu nét/nền, độ dày, nét run, hoa văn, phát sáng | Màu cam, Vằn hổ, Nét vẽ run, Thân trong suốt |
| `pose` | Dáng đứng: `upright` `hunched` `quadruped` `crouch` `float` `slither` `oneLeg` `proud` `sway`, độ nghiêng | Dáng bò bốn chân, Lưng gù, Tính cách |
| `anim` | Hoạt ảnh thêm khi `idle` `walk` `attack` `hurt` `always`: `bob` `shake` `tremble` `waddle` `hop` `flap` `pulse` `spin` `flicker` `stretch` `sway` `twitch` | Dáng đi lạch bạch, Run tay, Tăng động |
| `fx` | Hiệu ứng hạt: `aura` `fire` `smoke` `sparkle` `drip` `glow` `shadow` `bubbles` `lightning` `ghost` `frost` `leaves` `blood` | Thân lửa sống, Hào quang, Khói mù |

Hình cơ bản (`shapes`) dùng được: `line` (4 số: x1 y1 x2 y2), `poly` (danh sách x y, `closed` để khép kín), `curve` (x1 y1 cx cy x2 y2, đường cong bậc 2), `circle` (tâm, r), `ellipse` (tâm, rx, ry), `arc` (tâm, r, góc đầu a0, góc cuối a1 tính bằng độ; 0 = hướng mặt, tăng theo chiều kim đồng hồ).

Màu: dùng **vai trò** để màu đổi theo loài: `line` (màu nét), `fill` (màu nền), `accent` (màu nhấn), `eye` (màu mắt), `none`; hoặc mã hex `#rrggbb` khi bộ phận luôn có màu cố định (sừng ngà, lửa cam).

## 7. Quy tắc theo nhóm

- **Hình thể (HT):** chủ yếu là `skeleton.scale` và `pose` (tư thế, không phải dáng cơ thể). Thân to/nhỏ dùng `scale target "all"`; thân gầy hay vạm vỡ đổi `style.width` (độ dày nét thân) và `scale target "body"` theo x.
- **Chi và bộ phận (CB):** chủ yếu là `parts` hoặc `addLimb`. Tai, cánh, móng thì `pair: true`. Sừng, nanh, mỏ gắn `head`/`mouth` với `follow: true`.
- **Phòng thủ (PT):** giáp, vảy, mai thì dùng `style.pattern` (`scales` `cracks` `fur`) cộng 1 part lớn ở `back` nếu có mai.
- **Vũ khí sinh học (VK):** part nhỏ ở `handL/R`, `mouth`, `back`. Hoạt ảnh `attack` nếu có đòn bắn.
- **Ngoại hình (NH):** màu chính đã có sẵn (mục 4); gene màu phụ chỉ dùng `style.fill`/`accent`. Hoa văn dùng `style.pattern`. Dáng đi dùng `anim`.
- **Tính cách (TK), Xã hội (XH):** chỉ `pose` và `anim` **nhẹ** (lean ≤ 10°, amp nhỏ). Không thêm part.
- **Gene lỗi (GL):** `anim` (run, giật) hoặc `style` (nhạt màu, `jitter`), méo bộ xương nhẹ bằng `scale`.
- **Biến đổi đặc biệt (BD), Huyền thoại (HY), Phép (PP):** được dùng `fx` và `glow`. Đây là nhóm duy nhất nên có fx nổi bật.

## 8. Bậc trong cùng dòng

Mỗi bậc là một mã gene riêng (vd Thân cao HT005 → Thân cao lớn HT006 → Thân khổng lồ HT007 → Thân titan HT008). Bậc sau **giữ cùng hình dạng** với bậc trước và chỉ **to hơn, dài hơn, đậm hơn hoặc thêm một chi tiết**. Gợi ý hệ số theo bậc: 100% → 130% → 160% → 200%. Mỗi con chỉ hiện bậc cao nhất của dòng.

## 9. Gộp nhiều gene trên một con

Hàm `composeVisual` thực hiện các bước sau:

1. Xếp gene theo **độ hiếm tăng dần**; bằng nhau thì giữ thứ tự gene. Gene đứng sau ghi đè gene đứng trước.
2. `style`: mỗi thuộc tính lấy giá trị của gene ưu tiên cao nhất. **Chỉ 1 hoa văn.**
3. `pose`: `stance` lấy của gene ưu tiên cao nhất; `lean`, `headTilt`, `armsSpread` thì cộng dồn.
4. `anim`: cộng dồn; cùng loại, cùng lúc, cùng mục tiêu thì giữ cái có biên độ lớn hơn.
5. `fx`: tối đa **2**, lấy của gene hiếm nhất.
6. `skeleton`: áp tất cả theo thứ tự `removeLimb` → `addLimb` → `segments` → `scale` (scale nhân dồn).
7. Bộ phận gắn vào chi đã bị bỏ (vd móng chân khi có Không chân) thì không vẽ.

## 10. Giới hạn (để vẽ hàng nghìn con)

- Mỗi gene: tối đa **4 parts** và **12 shapes**. Tọa độ trong −80 … 80.
- Mỗi con: tối đa khoảng 80 shapes; vượt thì bỏ part của gene ít hiếm nhất.
- Trên bản đồ thu nhỏ chỉ vẽ bộ xương, màu và các part có `"far": true` (mỗi gene tối đa 1). Hãy đặt `far` cho bộ phận nhận dạng chính (cánh, mai, sừng lớn).
- Không dùng ảnh, chữ hay gradient phức tạp.

### Gắn bộ phận theo giải phẫu

Cánh dùng khớp `wingBase`, không dùng `back`: với thân người, nhân mã và thân lai có thân trên người, đó là vùng vai sau ngực. Với thú bốn chân, đó là vai trên lưng. `back` giữ vị trí lưng thân dưới cho bướu/vây/lớp phủ. Nanh và răng gắn ở `mouth`; bộ dựng xương đặt khớp này ở đầu mõm theo kiểu đầu. Đầu chim có mỏ riêng nên không vẽ thêm mỏ của CB028. Hàm khỏe thay tỉ lệ đầu/hàm, không tự thêm nanh hay một cái miệng thứ hai.

Bốn đầu/mồm mới ở `dau.json` được sinh bằng `pnpm dau`; các bộ phận bổ sung ở `bo-phan.json` sinh bằng `pnpm bo-phan`. Sau khi đổi nguồn, chạy `pnpm hinh`. Phong cách `phac` dùng nét lì và mắt nhỏ, cùng giải phẫu với các bộ vẽ khác.

`render/wings.ts` dựng cặp cánh có gốc chung ở vai: màng cánh dơi/rồng có xương ngón và viền cong; cánh chim/thiên thần chia lớp lông; cánh côn trùng có gân. `render/anatomy.ts` dựng đường bao thân liên tục cho từng dáng và vật liệu đá, pha lê, kim loại, gỗ. Hình được nướng vào texture dùng chung khi có thể, không dựng lại SVG trong mỗi khung hình.

`pnpm bieu-hien` sinh 86 mẫu biểu hiện bổ sung vào `bieu-hien.json`. Bộ kiểm tra hiện có đủ 295 định nghĩa gene cần hình và 49 trang bị; ba gene bộ xương chuẩn được xử lý trực tiếp trong rig. Sổ loài có 24 tổ hợp để kiểm tra giải phẫu.

Ở phong cách `phac`, đầu thú/chim/côn trùng/bò sát thay **toàn bộ đường bao đầu**, không để một vòng đầu tròn dưới mõm. Tổ hợp Đầu bò sát + Cánh rồng dùng đường bao đầu rồng dài, hàm dưới và gờ mày; dáng bốn chân đi kèm cổ nâng, ngực rõ và khớp chân gập. Đây là cách biểu hiện của tổ hợp gene, không cộng chỉ số hay tạo thêm một gene. Nanh nằm trong hàm có sẵn, không chồng hình miệng lên trên.

## 11. Quy trình

1. Đưa `design/hinh-anh/prompt-chatgpt.md` cho ChatGPT, kèm khoảng 20–25 dòng từ `design/hinh-anh/danh-sach-gene-hinh.csv` mỗi lần.
2. Lưu kết quả vào `design/hinh-anh/gene/<NHÓM>.json` (vd `CB.json`, `NH.json`). Mỗi file là một mảng JSON, có thể ghép nhiều lần trả lời.
3. Chạy `pnpm hinh`: lệnh này kiểm tra từng gene, báo lỗi, ghi lại danh sách gene còn thiếu vào CSV, rồi xuất `config/visuals.json` cho client.
4. Bộ vẽ trên client (giai đoạn 3) đọc `config/visuals.json`.

## 12. Hình lắp ghép (T34, đang làm)

Hướng mới cho sinh vật: **1 khung thân + mảnh ghép 2D vẽ tay theo slot + màu**, thay dần người que vẽ bằng code. Kế hoạch đầy đủ: `docs/viec-can-lam/T34-quai-lap-ghep.md`. Bộ vẽ que ở các mục trên vẫn chạy trong game cho tới GĐ 4 của T34.

| Thứ | Ở đâu |
|---|---|
| Danh mục 87 mảnh (slot, lớp, gene kích hoạt theo mã, họ khung, mặc định khung, giai đoạn vẽ) | `design/hinh-anh/manh-ghep-danh-sach.csv` → `pnpm parts` → `config/parts.json` |
| Khung (dáng → K1…K5), cấm ghép, quạt cổ, số đầu, đột biến hình | `design/nguon/extra.py` (`CHASSIS`, `PART_BANS`, `NECK_FAN`…) → sheet Khung thân → `config/chassis.json` |
| 9 nguyên tố, màu, bộ phận nhà của gene | `extra.py` (`ELEMENTS`, `GENE_ELEMENT`) → sheet Nguyên tố + cột Nguyên tố/Bộ phận nhà trong sheet Gene → `config/elements.json` |
| Bộ chọn hình | `resolveParts(gene, ctx, { undead, boss, look })` trong `packages/shared/src/parts.ts`; khóa cache `partsKey()` |
| Trang xem mảnh | `pnpm xem-manh` → `design/hinh-anh/xem-manh.html` (mở thẳng bằng trình duyệt) |
| Tờ mẫu khung + prompt vẽ | `design/hinh-anh/to-mau-khung.png`, `design/hinh-anh/prompt-manh-ghep.md` |
| Ảnh mảnh khi đã vẽ | `design/hinh-anh/manh/<slot>/<mã mảnh>/<đoạn>-line.png`, `-tint.png`, `-fixed.png` (tuỳ chọn) + `part.json` |

**Cú pháp cột "Gene kích hoạt":** các cách cách nhau bằng ` | `; một cách cần nhiều gene thì nối bằng ` + `; mỗi gene ghi `MÃ Tên` (tên phải khớp mã, `pnpm parts` kiểm tra); `@tudia` = chỉ Thú Tử Địa. Ô trống = chỉ là mảnh mặc định của khung ghi ở cột "Mặc định khung".

**Thêm mảnh mới:** thêm một dòng CSV (mã mảnh chữ thường, không đổi mã đã dùng) → `pnpm parts` → nếu cần gene mới thì thêm cuối nhóm trong `design/nguon/genes2.txt` → `python3 build.py` → `pnpm run config`.

# Quy tắc hình ảnh gene

Áp dụng cho 283 gene cần vẽ (loại **Bộ phận** và **Hình ảnh**, trừ 4 gene nền đã có sẵn trong bộ xương). Gene Vô hình không vẽ.
Kiểu dữ liệu và bộ kiểm tra nằm ở `packages/shared/src/visual.ts`. Ví dụ mẫu: `design/hinh-anh/mau.json`.

## 1. Nguyên tắc chung

1. Người que vẽ hoàn toàn bằng code (đường, hình tròn, đa giác), **không dùng ảnh**. Mỗi gene là một đoạn JSON mô tả cách vẽ.
2. Hình đến từ gene **đang hiệu lực**: gene ẩn, gene thiếu điều kiện tiên quyết hay gene bị xung đột che thì không vẽ.
3. Con người que nền luôn có: đầu tròn, thân một nét, 2 tay 2 khớp, 2 chân 2 khớp, mắt chấm. Đó là các gene nền (Thân chuẩn, Tay que, Chân que, Mắt que) và **không cần** JSON.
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

## 3. Lớp vẽ (từ sau ra trước)

`shadow` → `back` (cánh, đuôi, mai) → `farLimb` (tay chân phía xa) → `body` (thân, giáp, vảy) → `nearLimb` (tay chân phía gần) → `head` (sừng, tai, nanh, mắt) → `front` (hào quang, vũ khí cầm tay) → `fx` (lửa, khói, lấp lánh).

## 4. Một gene được mô tả bằng gì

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

## 5. Quy tắc theo nhóm

- **Hình thể (HT):** chủ yếu là `skeleton.scale` và `pose`. Thân to/nhỏ dùng `scale target "all"`; thân gầy hay vạm vỡ đổi `style.width` (độ dày nét thân) và `scale target "body"` theo x.
- **Chi và bộ phận (CB):** chủ yếu là `parts` hoặc `addLimb`. Tai, cánh, móng thì `pair: true`. Sừng, nanh, mỏ gắn `head`/`mouth` với `follow: true`.
- **Phòng thủ (PT):** giáp, vảy, mai thì dùng `style.pattern` (`scales` `cracks` `fur`) cộng 1 part lớn ở `back` nếu có mai.
- **Vũ khí sinh học (VK):** part nhỏ ở `handL/R`, `mouth`, `back`. Hoạt ảnh `attack` nếu có đòn bắn.
- **Ngoại hình (NH):** màu thì chỉ dùng `style.line`/`fill`. Hoa văn dùng `style.pattern`. Dáng đi dùng `anim`.
- **Tính cách (TK), Xã hội (XH):** chỉ `pose` và `anim` **nhẹ** (lean ≤ 10°, amp nhỏ). Không thêm part.
- **Gene lỗi (GL):** `anim` (run, giật) hoặc `style` (nhạt màu, `jitter`), méo bộ xương nhẹ bằng `scale`.
- **Biến đổi đặc biệt (BD), Huyền thoại (HY), Phép (PP):** được dùng `fx` và `glow`. Đây là nhóm duy nhất nên có fx nổi bật.

## 6. Bậc trong cùng dòng

Mỗi bậc là một mã gene riêng (vd Thân cao HT005 → Thân cao lớn HT006 → Thân khổng lồ HT007 → Thân titan HT008). Bậc sau **giữ cùng hình dạng** với bậc trước và chỉ **to hơn, dài hơn, đậm hơn hoặc thêm một chi tiết**. Gợi ý hệ số theo bậc: 100% → 130% → 160% → 200%. Mỗi con chỉ hiện bậc cao nhất của dòng.

## 7. Gộp nhiều gene trên một con

Hàm `composeVisual` thực hiện các bước sau:

1. Xếp gene theo **độ hiếm tăng dần**; bằng nhau thì giữ thứ tự gene. Gene đứng sau ghi đè gene đứng trước.
2. `style`: mỗi thuộc tính lấy giá trị của gene ưu tiên cao nhất. **Chỉ 1 hoa văn.**
3. `pose`: `stance` lấy của gene ưu tiên cao nhất; `lean`, `headTilt`, `armsSpread` thì cộng dồn.
4. `anim`: cộng dồn; cùng loại, cùng lúc, cùng mục tiêu thì giữ cái có biên độ lớn hơn.
5. `fx`: tối đa **2**, lấy của gene hiếm nhất.
6. `skeleton`: áp tất cả theo thứ tự `removeLimb` → `addLimb` → `segments` → `scale` (scale nhân dồn).
7. Bộ phận gắn vào chi đã bị bỏ (vd móng chân khi có Không chân) thì không vẽ.

## 8. Giới hạn (để vẽ hàng nghìn con)

- Mỗi gene: tối đa **4 parts** và **12 shapes**. Tọa độ trong −80 … 80.
- Mỗi con: tối đa khoảng 80 shapes; vượt thì bỏ part của gene ít hiếm nhất.
- Trên bản đồ thu nhỏ chỉ vẽ bộ xương, màu và các part có `"far": true` (mỗi gene tối đa 1). Hãy đặt `far` cho bộ phận nhận dạng chính (cánh, mai, sừng lớn).
- Không dùng ảnh, chữ hay gradient phức tạp.

## 9. Quy trình

1. Đưa `design/hinh-anh/prompt-chatgpt.md` cho ChatGPT, kèm khoảng 20–25 dòng từ `design/hinh-anh/danh-sach-gene-hinh.csv` mỗi lần.
2. Lưu kết quả vào `design/hinh-anh/gene/<NHÓM>.json` (vd `CB.json`, `NH.json`). Mỗi file là một mảng JSON, có thể ghép nhiều lần trả lời.
3. Chạy `pnpm hinh`: lệnh này kiểm tra từng gene, báo lỗi, liệt kê gene còn thiếu, rồi xuất `config/visuals.json` cho client.
4. Bộ vẽ trên client (giai đoạn 3) đọc `config/visuals.json`.

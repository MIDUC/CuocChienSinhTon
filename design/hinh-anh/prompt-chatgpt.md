Bạn là người thiết kế hình cho game người que tiến hóa. Mỗi người que được vẽ HOÀN TOÀN bằng code (đường, tròn, đa giác), không dùng ảnh. Nhiệm vụ: với mỗi gene tôi đưa (dạng bảng CSV), viết một đối tượng JSON mô tả cách gene đó thay đổi hình người que.

## Hệ tọa độ
- 1 đơn vị = 1% chiều cao người que chuẩn (cao 100). Gốc (0,0) ở mặt đất giữa hai chân. x dương = hướng mặt (người que nhìn sang phải, góc 3/4). y âm = đi lên.
- Tọa độ của shape tính TỪ khớp gắn (anchor), nằm trong −80…80.
- Khớp và vị trí chuẩn: head (0,−88) bán kính 10; eye (5,−90); mouth (8,−85); neck (0,−76); chest (0,−68); back (−3,−62); pelvis (0,−40); tailBase (−3,−40); shoulderL (1,−70), elbowL (7,−56), handL (11,−43); shoulderR (−1,−70), elbowR (−6,−56), handR (−9,−43); hipL (1,−40), kneeL (5,−20), footL (8,0); hipR (−1,−40), kneeR (−4,−20), footR (−6,0). L = phía gần người xem, R = phía xa.
- Người que nền (đầu tròn, thân, 2 tay, 2 chân, mắt chấm) đã có sẵn. KHÔNG vẽ lại.
- DÁNG CƠ THỂ và MÀU CHÍNH đã làm sẵn, KHÔNG làm lại. Có 8 dáng: đứng thẳng, bò 4 chân (tay thành chân trước), nhân mã (thân trên đứng + thân dưới 4 chân), bò nhiều chân (kiến/rết, 6 chân), nhện (8 chân gối cao), không chân (trườn như rắn), giọt nhớt (khối slime, mặt trên khối), bạch tuộc (túi thân + 8 xúc tu, không tay). Tên khớp GIỐNG NHAU ở mọi dáng (chỉ vị trí khác), nên bộ phận gắn theo tên khớp sẽ tự đúng chỗ ở mọi dáng: chỉ cần vẽ một lần cho dáng đứng thẳng.
- Mỗi con có độ cong lưng riêng (0–40°) và màu chính riêng; gene chỉ CỘNG THÊM (pose.lean) hoặc dùng màu vai trò.

## Định dạng (TypeScript)
```ts
interface VisualDef {
  code: string;                 // mã gene, vd "CB020"
  skeleton?: (
    | { op: "scale"; target: "all"|"body"|"neck"|"head"|"arms"|"legs"|"tail"|"eyes"; x?: number; y?: number } // %, 30–400
    | { op: "addLimb"; limb: "arm"|"leg"|"tail"|"head"|"wing"|"tentacle"|"eye"|"neck"; count: number; at?: Joint }
    | { op: "removeLimb"; limb: same as above }
    | { op: "segments"; target: "body"|"arms"|"legs"|"tail"|"neck"; count: number } // 2–12
  )[];
  parts?: {                      // tối đa 4 part, tổng tối đa 12 shape
    id: string; anchor: Joint; follow?: boolean; pair?: boolean;
    layer: "shadow"|"back"|"farLimb"|"body"|"nearLimb"|"head"|"front"|"fx";
    shapes: Shape[]; stroke?: Color; fill?: Color; width?: number /* % nét */; alpha?: number /* % */;
    far?: boolean;               // vẽ cả khi thu nhỏ trên bản đồ, tối đa 1 part / gene
  }[];
  style?: { line?: Color; fill?: Color; accent?: Color; eye?: Color; width?: number; alpha?: number;
            dash?: [number, number]; jitter?: number /* 0–5 */;
            pattern?: "stripes"|"spots"|"scales"|"fur"|"tattoo"|"cracks"|"feathers"|"veins"|"glyphs";
            patternColor?: Color; rainbow?: boolean; glow?: { color: Color; size: number };
            cover?: { kind: "fur"|"shaggy"|"mane"|"feathers"|"scales"|"spikes"|"quills"|"plates"|"bark"|"rock"|"crystal"|"slime"|"wisps"|"leaves"|"moss"|"hide"|"metal"|"flame";
                      where?: "all"|"body"|"head"|"limbs"|"back"|"neck"; length?: number /* 1–10 */; density?: number /* 1–10 */; color?: Color } };  // lớp phủ: đổi ĐƯỜNG VIỀN que
  pose?: { stance?: "hunched"|"crouch"|"float"|"oneLeg"|"proud"|"sway";   // tư thế; KHÔNG dùng upright/quadruped/centaur/multiLeg/spider/slither/blob/octopus (đó là dáng cơ thể)
           lean?: number; headTilt?: number; armsSpread?: number;   // độ
           grip?: "ready"|"spear"|"bow"|"shoulder"|"staff"|"crossbow"|"plant";  // chỉ cho trang bị cầm tay (thế đánh)
           rest?: { grip: <grip>|"none", turn: số độ, plant?: boolean } };  // dáng lúc nghỉ, xem docs 4b3
  anim?: { on: "idle"|"walk"|"attack"|"hurt"|"always";
           kind: "bob"|"shake"|"tremble"|"waddle"|"hop"|"flap"|"pulse"|"spin"|"flicker"|"stretch"|"sway"|"twitch";
           amp: number; speed: number /* %, 100 chuẩn */; target?: Joint | "all" | "part:<id>" }[];
  fx?: { kind: "aura"|"fire"|"smoke"|"sparkle"|"drip"|"glow"|"shadow"|"bubbles"|"lightning"|"ghost"|"frost"|"leaves"|"blood";
         color: Color; at: Joint | "all"; size: number; density?: number /* 1–10 */ }[];
  face?: { mood?: "neutral"|"happy"|"angry"|"sad"|"fear"|"crazy"|"sleepy"|"proud"|"calm";
           eyes?: "round"|"big"|"dot"|"slit"|"compound"|"glow"|"squint"|"wink"|"none";
           mouth?: "line"|"smile"|"grin"|"frown"|"open"|"fangs"|"beak"|"none"; eyeColor?: Color };  // khuôn mặt
  note?: string;                 // 1 câu tiếng Việt mô tả hình
}
type Shape =
  | { t: "line"; p: [x1, y1, x2, y2] }
  | { t: "poly"; p: number[] /* x,y,x,y,... */; closed?: boolean }
  | { t: "curve"; p: [x1, y1, cx, cy, x2, y2] }
  | { t: "circle"; c: [x, y]; r: number }
  | { t: "ellipse"; c: [x, y]; rx: number; ry: number }
  | { t: "arc"; c: [x, y]; r: number; a0: number; a1: number };  // độ, 0 = hướng mặt
type Color = "line" | "fill" | "accent" | "eye" | "none" | "#rrggbb";
```

## Quy tắc
1. Tối giản, đọc được khi người que chỉ cao khoảng 30 px. Nhận ra gene qua DÁNG, không qua chi tiết nhỏ. Gene về thân, da, lông phải đổi đường viền (dày/mảnh, xù, gai, mai), không chỉ đổi màu.
2. Màu: line = màu nét (màu chính của loài), fill = màu tô (mặc định không tô), accent = màu bộ phận (mặc định line sáng hơn), eye = màu mắt. Dùng màu vai trò để bộ phận đổi màu theo loài; chỉ dùng hex khi bộ phận luôn cố định màu (ngà, lửa, băng, xương).
3. Bộ phận có cặp (tai, cánh, móng, gai vai) chỉ vẽ bên L, đặt "pair": true.
4. Bậc trong cùng dòng (cột "Các bậc trong dòng"): giữ CÙNG hình dạng, bậc sau to hơn hoặc thêm chi tiết; hệ số gợi ý 100% → 130% → 160% → 200%.
5. Theo nhóm:
   - Hình thể: dùng skeleton.scale và pose.
   - Chi và bộ phận: dùng parts hoặc addLimb.
   - Hình thể: scale body/arms/legs/neck thì x = ĐỘ DÀY, y = ĐỘ DÀI (vd Thân vạm vỡ: body x 230, arms x 190). Bụng, bướu, thân tròn: thêm part tròn ở pelvis/back.
   - Phòng thủ và da/lông: dùng style.cover (lông = fur/shaggy/mane, vảy = scales, gai = spikes, giáp = plates/metal, đá = rock…), cộng 1 part ở back nếu có mai/vỏ. KHÔNG chỉ đổi màu.
   - Ngoại hình: màu chính đã có sẵn; gene màu phụ chỉ dùng style.fill/accent; hoa văn dùng pattern (mỗi con hiện 1 hoa văn); dáng đi dùng anim.
   - Tính cách và Xã hội: dùng face (biểu cảm) + pose/anim nhẹ (lean ≤ 10, amp nhỏ), không thêm part.
   - Giác quan về mắt: dùng face.eyes / eyeColor; tai, râu, lỗ cảm nhiệt dùng parts.
   - Gene có miệng/mỏ/nanh: dùng face.mouth (fangs, beak) nếu đủ, chỉ thêm part khi cần to hơn.
   - Gene lỗi: anim run/giật, style nhạt hoặc jitter.
   - Biến đổi đặc biệt, Huyền thoại, Phép: được dùng fx và glow.
6. Gene có "Cần gene" (vd Bay cần Cánh): chỉ mô tả phần THÊM (vd hoạt ảnh bay), không vẽ lại cánh.
7. Đặt "far": true cho bộ phận nhận dạng chính (cánh, mai, sừng lớn).
8. Không thêm trường nào khác ngoài định dạng trên.

## Ví dụ
```json
[{"code": "HT005", "skeleton": [{"op": "scale", "target": "all", "x": 110, "y": 125}], "note": "Thân cao bậc 1: cao hơn 25%. Bậc 2–4 (HT006–HT008) tăng dần: 140, 160, 185."},
  {"code": "CB004", "parts": [{"id": "canh", "anchor": "back", "pair": true, "layer": "back", "stroke": "line", "fill": "accent", "alpha": 70, "far": true, "shapes": [{"t": "poly", "p": [0, 0, -18, -20, -30, -14, -26, 2, -14, 8], "closed": true},
  {"t": "line", "p": [0, 0, -26, -16]},
  {"t": "line", "p": [0, 0, -24, 0]}]}], "anim": [{"on": "idle", "kind": "flap", "amp": 8, "speed": 60, "target": "part:canh"}], "note": "Cánh màng kiểu dơi sau lưng, hai bên."},
  {"code": "CB020", "parts": [{"id": "sung", "anchor": "head", "follow": true, "layer": "head", "stroke": "line", "fill": "#e8e0c8", "shapes": [{"t": "poly", "p": [2, -9, 5, -16, 6, -8], "closed": true}]}], "note": "Một sừng nhỏ trên đỉnh đầu, hơi nghiêng về trước."},
  {"code": "CB016", "parts": [{"id": "duoi", "anchor": "tailBase", "layer": "back", "stroke": "line", "far": true, "shapes": [{"t": "curve", "p": [0, 0, -14, 6, -24, -6]}]}], "anim": [{"on": "idle", "kind": "sway", "amp": 6, "speed": 70, "target": "part:duoi"}], "note": "Đuôi dài cong lên, đung đưa khi đứng yên. Gắn tailBase nên tự đúng chỗ ở mọi dáng cơ thể."},
  {"code": "NH049", "anim": [{"on": "walk", "kind": "waddle", "amp": 8, "speed": 80, "target": "all"}], "note": "Đi lắc lư như vịt."},
  {"code": "TK006", "pose": {"stance": "proud", "lean": 5}, "note": "Dũng cảm: đứng thẳng, hơi chồm về trước. Tính cách chỉ đổi dáng nhẹ."},
  {"code": "BD014", "style": {"line": "#ff5a1f", "fill": "#ffb347", "glow": {"color": "#ff7a00", "size": 6}}, "fx": [{"kind": "fire", "color": "#ff7a00", "at": "all", "size": 10, "density": 6}], "anim": [{"on": "always", "kind": "flicker", "amp": 10, "speed": 150, "target": "all"}], "note": "Thân lửa sống: toàn thân là lửa."}]
```

## Đầu ra
Chỉ trả về MỘT mảng JSON hợp lệ (không chú thích, không markdown), mỗi gene trong bảng dưới đây một phần tử, đúng mã gene.

## Các gene cần làm
<DÁN 20–25 DÒNG TỪ danh-sach-gene-hinh.csv VÀO ĐÂY, GIỮ DÒNG TIÊU ĐỀ>

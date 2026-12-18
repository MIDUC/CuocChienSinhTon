# T26: Vẽ hình công trình và tổ sinh vật (giao ChatGPT)

**Người làm:** ChatGPT. Làm cùng hoặc ngay sau T25 (lưới 10×10 ô nhỏ).
**Đầu ra:** mỗi công trình và mỗi loại tổ là **một file SVG** vẽ bằng code, đặt ở `design/hinh-anh/cong-trinh/<MÃ>.svg`.
**Không dùng ảnh bitmap** (PNG/JPG/WebP), không nhúng ảnh base64, không dùng font ngoài.

Cách giao: dán nguyên phần **"Lời nhắn cho ChatGPT"** bên dưới vào ChatGPT. Mỗi lượt xin 3 đến 4 công trình để ChatGPT không cắt ngắn.

---

## Lời nhắn cho ChatGPT

Bạn là hoạ sĩ cho một game nuôi sinh vật người que tiến hoá, góc nhìn isometric, phong cách **anime chibi nhẹ nhàng** (giống game nông trại anime: màu pastel tươi, viền đậm mềm, tô 2 tông kiểu cel-shading, có điểm sáng bóng, đáng yêu). Hãy vẽ mỗi công trình thành **một file SVG** thuần theo đúng quy cách dưới đây.

### Quy cách kỹ thuật (bắt buộc)

1. **Kích thước theo hạng.** Công trình đứng trên một khối ô vuông nhìn isometric (hình thoi tỉ lệ 2:1):

   | Hạng | Khối ô | `viewBox` | Hình thoi đế (4 đỉnh) |
   |---|---|---|---|
   | Thường | 3×3 | `0 0 240 240` | trên (120,120), phải (240,180), dưới (120,240), trái (0,180) |
   | Đặc biệt | 4×4 | `0 0 320 320` | trên (160,160), phải (320,240), dưới (160,320), trái (0,240) |
   | Huyền thoại | 5×5 | `0 0 400 400` | trên (200,200), phải (400,300), dưới (200,400), trái (0,300) |

   - Đế công trình nằm **trong** hình thoi đế, chạm gần 4 đỉnh.
   - Phần nhô lên (mái, tháp, cây, tượng) dùng nửa trên của khung. Không vẽ ra ngoài `viewBox`.
   - Gốc `(0,0)` ở góc trên trái như SVG thường.
2. **Ánh sáng** chiếu từ **trên bên trái**:
   - Mặt trái sáng, mặt phải tối hơn khoảng 25%.
   - Đổ bóng mềm hình elip mờ (`opacity` 0.18 đến 0.25, màu `#1d2540`) lệch xuống phải trên đế.
3. **Nét viền** màu `#3b4466`, dày 2 đến 3 với `stroke-linejoin="round"` và `stroke-linecap="round"`. Chi tiết nhỏ bên trong dày 1 đến 1.5.
4. **Tô 2 tông:**
   - Mỗi khối có màu nền và một mảng tối (cùng sắc, tối hơn) ở phía khuất sáng.
   - Thêm 1 đến 2 vệt sáng trắng `opacity` 0.5 đến 0.7 ở mép trên trái.
   - Được dùng tối đa 2 `linearGradient`, không dùng `filter`, `mask`, `blur`, `pattern` hay `<image>`.
5. **Nhẹ:**
   - Mỗi file **dưới 8 KB**, tối đa 60 phần tử.
   - Toạ độ làm tròn 1 chữ số thập phân.
   - Không có comment, `metadata`, `id` thừa hay thuộc tính Inkscape.
6. **Dễ đọc khi nhỏ.** Trên bản đồ, công trình thường chỉ rộng khoảng 60 px, nên phải nhận ra **qua dáng tổng thể và 1 màu nhấn**, không dựa vào chữ hay chi tiết li ti. **Không viết chữ** trong hình.
7. **Bảng màu gợi ý:**
   - Nền và đá: `#fff4e0` kem, `#c7c2dc` đá tím nhạt, `#9d97b8` đá tối.
   - Gỗ: `#c98a5a` gỗ, `#9b6b4a` gỗ tối.
   - Cây: `#7fd48a` lá, `#48a866` lá tối.
   - Nước: `#8fd3ff` sáng, `#4a9ad0` tối.
   - Nhấn: `#ff8fa3` hồng, `#ffe36e` vàng, `#b06ad6` tím.
   - Công trình "xấu" (dịch bệnh, hiến tế, xác) dùng `#6b8f5a` xanh rêu, `#7a3a5a` tím đỏ, `#3b3448` tối. Vẫn phải dễ thương, **không ghê rợn, không máu me**.
8. Mỗi hạng có **dấu hiệu nhận biết**:
   - **Thường:** đế đất hoặc đá đơn giản.
   - **Đặc biệt:** đế đá lát có viền và 2 đến 4 cột hoặc đèn nhỏ ở góc.
   - **Huyền thoại:** đế bậc thềm 2 tầng, có hào quang mờ (vòng elip vàng `opacity` 0.25 sau công trình) và 3 đến 5 đốm sáng lấp lánh hình sao 4 cánh.
9. Trả về **chỉ mã SVG**, mỗi file trong một khối ```svg riêng, có tiêu đề là tên file (vd `CT004.svg`).

### Danh sách công trình cần vẽ

Mỗi dòng gồm mã, tên, hạng và cỡ, công dụng (để hiểu ý nghĩa), rồi mô tả hình.

#### Hạng Thường (3×3, `viewBox 0 0 240 240`): công trình người que tự xây bằng gỗ, đá, xương

Phong cách mộc mạc, thủ công, như do người que tự dựng.

- **XD001 Hang Ổ:** tăng sức chứa ô.
  - Một gò đất tròn phủ cỏ, cửa hang vòm có khung gỗ.
  - Có một tấm thảm lá trước cửa.
- **XD002 Kho Hạt:** giữ thức ăn dư qua mùa đông.
  - Một chòi gỗ nhỏ dựng trên 4 chân cột.
  - Mái rơm, cạnh chòi có bao hạt căng tròn và vài hạt rơi ra.
- **XD003 Giếng Đá:** thêm nước.
  - Giếng tròn bằng đá cuội, có khung gỗ, mái nhỏ và gàu treo dây.
  - Mặt nước xanh lấp lánh.
- **XD004 Ruộng Cỏ:** cỏ mọc nhanh hơn.
  - Ba luống đất nâu song song, trên luống có mầm xanh và vài cây cỏ cao.
  - Có hàng rào que thấp và một con bù nhìn nhỏ.
- **XD005 Bãi Đá Lát:** đi nhanh, di cư nhanh.
  - Một sân đá lát phẳng gồm các phiến đá đa giác màu kem và xám.
  - Có cọc mốc chỉ đường bằng gỗ, mũi tên vẽ bằng hình, không có chữ.
- **XD006 Hàng Rào Gai:** gây sát thương kẻ tấn công.
  - Một vòng hàng rào cọc gỗ vót nhọn, đan bụi gai có hoa đỏ nhỏ.
  - Có cổng ở giữa.
- **XD007 Tháp Canh:** phát hiện kẻ săn, tăng phòng thủ.
  - Tháp gỗ cao 3 tầng thang, chòi canh mái nhọn trên đỉnh.
  - Treo một lá cờ hồng và một cái tù và.
- **XD008 Lò Rèn Xương:** rèn trang bị.
  - Lò đá có miệng lửa cam, ống khói bốc khói.
  - Đe đá phía trước, kệ treo vài món vũ khí bằng xương to tròn.
- **XD009 Lều Thuốc:** làm thuốc gene.
  - Lều vải tím có ngôi sao trên đỉnh.
  - Trước lều có nồi thuốc xanh bốc bong bóng, kệ lọ thuốc nhiều màu và bó thảo dược treo.

#### Hạng Đặc biệt (4×4, `viewBox 0 0 320 320`): công trình thần ban, có phép

- **CT003 Hố Xác:** giữ xác lâu cho loài ăn xác.
  - Một hố đất tròn, bờ đá cuội.
  - Trong hố có vài khúc xương trắng to tròn kiểu hoạt hình và một bông nấm nhỏ màu tím.
  - Có 2 con ruồi chibi (chấm tròn có cánh) bay phía trên.
- **CT004 Suối Nguồn:** tăng hồi máu.
  - Một vòng đá tròn quanh mặt nước xanh trong.
  - Giữa nước có tia nước phun nhỏ dạng giọt, 2 lá sen và một bông sen hồng.
  - Nước có vệt sáng cong.
- **CT006 Kho Gene:** lưu mẫu gene.
  - Một chòi tròn mái vòm kính xanh nhạt.
  - Trong vòm thấy một chuỗi xoắn ADN màu hồng và vàng.
  - Cửa gỗ nhỏ và bậc đá.
- **CT008 Đá Phong Ấn:** khoá một gene.
  - Một tảng đá dựng đứng hơi nghiêng, khắc vòng tròn ký hiệu phát sáng tím.
  - Quấn quanh đá là sợi dây thừng có bùa giấy (không có chữ, chỉ hình vuông nhỏ).
- **CT011 Tượng Tổ Tiên:** tăng sĩ khí.
  - Tượng đá một người que đầu tròn đứng giơ tay lên trời, trên bệ vuông.
  - Có vòng hoa hồng quàng cổ tượng.
  - Trước bệ có 2 ngọn nến nhỏ.
- **CT012 Tổ Ấp:** tăng tỉ lệ sinh.
  - Một tổ rơm tròn to đan bằng các vệt cong vàng nâu.
  - Trong tổ có 3 quả trứng pastel (hồng, xanh, vàng), một quả có vết nứt hình zig-zag.
  - Có 1 trái tim nhỏ bay trên.
- **CT017 Mồi Nhử:** bẫy dụ loài săn mồi.
  - Một khúc thịt hoạt hình (đùi gà có xương) đặt trên đĩa đá.
  - Phía sau là cái lồng gỗ dựng nghiêng chống bằng que, kiểu bẫy cổ điển.

- **CT002 Đàn Hiến Tế:** hiến 1 con để truyền gene.
  - Bệ đá tròn 2 bậc, giữa là phiến đá phẳng có vòng ký hiệu phát sáng xanh ngọc.
  - 4 cột đá thấp ở 4 góc, trên mỗi cột có ngọn lửa xanh nhạt hình giọt.
  - Không có máu, không có xác.
- **CT005 Lò Lai Ghép:** ghép hai loài.
  - Một lò gạch tròn mái chóp có ống khói.
  - Phía trước là hai ống dẫn cong (một hồng, một xanh) chảy vào một bình thuỷ tinh to ở giữa, trong bình có chất lỏng tím lấp lánh.
- **CT007 Tháp Bức Xạ:** tăng đột biến.
  - Tháp kim loại mảnh hình chóp, đỉnh là quả cầu xanh lá phát sáng.
  - Quanh quả cầu có 2 vòng tròn đồng tâm mờ.
  - Chân tháp 3 càng, cỏ quanh chân hơi lạ (lá xanh neon).
- **CT009 Đấu Trường:** đánh tập lấy kinh nghiệm.
  - Sân tròn lát đất sáng, viền hàng rào gỗ thấp.
  - 2 lá cờ tam giác (hồng và xanh) cắm đối diện nhau.
  - Ở giữa có hình nộm rơm tập đánh.
- **CT013 Hầm Ngủ Đông:** con trong hầm không già, không đói.
  - Một gò đất phủ tuyết, có cửa hầm gỗ tròn kiểu hobbit màu xanh dương nhạt.
  - Trên gò có ống thông hơi bốc 3 chữ "z" nhỏ. Đây là ngoại lệ duy nhất được dùng ký hiệu, nhưng phải vẽ bằng nét, không dùng `<text>`.
  - Có vài bông tuyết.
- **CT015 Tháp Dịch Bệnh:** gây bệnh cho kẻ địch.
  - Tháp gỗ cong vẹo, đỉnh là cái vạc tròn bốc bong bóng xanh rêu.
  - Có dây leo nấm tím quấn quanh thân tháp.
  - Phải trông tinh nghịch, không đáng sợ.
- **CT016 Đá Thời Tiết:** cố định mùa trên ô.
  - Bốn phiến đá nhỏ xếp vòng quanh một cột đá cao ở giữa.
  - 4 phiến mang 4 biểu tượng mùa bằng hình: hoa anh đào hồng, mặt trời vàng, lá phong cam, bông tuyết trắng.
  - Đỉnh cột có viên đá cầu vồng.

#### Hạng Huyền thoại (5×5, `viewBox 0 0 400 400`)

- **CT001 Cây Thần:** sinh thức ăn cho mọi chế độ ăn.
  - Một cây cổ thụ khổng lồ, tán tròn nhiều tầng xanh ngọc.
  - Trên tán treo trái phát sáng nhiều màu (đỏ, vàng, tím), rễ to bám trên đế bậc thềm.
  - Có các đốm sáng lơ lửng và hào quang vàng phía sau tán.
- **CT010 Lăng Mộ Anh Hùng:** giữ linh hồn anh hùng.
  - Một đền đá trắng mái cong kiểu đền Á Đông, 2 tầng mái màu xanh ngọc viền vàng.
  - Trước cửa có 2 đèn lồng đá, trên mái có ngôi sao vàng.
  - Có 3 đốm linh hồn tròn xanh nhạt bay lên.
- **CT014 Cổng Di Cư:** chuyển con giữa các ô xa nhau.
  - Một cổng vòm đá cao trên đế bậc thềm, lòng cổng là xoáy năng lượng tím hồng (các vòng xoắn cong lồng nhau).
  - Trên đỉnh vòm có viên pha lê.
  - Hai bên chân cổng có dây leo hoa.

### Cấp độ công trình (hình theo cấp)

Không vẽ lại cả hình cho mỗi cấp, để game vẫn nhẹ.

- **Bản thường** `<MÃ>.svg` dùng cho mọi cấp trừ cấp cuối. Game tự thêm sao cấp nhỏ ở góc.
- **Bản cấp tối đa** `<MÃ>-max.svg` cùng `viewBox` với bản thường. Đây là bản to đẹp hơn: thêm tầng, thêm cờ hoặc đèn, vật liệu quý hơn (đá thành đá trắng viền vàng, gỗ thành gỗ sơn). Cấp tối đa là 3 với hạng thường, 4 với đặc biệt, 5 với huyền thoại.

### Tổ của sinh vật (sinh vật tự xây, khác nhau theo loài, có 3 cấp)

Mỗi loại tổ vẽ 3 file theo cấp:

| Cấp | File | Cỡ | `viewBox` | Hình thoi đế |
|---|---|---|---|---|
| 1 | `TO00x-1.svg` | 1×1 | `0 0 80 80` | trên (40,40), phải (80,60), dưới (40,80), trái (0,60) |
| 2 | `TO00x-2.svg` | 2×2 | `0 0 160 160` | trên (80,80), phải (160,120), dưới (80,160), trái (0,120) |
| 3 | `TO00x-3.svg` | 2×2 | `0 0 160 160` | như cấp 2 |

- Cấp 1 dưới 3 KB và tối đa 25 phần tử; cấp 2 và 3 dưới 5 KB.
- Cấp 2 là bản 1×1 to hơn và có thêm chi tiết. Cấp 3 là khu tổ của cả đàn: tổ chính, thêm tổ phụ hoặc kho, có trang trí riêng của loài.

Danh sách tổ:

- **TO001 Tổ cỏ** (loài ăn cỏ, sống đồng cỏ):
  - Cấp 1: một ụ cỏ khô tròn có lỗ cửa tối, vài cọng cỏ dựng ở đỉnh.
  - Cấp 2: ụ cỏ to có bông hoa trắng.
  - Cấp 3: ba ụ cỏ nối nhau bằng lối mòn, có đống hạt dự trữ.
- **TO002 Hang đá** (loài ăn khoáng, sống núi):
  - Cấp 1: đống đá xám có cửa hang vòm tối, rêu trên đỉnh.
  - Cấp 2: thêm pha lê nhỏ cạnh cửa.
  - Cấp 3: vách đá có 2 cửa hang và bậc đá, pha lê tím phát sáng.
- **TO003 Hang xương** (loài ăn thịt):
  - Cấp 1: gò đất nâu có cửa hang, 2 ngà cong dựng hai bên.
  - Cấp 2: thêm sọ thú tròn dễ thương trên đỉnh.
  - Cấp 3: cổng ngà to, hàng rào xương, tảng đá canh gác của thủ lĩnh.
- **TO004 Nhà que** (loài xã hội cao, có gene Xây tổ hoặc Kiến trúc):
  - Cấp 1: lều chóp bằng que gỗ phủ vải kem sọc hồng, có khói bếp.
  - Cấp 2: hai lều và đống lửa trại.
  - Cấp 3: làng nhỏ gồm 3 lều quanh cột tô-tem của đàn và lửa trại.
- **TO005 Tổ trên cây** (loài leo trèo hoặc có cánh, sống rừng):
  - Cấp 1: một cái cây nhỏ có tổ chim tròn trên cành.
  - Cấp 2: nhà gỗ nhỏ trên cây có thang dây.
  - Cấp 3: hai nhà cây nối bằng cầu dây.
- **TO006 Tổ nước** (loài ăn thuỷ sinh hoặc lưỡng cư, ở hồ hay đầm):
  - Cấp 1: một ụ bùn và cành trên mép nước, kiểu tổ hải ly.
  - Cấp 2: ụ to có lá sen.
  - Cấp 3: đập cành nhỏ có hai ụ tổ và vịnh nước con.

### Kiểm tra trước khi gửi (ChatGPT tự kiểm)

- [ ] `viewBox` đúng theo hạng hoặc cỡ, đế nằm trong hình thoi đã cho.
- [ ] Ánh sáng từ trên trái, có bóng đổ elip, viền `#3b4466`.
- [ ] Không có `<image>`, `<text>`, `filter`, `mask`, `blur`, `pattern` hay font ngoài.
- [ ] Dung lượng: dưới 8 KB với công trình, dưới 3 KB với tổ.
- [ ] Thu nhỏ còn 60 px rộng vẫn nhận ra đó là gì.

---

## Phần dành cho người tích hợp (ChatGPT ở vai lập trình, hoặc Claude)

- **Lưu file:**
  - Lưu SVG vào `design/hinh-anh/cong-trinh/`.
  - Thêm lệnh kiểm tra vào `pnpm hinh`: đúng viewBox theo hạng (đọc hạng từ `config/buildings.json`), cỡ file và danh sách thẻ cấm.
- **Client:**
  - Nạp SVG bằng `import.meta.glob("…/cong-trinh/*.svg", { query: "?raw" })`.
  - Chuyển thành `Texture` **một lần** với độ phân giải theo zoom tối đa (×2), rồi dùng lại cho mọi lần vẽ (giống `terrainTexture` trong `game-map.ts`).
- **Vị trí** trên ô lớn theo công thức trong T25 mục 5. Ảnh rộng bằng `N × 19.6` px ở zoom 1 (N là cạnh khối), và đáy hình thoi đế trùng với khối ô nhỏ.
- Trong khi chưa có SVG của công trình nào thì giữ hình tạm hiện tại (nhà nhỏ mái hồng).
- **Xong khi:**
  - Đủ 26 công trình (9 XD + 17 CT), mỗi cái có bản thường và bản `-max`, cùng 18 file tổ (6 loại × 3 cấp), `pnpm hinh` không báo lỗi.
  - Có ảnh chụp một ô có đủ 3 hạng công trình cạnh nhau, đặt vào `docs/anh/`.

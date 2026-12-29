# Bộ lạc tu tiên

Game chính. Luật và API ở `apps/server/src/clan/`, màn hình ở `apps/client/src/clan/`. Bản sinh vật cũ mở bằng `?sinh-vat`. Bản bộ lạc đầu tiên (tính dân theo nhóm) đã bỏ; hai bảng `game_tribes`, `game_tribe_named` còn trong DB nhưng không dùng.

## Xây làng

- Mở **Xây** để tìm thẻ theo tên, ngành hoặc sản phẩm. Có thể gõ không dấu và lọc theo địa hình.
- Chọn thẻ rồi bấm **Xoay** để đặt hướng cho cả lượt. Khi rê chuột hoặc quét, hình mờ và thanh chi phí cho biết các ô đã chọn. Ô không hợp địa hình bị bỏ qua. Quét tối đa 100 ô và không vượt số thẻ.
- Đủ gỗ, đá và thẻ thì các công trình mới xuất hiện ngay. Nếu thiếu vật liệu cho cả lượt, game giữ nguyên kho và bản đồ. Công trình sản xuất vẫn theo nhịp phân người và tính sản lượng mỗi năm.
- Nâng cấp và các việc đã xếp hàng trong bản lưu cũ vẫn theo hàng chờ. Dời và nâng cấp giữ hướng công trình. Nút ⌖ đưa bản đồ về giữa làng.

## Các file

| File | Việc |
|---|---|
| `rules.ts` | **Mọi con số cân bằng**, sửa ở đây |
| `catalog.ts` | Danh sách tĩnh: hệ tu, linh căn, cảnh giới, hàng hóa và giá, công trình, thể chất |
| `people.ts` | Từng người: linh căn, tư chất, nghề, thể chất, di truyền, 4 đời, tuổi thọ |
| `land.ts` | Địa hình, linh mạch, sức của công trình, giá xây |
| `clan.ts` | Trạng thái bộ lạc và một năm (`stepYear`) |
| `cultivate.ts` | Kinh nghiệm, bế quan, đột phá, phát hiện hệ hợp |
| `battle.ts` | Một trận đánh: hàm thuần, cùng seed cùng kết quả |
| `fighters.ts` | Chỉ số, chiêu, chỗ đứng của một người khi ra trận; sức hiển thị |
| `stages.ts` | 5 chương × 10 ải và địch từng ải |
| `army.ts` | Lính, công pháp của bộ lạc, đội đi ải, thương vong, phần thưởng |
| `alchemy.ts` | Luyện đan: lò, đan sư, mẻ đan, uống đan. Công thức là `PILLS` trong `catalog.ts` |
| `books.ts` | Công pháp của bộ lạc, cuốn đang vận, độ thuần thục, viết sách |
| `market.ts`, `market-service.ts` | Chợ đen: luật thuần (khung giá, hạn mức, thương nhân, khớp lệnh) và phần DB |
| `gacha.ts`, `quests.ts` | Quay chung, rương, nhiệm vụ |
| `actions.ts` | Mọi thao tác của người chơi |
| `codec.ts` | Trạng thái ↔ dãy byte lưu trong DB |
| `play.ts`, `report.ts` | Tính bù, dữ liệu màn hình, báo cáo lúc vắng |
| `bot.ts` | Người chơi máy, dùng cho mô phỏng và cho bộ lạc máy trong game |
| `world-service.ts` | Xếp hạng, hàng xóm, tin giang hồ, nuôi bộ lạc máy |
| `store.ts` | Đọc, ghi một bộ lạc trong DB |
| `service.ts` | Khóa, kiểm tra dữ liệu gửi lên |

Dữ liệu công trình, thể chất, công pháp: sửa `cong-trinh-chon.csv`, `the-chat.csv`, `cong-phap.csv` trong `design/bo-lac` rồi chạy `pnpm bo-lac`.

## Một năm (2 giờ thật)

Xếp người quản lý → luyện đan → sản xuất → xây → cướp → ăn → chết → sinh → cưới → người mới đến → tu luyện → phát hiện hệ hợp → dưỡng thương, lính luyện → dân tâm → rương → lên cấp. Vắng tối đa bù 7 ngày thật.

## Dân theo số nhà

- Mỗi gia đình cần một nhà riêng: hết nhà trống thì không ai cưới được, nên không có thêm gia đình sinh con. Người ngoài đến ở nhờ, mỗi nhà nhận một người.
- Ngừng dựng nhà từ ngày 14: dân chững ở khoảng 4,5 người mỗi nhà (267 nhà thì khoảng 1.200 dân) suốt 56 ngày. Dựng tiếp thì hai tuần sau tăng hơn gấp đôi. Trần theo cấp vẫn áp dụng.
- Mất gần hết dân vẫn hồi được: còn 6 người ở ngày 2 thì 7 ngày sau có 197; còn 60 ở ngày 10 thì 7 ngày sau có 485.

## Trận đánh và ải

- Xếp đội, chọn hàng (trước, giữa, sau, sát thủ), rồi hai bên tự đánh, không điều quân. Mỗi người có chiêu nào hồi xong thì dùng chiêu mạnh nhất trước. Công không hơn thủ thì không mất máu.
- Máu còn dưới mức đã chọn (30%, 50% hoặc không lui) thì người đó lui, nghỉ 1 năm. Gục thì 40% chết thật, còn lại nghỉ 3 năm. Nhân vật quay ra không chết.
- Máy chủ tính trận một lần và gửi chỉ số hai bên kèm seed; máy người chơi chạy lại đúng trận đó để chiếu, và tự đánh thử 20 lần để báo % thắng. Vì vậy chỉ số ra trận (đã gồm thể chất) có trong gói `/api/clan/scout` và kết quả trận; sức hiện trên màn hình thì không tính thể chất khi chưa biết hệ hợp.
- Ải thứ 10 của mỗi chương là ải thăng cấp: chưa thắng thì chưa lên cấp (`TIER_NEEDS_TRIAL`). Thắng lần đầu được vàng, bạc, linh thạch, dược liệu và một cuốn công pháp. Đánh lại 3 lần mỗi ngày, thưởng ít hơn.
- Người đúng hệ, đủ cảnh giới và linh căn thì tự học công pháp của bộ lạc. Phẩm Phàm có sẵn.
- Trại luyện nhận người lớn không linh căn, nhiều nhất 20% số người lớn. Mỗi năm mạnh thêm một ít.

**Đề xuất, Duc chưa duyệt** (sửa trong `rules.ts`): máu gấp 3 so với kế hoạch (`HP_PER_BODY = 30`), tự lui mặc định 50% (`RETREAT_DEFAULT`), 40% chết khi gục (`FALL_DEATH_PCT`), số người mỗi đội 5/8/10/12/15 (`TEAM_MAX`), mức thưởng ải.

## Hệ tu

- **Duc chốt 25/12:** bộ lạc không chọn hệ tu. Mỗi người có linh căn, từ 12 tuổi, chọn một trong mười hệ và tu được ngay, không cần chỗ tu. Đổi hệ vẫn phải tu lại từ Luyện Khí tầng 1.
- Chùa, đạo quán và các chỗ tu khác chỉ cộng tốc độ tu cho người cùng hệ: **+30%** (`SITE_SPEED_PCT`, đề xuất) cho số người bằng số chỗ của công trình, cộng dồn với công trình tốc độ tu (tối đa +60%). Chỗ tu chung cộng cho mọi hệ.
- Quay, rương, phần thưởng ải và công pháp Phàm phẩm mở cho cả mười hệ. Nhiệm vụ đầu tiên đổi thành "Có người bắt đầu tu luyện".
- Bộ lạc lưu từ trước chơi tiếp được: danh sách hệ đã chọn vẫn lưu nhưng không còn dùng.

## Tốc độ tu

- **Duc chốt 25/12:** không cần đo linh căn. Linh căn, tư chất và thể chất của mỗi người hiện luôn. Trắc Linh Đài thôi ra từ quay và rương; cái đã đặt vẫn đứng đó nhưng không còn tác dụng. Tu thử để biết hợp hệ cũng không cần nữa.
- **Duc chốt 25/12:** kinh nghiệm mỗi năm = mức cơ bản × tư chất ÷ tư chất chuẩn × hệ số linh căn × hệ số hệ tu × (100% + cộng thêm). Mọi số nằm trong `cau-hinh/tu-luyen.json`, Duc tự sửa rồi chạy `dung-lai.cmd`. Người mới tu ở **Khai Linh**, đủ `khai_linh_can` kinh nghiệm (mặc định 50, khoảng một năm) mới lên Luyện Khí tầng 1.

- **Duc chốt 24/12:** người chỉ số trung bình đi hết Luyện Khí mất 20 năm, Trúc Cơ thêm 70 năm, Kim Đan thêm 180 năm. Thiên tài nhanh hơn. Mốc "Kim Đan đầu tiên quanh ngày 15" không còn dùng.
- Cách hiểu đang dùng: tính lúc tu bình thường, không bế quan, không đan, không công trình cộng tốc độ. Trung bình là tư chất 75, tứ linh căn, tâm pháp Phàm phẩm, tức 57 kinh nghiệm mỗi năm.
- **Đề xuất:** Nguyên Anh 1.500 năm; bế quan +50% và linh thạch thêm +50% (`SECLUSION_PCT`, `STONE_PCT`), tức là nhanh gấp đôi. Mức cũ +350% và +200% làm Kim Đan tới trong khoảng hai ngày.
- Tuổi thọ đủ: người trung bình đầy tầng 10 ở khoảng 33, 105 và 285 tuổi nếu không hỏng đột phá, còn tuổi thọ là 100–130, 200–230, 700–730. Thử 3.000 người trung bình, có tính hỏng và nghỉ: 83% lên Kim Đan (giữa 123 tuổi), 65% lên Nguyên Anh (373 tuổi), 43% lên Hóa Thần (2.209 tuổi). 3% chết già, 54% chết vì thiên kiếp.
- Thiên kiếp: từ Trúc Cơ, mỗi lần đột phá hỏng có 15% chết (`TRIBULATION_DEATH_PCT`). Duc muốn chết nhiều hơn một chút nên tăng từ 10%, cùng lúc chết khi gục trong trận tăng từ 30% lên 40%. Hai con số là đề xuất. Mỗi bộ lạc trong 45 ngày mất khoảng 11 người vì thiên kiếp (trước là 7) và 3 người trong trận (trước là 2).
- Bộ lạc lưu từ trước được đổi kinh nghiệm theo tỉ lệ (bản lưu 5), giữ nguyên cảnh giới và tầng.

## Luyện đan

- Đan Phòng luyện đan kinh nghiệm bốn cảnh giới, Tẩy Tủy (+5 tư chất), Diên Thọ (+30 năm). Đan Các luyện Phá Cảnh Đan (+10% cho lần đột phá kế tiếp). Lò Thủy Đan luyện Hồi Xuân Đan (lành vết thương; loại này mình thêm, kế hoạch chưa có). Lò Hắc Đan và Lò Hỏa Đan vẫn làm "đan thường" để bán.
- Người chơi chọn loại đan cho từng lò, lò luyện tiếp loại đó tới khi đổi. Nguyên liệu lấy từ kho trước các xưởng khác.
- Đan sư là người quản lý lò, phải đã tu luyện và không bế quan. Số lò chạy cùng lúc là 1/2/3/4 từ Bộ lạc tới Tiên triều. Thành công 70/80/90/95% theo cảnh giới đan sư, lò cao cấp và phẩm tốt cộng thêm, Hộ Đan Trận giảm nửa số lần hỏng. Hỏng thì lấy lại nửa nguyên liệu.
- Uống không giới hạn. Đan kinh nghiệm loại cao không dùng được cho người cảnh giới thấp. Tư chất nhờ đan không truyền cho con (`aptUp`).
- Nhiệm vụ tặng thẻ Đan Phòng và Vườn Linh Dược khi lên Bộ lạc, thẻ Đan Các khi lên Đại bộ lạc.

## Công pháp

- Mỗi người vận một tâm pháp và một bộ pháp. Mặc định là cuốn phẩm cao nhất học được, người chơi đổi được. Tâm pháp cộng tốc độ tu, số ghi ở từng cuốn.
- Chiêu tung trong trận thì thuần thục thêm: 10 điểm mỗi trận cộng Ngộ tính/10, tối đa 40. Mốc 100/500/1.500 điểm thì mạnh thêm 15/30/50%. Tàng Kinh Các đang chạy thì nhanh hơn 20%.
- Từ Trúc Cơ viết được sách cho bộ lạc: phẩm 1/2/3/4 mất 12/24/48/96 năm, không vượt cảnh giới người viết, ra một cuốn ngẫu nhiên bộ lạc chưa có của hệ đó. Trong lúc viết thì không tu, không đánh, không quản lý. Xưởng Ngọc Giản đang chạy thì nhanh gấp đôi. Số người viết cùng lúc: 0/1/1/2/3 theo cấp.
- Các con số trên là **đề xuất**, sửa ở `SKILL_*`, `WRITE_*` trong `rules.ts`.

## Chợ đen

- Trả bằng bạc, chỉ bán hàng hóa. Không bán linh thạch, vàng, thẻ, đan có tên, nhân vật. Mở từ Bộ lạc và khi đã chơi đủ 3 ngày.
- Đặt số lượng và giá: có giá tốt hơn thì khớp giá đó trước, theo giá của lệnh đang chờ. Phần chưa khớp thì treo tối đa 3 ngày, hàng hoặc bạc được giữ sẵn. Không thấy tên và không chọn được người mua bán. Không tự khớp với lệnh của mình.
- Chống chuyển của giữa hai tài khoản: giá phải nằm giữa giá mua lại và giá bán của cửa hàng chung (20% tới 200% giá gốc), và mỗi ngày chỉ mua bán được 5.000/30.000/60.000/90.000 bạc từ Bộ lạc tới Tiên triều. Lệnh hủy trong ngày trả lại hạn mức.
- Người bán chịu phí 5%. Công trình buôn bán giảm phí tới 2% và cho treo nhiều hơn 5 lệnh.
- Thương nhân của game bán đắt hơn 30% và mua rẻ hơn 30%, mỗi ngày mỗi món trị giá 100/300/600/1.000 bạc. Càng đông bộ lạc đang chơi thì càng ít hàng, đủ 500 thì nghỉ. Màn hình ghi rõ đâu là thương nhân.
- Khớp lệnh chỉ khóa món hàng đó, không khóa bộ lạc của người kia: phần của họ vào `game_market_inbox` và được nhận khi họ vào game.
- Các con số trên là **đề xuất**, sửa ở `MARKET_*`, `MERCHANT_*` trong `rules.ts`.

## Bộ lạc máy và thế giới chung

Để game đông và có cạnh tranh ngay từ ngày đầu, máy chủ nuôi sẵn một số bộ lạc máy (`NPC_CLANS`).

- **Chơi đúng luật:** `bot.ts` tự xây, quay thẻ, tu luyện, đánh ải bằng đúng các thao tác của người chơi, không được cho thêm gì.
- **Mạnh yếu khác nhau:** bốn kiểu, vào chơi mỗi 6 giờ, 12 giờ, 1 ngày hoặc 2 ngày thật. Tuổi rải đều từ 0 tới 60 ngày, nên người mới hay người cũ đều có đối thủ ngang sức.
- **Luôn có lớp mới:** quá 60 ngày mà không thuộc nhóm 10% mạnh nhất của máy thì giải tán, bộ lạc máy mới lập thế chỗ.
- **Có mặt ở chợ đen:** bán món thừa, mua món thiếu, giá quanh giá gốc, chịu đúng phí và hạn mức. Không tính vào số người khi giảm hàng của thương nhân.
- **Gây áp lực:** bảng xếp hạng theo lực chiến (tổng sức 10 người mạnh nhất) và theo dân số, 5 bộ lạc ngay trên và ngay dưới mình, số bậc lên hay bị vượt so với hôm trước, tin giang hồ (bộ lạc nào lên cấp, ai có Kim Đan đầu tiên).
- **Chưa có:** đánh nhau giữa các bộ lạc, nên bộ lạc máy chưa kéo quân sang được.

Trong database, bộ lạc máy có `game_clans.npc = true`, tài khoản tên `#số`, không ai đăng nhập được. API trả `npc` cho từng dòng. Người chơi thật vắng quá 14 ngày thì ẩn khỏi bảng.

Chi phí: một bộ lạc máy tốn khoảng 0,1 đến 0,3 giây CPU mỗi ngày, nên 200 bộ lạc chưa tới 1 phút CPU mỗi ngày và khoảng 30 MB. Mỗi lúc chỉ một bộ lạc máy chạy, ở luồng riêng.

## Chạy thử

- `pnpm sim:bo-lac 1 60`: xem bộ lạc seed 1 trong 60 ngày thật.
- `pnpm sim:bo-lac quet 12 60`: 12 bộ lạc × 60 ngày. Máy chơi thử vào game 4 lần mỗi ngày, không nạp.

| Mốc (ngày thật) | Sớm nhất | Giữa | Muộn nhất |
|---|---|---|---|
| Bộ lạc | 0,8 | 1,4 | 2,7 |
| Đại bộ lạc | 5,2 | 6,0 | 6,3 |
| Tông tộc | 10,6 | 12,5 | 14,0 |
| Tiên triều | 19,1 | 19,9 | 22,3 |
| Trúc Cơ đầu tiên | 1,1 | 1,3 | 2,1 |
| Kim Đan đầu tiên | 2,2 | 3,9 | 5,3 |
| Nguyên Anh đầu tiên | 6,6 | 8,1 | 11,1 |
| Hóa Thần đầu tiên | 23,8 | 28,6 | 33,6 |

Dân ở mức giữa: ngày 3 có 107, ngày 7 có 245, ngày 14 có 774, ngày 21 có 1.718, ngày 32 có 3.027, ngày 45 có 3.984, ngày 60 có 5.000. Mỗi bộ lạc đánh khoảng 228 trận, qua đủ 50 ải ở khoảng ngày 21. Máy chơi thử có viết sách nhưng không dùng chợ đen.

Đo với 5.000 dân: lưu khoảng 300 KB, tính bù 7 ngày mất 0,8 giây, dữ liệu một lần mở game khoảng 9 KB sau khi nén.

## Màn hình

- `/`: đăng nhập rồi lập bộ lạc. `?choi-thu`: chơi không cần tài khoản, lưu trong trình duyệt.
- `pnpm --filter @gameque/client build:thu` ra `apps/client/dist-thu/`, một trang đứng riêng chạy đúng code mô phỏng của máy chủ.
- `app.ts` là các bảng, `map.ts` là bản đồ Pixi, `art.ts` là hình tạm, `fight.ts` chiếu trận đánh, `source.ts` nối với máy chủ hoặc bản chơi thử.
- Hình thật: đặt ảnh vào `apps/client/src/clan/hinh/` theo mã, ví dụ `BL0006.png` (nền trong, công trình chạm hai mép ngang, đáy ảnh là mép trước của ô). Chưa có ảnh thì game vẽ hình tạm.

## API

Mọi đường dẫn cần đăng nhập. Thao tác kèm `requestId` (uuid); gửi lại cùng mã thì không chạy lần hai.

| Đường dẫn | Việc |
|---|---|
| `GET /api/clan` | Tính bù rồi trả trạng thái; `clan: null` nếu chưa lập |
| `POST /api/clan` `{name}` | Lập bộ lạc |
| `POST /api/clan/act` `{requestId, action}` | Mọi thao tác, xem `ClanAction` trong `actions.ts`; trả `clan` và `result` (món quay ra, kết quả đột phá, tu thử) |
| `GET /api/clan/people?filter&sort&voc&page` | Danh sách dân, 50 người một trang |
| `GET /api/clan/person/:id` | Chi tiết một người |
| `POST /api/clan/scout` `{stage, team, retreat}` | Chỉ số hai bên để đánh thử, không đổi gì |
| `GET /api/clan/market` | Bảng giá tốt nhất từng món, lệnh của mình, hạn mức, phí |
| `POST /api/clan/market` `{requestId, action}` | `{type:"trade", side, good, count, price, post}` hoặc `{type:"cancel", id}` |
| `GET /api/clan/world?board=power\|population` | Bảng xếp hạng 50 hạng đầu, hàng xóm, bậc lên xuống, tin giang hồ |
| `POST /api/clan/seen` `{year}` | Đã xem báo cáo |
| `POST /api/clan/skip` `{requestId, years}` | Tua, chỉ khi bật công cụ chơi thử |

Hệ hợp, tên thể chất, tư chất chưa đo **không bao giờ** có trong dữ liệu trả về; tốc độ tu và tỉ lệ đột phá chỉ hiện khi đã biết hệ hợp, vì hai số đó làm lộ hệ. Có test giữ việc này.

Tài khoản: `POST /api/auth/password` `{password, next}` đổi mật khẩu và đăng xuất máy khác; `POST /api/auth/delete` `{password}` xóa hẳn tài khoản.

## Đang tạm

- Phần trang bị trong quay chung (4%) tạm nhập vào thẻ công trình.
- Vào Dân, chọn người từ 15 tuổi để đeo trang bị và bảo vật. Trang bị có 9 ô, rèn trong hồ sơ hoặc nhận khi thắng ải lần đầu.
- Kho có 10 bảo vật, mỗi hệ một món duy nhất. Làng mới và bản lưu trước phiên bản 9 nhận Thái Cực Ngọc một sao. Mỗi người đeo tối đa một món. Chuyển chủ tự cất món đang đeo. Khi chủ rời làng hoặc qua đời, bảo vật giữ nguyên sao và trở về kho.
- Thắng ải mới được 4 linh phách (12 ở ải thủ lĩnh), thắng lại được 1. Mở hoặc nâng lên n sao cần 4 × n linh phách và 50 × n bạc, tối đa 5 sao. Chọn món trong tab Bảo vật để xem hiệu quả và chi phí.
- Bảo vật cộng chỉ số sau trang bị. Ở n sao, chỉ số chính tăng (4 + 2 × n)%, chỉ số phụ tăng (1 + n)%. Nếu trùng chỉ số thì cộng hai mức trước khi làm tròn lên. Người đã tu đúng hệ thêm (2 + n)% chỉ số chính.
- Chưa có: viễn chinh, thương đội, Tín Ngưỡng, tác dụng riêng của Thần phẩm. Công trình của các phần đó chưa ra trong quay.
- Trận đánh chưa có: đại chiến và thủ nhà (cướp vẫn tính theo tỉ lệ), trận pháp, rút quân giữa trận. Tác dụng phụ của tâm pháp như thêm chí mạng chưa có.
- Bản chơi thử không có người chơi khác nên chợ đen chỉ có thương nhân và không treo lệnh được.
- Người que trong trận vẽ bằng nét, chưa dùng ảnh thật.
- Thiên kiếp từ Trúc Cơ lên Kim Đan trở đi: đột phá hỏng có 15% chết, trừ nhân vật quay ra (`TRIBULATION_*`).
- Khác bảng của Duc: chung cư mở từ Đại bộ lạc (bảng ghi Tông tộc); mỗi hệ có một chỗ tu mở ngay từ Thôn trại.

## Khai hoang, vườn thuốc và vòng quay (bản lưu 10)

- Hũ giữ năm món và mốc đảm bảo cũ. Mỗi lượt thêm một phần trên vòng tám ô đồng xác suất. Hũ có 3 ô chìa bạc và 3 ô thẻ vườn. Rương bạc có 3 ô chìa vàng. Rương vàng có 5 ô thẻ mở đất. Quay nhiều lượt hiện kết quả từng lượt, kim dừng ở phần đầu tiên.
- Sự kiện Vượt thiên môn trong Thành tựu phát một chìa Tử Kim khi nhận từng mốc 1, 5, 10, 20, 30, 40, 50 ải. Làng cũ nhận được các mốc đã vượt. Mỗi rương dùng một chìa tương ứng.
- Chạm ô núi hoặc nước trống để dùng một thẻ chuyển thành đồng bằng vĩnh viễn, không mở thêm mảnh ngoài biên. Cầu gỗ là trang trí miễn phí trên ô nước, có hai hướng. Dỡ cầu trước khi lấp sông.
- Làng bắt đầu với một thẻ vườn Linh chi. Chọn đồng bằng trống để trồng. Vườn cho một cây mỗi năm và hoàn thẻ khi thu hồi. Trong Túi đồ, chế Linh chi thành 4 dược liệu, Nhân sâm thành 2 dược liệu và 1 linh dược, Tuyết liên thành 2 linh dược. Lò đan vẫn dùng nguyên liệu đã chế.
- Túi đồ hiển thị kho chung. Thẻ thể chất trong hồ sơ mở mô tả khi chạm. Thành tựu giữ lại mục quản lý nghề, nhiệm vụ và chợ.

## Sổ quái, diễn võ và triệu hồi (bản lưu 11)

- Mỗi ải trong 50 ải có hai loài đặc trưng, không tăng số quân. Sổ quái chia 100 loài thành Sơn lâm, Hỏa mạc, Băng hải và U minh. Dấu ✓ dựa trên ải đã qua. Mỗi loài thuộc một trong năm nhóm chỉ số chiến đấu.
- Vào Đánh → Diễn võ để xem sáu hoạt ảnh. Phát lại trận dùng sự kiện chiến đấu và vị trí nhân vật, giới hạn 14 hiệu ứng cùng lúc.
- Quay → Triệu hồi có hai đài độc lập, mỗi đài miễn phí lượt đầu cho cả làng cũ và mới. Gọi năm lần khi còn lượt miễn phí chỉ tính tiền bốn lần.
- Nhân tài giá 120 vàng/lượt. Tỉ lệ gốc Dị Nhân 70%, Tinh Anh 24,5%, Truyền Thuyết 5%, Thần Thoại 0,5%. Sau 9 lần không ra từ Truyền Thuyết, lượt 10 tối thiểu Truyền Thuyết. Người mới gia nhập làng ngay.
- Trang bị giá 40 vàng/lượt, chọn đều chín ô. Tỉ lệ tinh luyện 20%, sau 4 lần thường lượt sau đảm bảo tinh luyện. Đồ vào kho chung. Nhận quà hiếm đặt lại bộ đếm của riêng đài đó.

## Duc chốt 29/12
- Bỏ lính riêng: người lớn chưa tu đều luyện võ. 27 công trình "Huấn luyện lính" đổi thành tăng tốc độ tu (không ghi hệ thì cho mọi hệ).
- 1000 ải, không chặn theo cấp làng. Từ chương 6 địch mạnh thêm 6% mỗi chương, thưởng tăng dần. Lên cấp làng vẫn cần ải thứ 10 của 5 chương đầu.
- Lên cấp bộ lạc tặng `TIER_LAND_CARDS` (2) thẻ mở đất thay vì tự mở đất.
- Người có linh căn hoặc nhân vật quay được không cưới ngẫu nhiên; từ `MATCH_FROM` (30) tuổi tự tìm người hợp theo điểm ẩn `matchScore` (phẩm, linh căn, ngộ tính, tuổi lệch ≤ 10) rồi gửi lời xin cưới.
- Khai Ngộ Đan (Ngộ tính +5 mãi mãi) chỉ ra từ hũ: 10% của nhóm nguyên liệu đan. Công pháp ở hũ 3% → 5% (Hoàng 3,9%, Huyền 0,95%, Địa và Thiên giữ nguyên), đồ trong túi 7% → 5%.
- Tin sinh con báo luôn có linh căn hay không. Thông báo lưu ở máy người chơi, chia tab.

## Ra ngoài và trẻ tu sớm (Duc 29/12)
- Trẻ có linh căn tu từ 1 tuổi khi có trưởng bối: cha mẹ, ông bà đã tu và cao hơn, không có thì trưởng lão từ Trúc Cơ. Nhanh bằng 50% người lớn, chỉ tới bình cảnh Luyện Khí; chọn hệ (12–16 tuổi) rồi mới đột phá. Trẻ vẫn không làm việc, không ra trận.
- Lịch luyện: người từ Luyện Khí, đủ 16 tuổi, mỗi năm 1,5% xin đi (chờ duyệt tối đa 3). Đi 1–2 năm, về thêm 100% kinh nghiệm tầng mỗi năm, 30% gặp cơ duyên (dược thảo hoặc linh thạch). Đi một mình: 4% mất mạng, 30% bị thương.
- Bảng nhiệm vụ gia tộc: 4 việc mỗi năm (`trip.ts` MISSIONS), cần cảnh giới, 1–3 năm, nguy hiểm 1–3, thưởng bạc, linh phách, dược thảo, linh thạch, vàng nhân theo cảnh giới (×1, ×3, ×8, ×20). Thành công 70% + 15%/cảnh giới hơn mức cần − 10%/bậc nguy hiểm trên 1 (+15% có hộ đạo), trong 20–95%.
- Hộ đạo giả: cảnh giới cao hơn, đi cùng và vắng mặt cùng. Có hộ đạo thì không chết, nửa phần bị thương; hộ đạo được 30% kinh nghiệm tầng.
- Người đi xa không làm việc, không bế quan, không ra trận, không viết sách. Số ở `rules.ts` mục "Ra ngoài". Mã hóa bộ lạc bản 17.

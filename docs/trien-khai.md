# Đưa game lên mạng

**Muốn miễn phí để chơi thử trước: xem [trien-khai-mien-phi.md](trien-khai-mien-phi.md).**

Cả game chạy trên **một máy chủ Linux** bằng một lệnh: database PostgreSQL, máy chủ game (phục vụ luôn trang web), HTTPS tự động và sao lưu mỗi 6 giờ. Người chơi mở `https://tên-miền` trên máy tính hoặc điện thoại là chơi được.

## Cần chuẩn bị

| Thứ | Gợi ý | Giá tham khảo |
|---|---|---|
| Máy chủ (VPS) | Ubuntu 24.04, 2 CPU, 4 GB RAM, ổ 40 GB, đặt ở Việt Nam hoặc Singapore | Việt Nam khoảng 240.000 đến 460.000 đ một tháng; Singapore khoảng 20 đến 24 USD |
| Tên miền | `.com`, `.vn`, `.net`… | theo nhà đăng ký, trả theo năm |

Giá xem ngày 25/12/2026: [InterData](https://interdata.vn/blog/vps-2-core-4gb-ram/), [Vietnix](https://vietnix.vn/vps/) (chưa VAT), [so sánh VPS Singapore](https://space-node.net/blog/singapore-vps-prices-compared-2026).

## Các bước

1. **Mua VPS và tên miền.** Trong trang quản lý tên miền, thêm bản ghi `A` trỏ về địa chỉ IP của VPS.
2. **Vào VPS** bằng SSH rồi cài Docker theo [hướng dẫn chính thức](https://docs.docker.com/engine/install/ubuntu/). Mở cổng 22, 80 và 443; không mở cổng nào khác.
3. **Lấy mã nguồn** về VPS: `git clone <địa chỉ repo> gameque && cd gameque`. Repo riêng tư thì cần khóa truy cập chỉ đọc (deploy key).
4. **Tạo file `.env`** ở thư mục đó:
   ```
   DOMAIN=ten-mien-cua-ban.com
   POSTGRES_PASSWORD=<kết quả của lệnh: openssl rand -hex 24>
   NPC_CLANS=200
   ```
   Giữ kỹ file này, không gửi cho ai và không đưa lên GitHub.
5. **Chạy:** `docker compose -f docker-compose.prod.yml up --build -d`. Lần đầu mất vài phút.
6. **Kiểm tra:** mở `https://ten-mien/health` thấy `"ok":true`, rồi đăng ký một tài khoản và lập bộ lạc.

Bộ lạc máy cần khoảng 20 phút đầu để tự lớn tới các độ tuổi khác nhau, nên bật máy chủ trước khi mời người chơi.

## Cập nhật bản mới

```
docker compose -f docker-compose.prod.yml exec -T backup bash /sao-luu.sh
git pull
docker compose -f docker-compose.prod.yml up --build -d
```

Game ngắt vài giây. Database tự nâng cấp, mỗi bước chỉ chạy một lần.

## Sao lưu và khôi phục

- Bản sao lưu nằm ở thư mục `sao-luu/`, mỗi 6 giờ một bản, giữ 14 ngày.
- **Nên chép thư mục này ra ngoài VPS** (máy ở nhà, Google Drive…). VPS hỏng mà không có bản ngoài thì mất hết.
- Khôi phục: `bash tools/trien-khai/khoi-phuc.sh sao-luu/<tên file>`. Dữ liệu đang có bị thay hết; script tự sao lưu nó trước.

## Quản trị

Chạy trong thư mục game: `docker compose -f docker-compose.prod.yml exec app pnpm quan-tri <lệnh>`

| Lệnh | Việc |
|---|---|
| `thong-ke` | số tài khoản, số người chơi trong ngày, số bộ lạc máy, dung lượng |
| `mat-khau <tên>` | đặt lại mật khẩu cho người quên; game chưa có email nên đây là cách duy nhất |
| `khoa <tên> <lý do>`, `mo <tên>` | khóa, mở tài khoản |
| `tang <tên> vang <số> <lý do>` | tặng vàng (hoặc `bac`), ví dụ đền bù |

Mọi lệnh có đổi dữ liệu đều được ghi vào bảng `game_admin_log`.

## Chịu được bao nhiêu người

Đo bằng `pnpm bench:bo-lac` trên máy 4 nhân, PostgreSQL thật, bộ lạc trung bình khoảng 1.600 dân: **khoảng 70 yêu cầu mỗi giây**. Ước tính mỗi người bấm một lần mỗi 4 tới 5 giây thì được cỡ **300 người chơi cùng lúc**; VPS 2 CPU sẽ thấp hơn. Mỗi bộ lạc chiếm trung bình 160 KB, 10.000 bộ lạc khoảng 1,6 GB. Đông hơn thì đổi gói VPS lớn hơn trước. Giới hạn tần suất đang nhớ trong một tiến trình, nên muốn chạy nhiều máy chủ game cùng lúc phải làm thêm.

## Đưa lên điện thoại

- **Chưa cần cửa hàng ứng dụng:** mở trang web rồi chọn "Thêm vào màn hình chính".
- **Google Play:** tài khoản nhà phát triển trả một lần 25 USD. Tài khoản cá nhân mới phải có [ít nhất 12 người thử liên tục 14 ngày](https://support.google.com/googleplay/android-developer/answer/14151465) trước khi phát hành.
- **App Store:** tài khoản 99 USD một năm và cần máy Mac để đóng gói.
- Hai cửa hàng đều bắt buộc có chỗ xóa tài khoản. Máy chủ đã có (`POST /api/auth/delete`), giao diện chưa có nút.

## Trước khi mở rộng rãi ở Việt Nam

Game nhiều người chơi qua máy chủ thuộc loại G1. Theo [Nghị định 147/2024](https://luatvietnam.vn/linh-vuc-khac/lam-the-nao-de-duoc-cung-cap-tro-choi-dien-tu-g1-883-99958-article.html), phát hành loại này cần giấy phép cung cấp dịch vụ và quyết định phát hành cho từng game, cấp cho doanh nghiệp. Nghị định đã có phần thay đổi, nên hỏi luật sư trước khi phát hành công khai hoặc thu tiền. Nạp tiền chưa được làm trong game.

# Đưa game lên mạng miễn phí

Dùng **Render** chạy game và **Neon** giữ database. Cả hai có gói 0đ, không bắt nhập thẻ, có sẵn địa chỉ `https://….onrender.com`. Hợp để chơi thử với một nhóm nhỏ. Khi đông thì chuyển sang VPS theo [trien-khai.md](trien-khai.md), dữ liệu mang theo được.

## Các bước (khoảng 15 phút)

1. **Tạo database.** Đăng ký ở [neon.com](https://neon.com), tạo project, chọn vùng **Singapore**. Bấm **Connect**, tắt "Connection pooling", chép chuỗi bắt đầu bằng `postgresql://`. Chuỗi này có mật khẩu: không gửi cho ai, không đưa lên GitHub (repo đang công khai).
2. **Tạo máy chủ.** Đăng ký ở [render.com](https://render.com) bằng tài khoản GitHub. Chọn **New → Blueprint**, chọn repo `CuocChienSinhTon` và nhánh muốn chạy.
3. Render đọc file `render.yaml` rồi hỏi `DATABASE_URL`: dán chuỗi ở bước 1. Bấm **Deploy Blueprint** và chờ vài phút.
4. Mở địa chỉ Render đưa, thêm `/health` ở cuối. Thấy `"ok":true` và `"database":"postgres"` là xong. Bỏ `/health` rồi đăng ký tài khoản chơi.

Nếu Render đòi thẻ thì kiểm tra đã chọn đúng gói **Free**. Mỗi lần nhánh đó có code mới, Render tự cập nhật game.

## Cái giá của miễn phí

| Giới hạn | Ảnh hưởng |
|---|---|
| Render ngủ sau 15 phút không ai vào | Người vào đầu tiên chờ khoảng 1 phút. Bộ lạc vẫn lớn: game tính bù thời gian đã trôi, tối đa 7 ngày |
| 0,1 CPU, 512 MB RAM | Hợp với khoảng 5 đến 10 người bấm cùng lúc (ước tính). Bộ lạc máy giảm còn 20 |
| Render cho 5 GB lưu lượng một tháng | Hết thì game dừng tới tháng sau. Hình ảnh nặng sẽ ăn phần này nhanh nhất |
| Neon cho 1 GB dữ liệu, 5 GB truyền ra, 100 giờ CU một tháng | Đủ cho game thức khoảng 13 giờ mỗi ngày. Hết giờ thì database dừng tới tháng sau, dữ liệu không mất |
| Neon chỉ giữ lịch sử 6 giờ | Nên tự sao lưu mỗi tuần, xem dưới |

Không dùng database miễn phí của Render vì nó bị xóa sau 30 ngày. Không dùng dịch vụ gọi vào liên tục để giữ game thức, vì sẽ hết giờ của Neon.

Số liệu xem ngày 25/12/2026: [Render](https://render.com/docs/free), [giá Render](https://render.com/pricing), [Neon](https://neon.com/pricing). Các gói miễn phí hay thay đổi.

## Sao lưu và quản trị

Gói miễn phí của Render không cho mở dòng lệnh trên máy chủ, nên chạy từ máy của bạn. Đặt `DATABASE_URL=<chuỗi Neon>` trong file `.env` ở thư mục game:

- Sao lưu (cần cài PostgreSQL cùng bản hoặc mới hơn bản trên Neon): `pg_dump --format=custom --file=gameque.dump "<chuỗi Neon>"`
- Quản trị: `pnpm quan-tri thong-ke`, các lệnh khác ở [trien-khai.md](trien-khai.md).

Làm xong thì xóa dòng đó khỏi `.env`, nếu không `pnpm dev:server` sẽ chạy thẳng vào dữ liệu thật.

## So sánh các chỗ chạy (xem ngày 25/12/2026)

| Chỗ chạy | Tiền | Thẻ | Khi vắng người | Giới hạn chính |
|---|---|---|---|---|
| **Máy của mình + Tailscale Funnel** (đề xuất để chơi thử) | 0đ, thêm tiền điện | không | chạy khi máy bật | Địa chỉ `tên-máy.tên-mạng.ts.net` cố định; [có giới hạn băng thông nhưng không công bố con số, còn là bản beta](https://tailscale.com/docs/features/tailscale-funnel) |
| Máy của mình + Cloudflare quick tunnel | 0đ | không | chạy khi máy bật | [Địa chỉ đổi mỗi lần bật](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), chỉ để thử. Muốn cố định phải có tên miền |
| Máy của mình + ngrok | 0đ | không | chạy khi máy bật | [20.000 yêu cầu và 1 GB một tháng](https://ngrok.com/docs/pricing-limits/free-plan-limits), có trang cảnh báo: quá ít cho game |
| Render + Neon | 0đ | không | ngủ sau 15 phút | xem phần trên |
| Oracle Always Free | 0đ | có | không ngủ | [2 nhân, 12 GB RAM](https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm). Hay hết chỗ. Máy dùng dưới 20% CPU, mạng và RAM suốt 7 ngày có thể bị thu, mà game này nhẹ nên dễ dính |
| Google Cloud e2-micro | gần 0đ | có | không ngủ | [Máy ở Mỹ, 1 GB truyền ra một tháng](https://docs.cloud.google.com/free): xa và quá ít |
| VPS rẻ ở Việt Nam | khoảng 110.000 đến 160.000đ một tháng, chưa VAT | không | không ngủ | [CloudNest](https://cloudnest.vn/vps-linux): 2 GB tới 4 GB RAM. Chưa kiểm chứng chất lượng nhà cung cấp |

Khi mở máy của mình ra internet: chạy với `NODE_ENV=production` (tắt công cụ tua thời gian, bật cookie an toàn), đặt `ALLOWED_ORIGINS` là địa chỉ `https://….ts.net`, và chỉ mở đúng cổng của game.

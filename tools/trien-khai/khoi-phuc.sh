#!/usr/bin/env bash
# Khôi phục từ một bản trong ./sao-luu. Dữ liệu đang có bị THAY HẾT.
#   bash tools/trien-khai/khoi-phuc.sh sao-luu/gameque-….dump
set -euo pipefail
cd "$(dirname "$0")/../.."
ban="${1:?Thiếu tên file sao lưu}"
[ -f "$ban" ] || { echo "Không có file $ban" >&2; exit 1; }
dc() { docker compose -f docker-compose.prod.yml "$@"; }
read -rp "Thay toàn bộ dữ liệu hiện tại bằng $ban? Gõ 'dong y': " tra_loi
[ "$tra_loi" = "dong y" ] || exit 1
echo "Sao lưu dữ liệu hiện tại trước khi thay."
dc exec -T backup bash /sao-luu.sh
dc stop app
# Một giao dịch: hỏng giữa chừng thì dữ liệu cũ còn nguyên.
dc exec -T db pg_restore -U gameque -d gameque --clean --if-exists --single-transaction < "$ban"
dc start app
echo "Xong."

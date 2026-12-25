#!/usr/bin/env bash
# Sao lưu database. Nối bằng PGHOST, PGUSER, PGPASSWORD, PGDATABASE.
#   sao-luu.sh          sao lưu một lần
#   sao-luu.sh lap      cứ 6 giờ một lần
set -euo pipefail
thu_muc="${THU_MUC:-/sao-luu}"
mot_lan() {
  local ten="$thu_muc/gameque-$(date -u +%Y%m%d-%H%M%S).dump"
  # Ghi ra tên tạm rồi mới đổi tên, để bản đang ghi dở không bị nhầm là bản tốt.
  pg_dump --format=custom --file="$ten.tam"
  pg_restore --list "$ten.tam" > /dev/null
  mv "$ten.tam" "$ten"
  find "$thu_muc" -maxdepth 1 -name 'gameque-*.dump' -mtime +14 -delete
  echo "Đã sao lưu $ten ($(du -h "$ten" | cut -f1))"
}
mkdir -p "$thu_muc"
if [ "${1:-}" = lap ]; then
  while true; do mot_lan || echo "Sao lưu lỗi, sẽ thử lại sau." >&2; sleep 21600; done
else
  mot_lan
fi

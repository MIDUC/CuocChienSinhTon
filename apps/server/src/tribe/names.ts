/** Tên người suy ra từ (seed bộ lạc, mã người) nên không cần lưu. Chỉ thêm vào cuối danh sách khi chưa phát hành. */
import { Rng } from "@gameque/shared";

const FAMILY = ["Lạc", "Hùng", "Âu", "Thục", "Đinh", "Lý", "Trần", "Lê", "Mạc", "Phùng", "Khúc", "Ngô", "Dương", "Vũ", "Đoàn", "Tạ"] as const;
const MIDDLE = ["Thanh", "Vân", "Minh", "Huyền", "Thiên", "Ngọc", "Bạch", "Hàn", "Tử", "Linh", "Phong", "Gia"] as const;
const GIVEN = ["Sơn", "Hà", "Nguyệt", "Long", "Hạc", "Trúc", "Tùng", "Mai", "Lan", "Vũ", "Hải", "Thạch", "Diệp", "Tuyết", "Quang", "An", "Khê", "Dao", "Lâm", "Châu"] as const;

export function personName(seed: number, id: number): string {
  const rng = new Rng((seed ^ Math.imul(id, 0x5bd1e995)) >>> 0);
  return `${rng.pick(FAMILY)} ${rng.pick(MIDDLE)} ${rng.pick(GIVEN)}`;
}

/** Kiểu dữ liệu của danh sách công trình. Một ngàn công trình là dữ liệu; code chỉ biết các tác dụng dùng chung ở đây. */
export const PATHS = { tien: "Tiên", phat: "Phật", ma: "Ma", nho: "Nho", hoa: "Họa", kiem: "Kiếm", the: "Thể", am: "Âm", thu: "Ngự Thú", vu: "Vu" } as const;
export const RESOURCES = { luong_thuc: "lương thực", go: "gỗ", da: "đá", quang: "quặng", linh_thach: "linh thạch", linh_duoc: "linh dược" } as const;
/** Tài nguyên đã có trong game. Công trình chỉ dùng tài nguyên khác thì chưa xây được. */
export const LIVE_RES = ["luong_thuc", "go", "da"] as const satisfies readonly (keyof typeof RESOURCES)[];
export type PathKey = keyof typeof PATHS;
export type ResourceKey = keyof typeof RESOURCES;

interface EffectDef {
  label: string;
  /** Có cột tài nguyên; để trống nghĩa là áp dụng cho mọi tài nguyên. */
  res?: true;
  /** Số người một công trình phục vụ, tính bằng số lần BUILDING_SERVE của cấp. Bỏ trống: hệ thống này chưa có trong game nên chưa cho xây. */
  serve?: number;
  /** Mức thưởng khi phục vụ đủ mọi người, %. */
  max?: number;
}
export const EFFECTS = {
  cho_o: { label: "Chỗ ở", serve: 1 },
  san_luong: { label: "Sản lượng", res: true, serve: 1, max: 40 },
  kho: { label: "Sức chứa kho", res: true, serve: 1 },
  xay: { label: "Tốc độ xây", serve: 1, max: 40 },
  tu_vong: { label: "Giảm tử vong", serve: 4, max: 20 },
  sinh: { label: "Tăng sinh", serve: 4, max: 20 },
  phong_thu: { label: "Phòng thủ", serve: 4, max: 80 },
  cho_tu: { label: "Chỗ tu", serve: 1, max: 50 },
  dot_pha: { label: "Tỉ lệ đột phá", serve: 1, max: 20 },
  che_bien: { label: "Chế biến", res: true }, dan_tam: { label: "Dân tâm" }, huan_luyen: { label: "Huấn luyện lính" }, chi_so_linh: { label: "Chỉ số lính" },
  tin_nguong: { label: "Tín Ngưỡng" }, trieu_hoi: { label: "Triệu hồi" }, buon_ban: { label: "Buôn bán" }, trang_tri: { label: "Trang trí" },
  di_chuyen: { label: "Di chuyển" }, do_tham: { label: "Do thám" },
} as const satisfies Record<string, EffectDef>;
export type EffectKey = keyof typeof EFFECTS;
export interface BuildingRow { id: number; name: string; group: string; path?: PathKey; tier: number; effect: EffectKey; res?: ResourceKey; note: string }

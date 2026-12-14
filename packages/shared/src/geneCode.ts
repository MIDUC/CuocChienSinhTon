/**
 * Mã gene: 2 chữ viết tắt nhóm + 3 số (vd HT001). Mã đã phát hành không đổi, không dùng lại.
 * Gene của cá thể lưu dạng "mã:bậc", gene ẩn có tiền tố "!". Ví dụ: "HT001:1,TA015:2,!BD007:1".
 */
export const GENE_CODE_RE = /^[A-Z]{2}\d{3}$/;

export interface GeneRef {
  code: string;
  tier: number; // bậc, từ 1
  hidden: boolean; // gene ẩn, chưa có hiệu lực
}

export function parseGeneRef(s: string): GeneRef {
  const hidden = s.startsWith("!");
  const [code, tier = "1"] = (hidden ? s.slice(1) : s).split(":");
  if (!code || !GENE_CODE_RE.test(code)) throw new Error(`Mã gene sai: ${s}`);
  const t = Number(tier);
  if (!Number.isInteger(t) || t < 1) throw new Error(`Bậc gene sai: ${s}`);
  return { code, tier: t, hidden };
}

export function formatGeneRef(g: GeneRef): string {
  return `${g.hidden ? "!" : ""}${g.code}:${g.tier}`;
}

export function parseGeneList(s: string): GeneRef[] {
  return s.trim() === "" ? [] : s.split(",").map((x) => parseGeneRef(x.trim()));
}

export function formatGeneList(list: GeneRef[]): string {
  return list.map(formatGeneRef).join(",");
}

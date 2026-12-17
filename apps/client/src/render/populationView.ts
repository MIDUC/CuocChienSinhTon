export interface Positioned { id: number; x: number; y: number }
export interface Viewport { x: number; y: number; width: number; height: number }
export interface Cluster { x: number; y: number; count: number }

/** Chia ô không gian; thay snapshot mới chỉ dựng lại chỉ mục một lần. */
export class PopulationView<T extends Positioned> {
  private readonly buckets = new Map<string, T[]>();
  private readonly locations = new Map<number, { key: string; item: T }>();
  constructor(items: readonly T[], private readonly cellSize = 160) {
    if (!(cellSize > 0)) throw new Error("Kích thước ô phải dương");
    for (const item of items) {
      const key = this.key(Math.floor(item.x / cellSize), Math.floor(item.y / cellSize));
      let bucket = this.buckets.get(key);
      if (!bucket) this.buckets.set(key, bucket = []);
      bucket.push(item);
      this.locations.set(item.id, { key, item });
    }
  }
  private key(x: number, y: number): string { return `${x},${y}`; }
  remove(id: number): boolean {
    const loc = this.locations.get(id);
    if (!loc) return false;
    const bucket = this.buckets.get(loc.key)!;
    const at = bucket.indexOf(loc.item);
    bucket.splice(at, 1);
    if (!bucket.length) this.buckets.delete(loc.key);
    this.locations.delete(id);
    return true;
  }
  query(view: Viewport, margin = 0): T[] {
    const left = view.x - margin, right = view.x + view.width + margin;
    const top = view.y - margin, bottom = view.y + view.height + margin;
    const x0 = Math.floor(left / this.cellSize), x1 = Math.floor(right / this.cellSize);
    const y0 = Math.floor(top / this.cellSize), y1 = Math.floor(bottom / this.cellSize);
    const result: T[] = [];
    const visit = (bucket: T[]) => {
      for (const i of bucket) if (i.x >= left && i.x <= right && i.y >= top && i.y <= bottom) result.push(i);
    };
    // Khi thu rất xa, duyệt các ô có dân thay vì hàng triệu ô rỗng.
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > this.buckets.size * 2) {
      for (const bucket of this.buckets.values()) visit(bucket);
    } else {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const bucket = this.buckets.get(this.key(x, y));
        if (bucket) visit(bucket);
      }
    }
    return result;
  }
}

/** Ở xa hoặc quá đông: một biểu tượng + số lượng cho mỗi vùng màn hình. */
export function clusterPopulation(items: readonly Positioned[], worldCellSize: number): Cluster[] {
  const cells = new Map<string, { x: number; y: number; count: number }>();
  for (const item of items) {
    const key = `${Math.floor(item.x / worldCellSize)},${Math.floor(item.y / worldCellSize)}`;
    const old = cells.get(key);
    if (old) { old.x += item.x; old.y += item.y; old.count++; }
    else cells.set(key, { x: item.x, y: item.y, count: 1 });
  }
  return [...cells.values()].map((c) => ({ x: c.x / c.count, y: c.y / c.count, count: c.count }));
}

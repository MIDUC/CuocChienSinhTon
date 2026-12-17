/** Chọn theo thứ tự gốc, loại một loài và xóa con chết mà không quét lại cả đàn. */
class Counts {
  private readonly tree: Int32Array;
  total: number;
  constructor(size: number) {
    this.tree = new Int32Array(size + 1);
    this.total = size;
    for (let i = 1; i <= size; i++) this.tree[i] = i & -i;
  }
  remove(at: number): void {
    this.total--;
    for (let i = at + 1; i < this.tree.length; i += i & -i) this.tree[i]!--;
  }
  prefix(end: number): number {
    let sum = 0;
    for (let i = end; i > 0; i -= i & -i) sum += this.tree[i]!;
    return sum;
  }
}

function lowerBound(positions: number[], end: number): number {
  let lo = 0, hi = positions.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (positions[mid]! < end) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export class PopulationIndex<T> {
  private readonly all: Counts;
  private readonly groups = new Map<number, { positions: number[]; counts: Counts }>();
  private readonly locations = new Map<T, { at: number; local: number; species: number }>();
  constructor(private readonly items: T[], speciesOf: (item: T) => number) {
    const positions = new Map<number, number[]>();
    items.forEach((item, at) => {
      const species = speciesOf(item);
      let list = positions.get(species);
      if (!list) positions.set(species, list = []);
      this.locations.set(item, { at, local: list.length, species });
      list.push(at);
    });
    this.all = new Counts(items.length);
    for (const [species, list] of positions) this.groups.set(species, { positions: list, counts: new Counts(list.length) });
  }
  countExcluding(species: number): number {
    return this.all.total - (this.groups.get(species)?.counts.total ?? 0);
  }
  /** rank khớp chính xác chỉ mục của mảng filter cũ, nên không đổi chuỗi RNG. */
  atExcluding(species: number, rank: number): T {
    if (!Number.isInteger(rank) || rank < 0 || rank >= this.countExcluding(species)) throw new RangeError("Hạng con mồi ngoài danh sách");
    const group = this.groups.get(species);
    let lo = 0, hi = this.items.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const excluded = group ? group.counts.prefix(lowerBound(group.positions, mid + 1)) : 0;
      if (this.all.prefix(mid + 1) - excluded > rank) hi = mid;
      else lo = mid + 1;
    }
    return this.items[lo]!;
  }
  remove(item: T): void {
    const loc = this.locations.get(item);
    if (!loc) return;
    this.all.remove(loc.at);
    this.groups.get(loc.species)!.counts.remove(loc.local);
    this.locations.delete(item);
  }
}

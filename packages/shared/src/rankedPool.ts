/** Tập có thứ tự cố định: bật/tắt phần tử và lấy phần tử hạng k trong O(log N). */
export class RankedPool<T> {
  private readonly tree: Int32Array;
  private readonly active: Uint8Array;
  private readonly positions = new Map<T, number>();
  size = 0;
  constructor(private readonly items: readonly T[], include: (item: T) => boolean) {
    this.tree = new Int32Array(items.length + 1);
    this.active = new Uint8Array(items.length);
    items.forEach((item, at) => {
      this.positions.set(item, at);
      if (include(item)) { this.active[at] = 1; this.size++; }
    });
    for (let i = 1; i < this.tree.length; i++) {
      this.tree[i]! += this.active[i - 1]!;
      const parent = i + (i & -i);
      if (parent < this.tree.length) this.tree[parent]! += this.tree[i]!;
    }
  }
  set(item: T, enabled: boolean): void {
    const at = this.positions.get(item);
    if (at === undefined) return;
    const value = enabled ? 1 : 0;
    const delta = value - this.active[at]!;
    if (!delta) return;
    this.active[at] = value;
    this.size += delta;
    for (let i = at + 1; i < this.tree.length; i += i & -i) this.tree[i]! += delta;
  }
  at(rank: number): T {
    if (!Number.isInteger(rank) || rank < 0 || rank >= this.size) throw new RangeError("Hạng ngoài tập đang hoạt động");
    let at = 0, step = 1;
    while (step * 2 < this.tree.length) step *= 2;
    for (; step > 0; step >>>= 1) {
      const next = at + step;
      if (next < this.tree.length && this.tree[next]! <= rank) {
        at = next;
        rank -= this.tree[next]!;
      }
    }
    return this.items[at]!;
  }
}

/** Lấy phần tử đầu tiên còn đủ kích thước, giữ thứ tự tốc độ đã sắp sẵn. */
export class FirstFitPool<T> {
  private readonly tree: Int32Array;
  private readonly offset: number;
  constructor(private readonly items: readonly T[], score: (item: T) => number) {
    let offset = 1;
    while (offset < items.length) offset *= 2;
    this.offset = offset;
    this.tree = new Int32Array(offset * 2).fill(-2147483648);
    items.forEach((item, i) => { this.tree[offset + i] = score(item); });
    for (let i = offset - 1; i > 0; i--) this.tree[i] = Math.max(this.tree[i * 2]!, this.tree[i * 2 + 1]!);
  }
  take(min: number): T | undefined {
    if (!this.items.length || this.tree[1]! < min) return;
    let at = 1;
    while (at < this.offset) at = this.tree[at * 2]! >= min ? at * 2 : at * 2 + 1;
    const item = this.items[at - this.offset]!;
    this.tree[at] = -2147483648;
    while ((at >>>= 1) > 0) this.tree[at] = Math.max(this.tree[at * 2]!, this.tree[at * 2 + 1]!);
    return item;
  }
}

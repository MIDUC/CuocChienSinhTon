/** Cache LRU có giới hạn số tài nguyên và số tác vụ dựng hình chạy đồng thời. */
export class BudgetCache<T> {
  private readonly entries = new Map<string, T>();
  private readonly pending = new Set<string>();
  private readonly failed = new Set<string>();
  private wanted = new Set<string>();
  private destroyed = false;
  builds = 0;
  errors = 0;
  constructor(
    readonly capacity: number,
    private readonly concurrency: number,
    private readonly load: (key: string) => Promise<T>,
    private readonly dispose: (value: T) => void,
    private readonly changed: () => void = () => {},
  ) {
    if (!Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(concurrency) || concurrency < 1) throw new Error("Giới hạn cache phải là số nguyên dương");
  }
  get size(): number { return this.entries.size; }
  get loading(): number { return this.pending.size; }
  setWanted(keys: Iterable<string>): void {
    const next = new Set(keys);
    if (next.size > this.capacity) throw new Error("Số hình đang dùng vượt ngân sách cache");
    this.wanted = next;
    for (const key of this.failed) if (!next.has(key)) this.failed.delete(key);
  }
  read(key: string): T | undefined {
    if (this.destroyed || !this.wanted.has(key)) return;
    const value = this.entries.get(key);
    if (value !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, value);
      return value;
    }
    if (this.pending.has(key) || this.failed.has(key) || this.pending.size >= this.concurrency) return;
    this.pending.add(key);
    this.builds++;
    // Không xếp hàng cả nghìn con: chỉ nhận việc còn chỗ, lượt vẽ sau thử tiếp.
    void Promise.resolve().then(() => this.load(key)).then((result) => {
      if (this.destroyed || !this.wanted.has(key)) { this.dispose(result); return; }
      if (this.entries.size >= this.capacity) {
        for (const [oldKey, oldValue] of this.entries) {
          if (this.wanted.has(oldKey)) continue;
          this.entries.delete(oldKey);
          this.dispose(oldValue);
          break;
        }
      }
      this.entries.set(key, result);
    }).catch(() => { if (!this.destroyed && this.wanted.has(key)) this.failed.add(key); this.errors++; }).finally(() => {
      this.pending.delete(key);
      if (!this.destroyed) this.changed();
    });
  }
  destroy(): void {
    this.destroyed = true;
    this.wanted.clear();
    for (const value of this.entries.values()) this.dispose(value);
    this.entries.clear();
    this.failed.clear();
  }
}

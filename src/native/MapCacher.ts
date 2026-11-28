export default class MapCacher<T> {
  item = new Map<string, T>();
  max: number;

  constructor(max: number) {
    this.max = max;
  }

  has(key: string): boolean {
    return this.item.has(key);
  }

  get(key: string): T | undefined {
    if (!this.item.has(key)) return undefined;
    const value = this.item.get(key)!;
    // Refresh position so recently read items stay cached (LRU)
    this.item.delete(key);
    this.item.set(key, value);
    return value;
  }

  push(...items: { key: string; value?: T }[]): this {
    for (const x of items) {
      const val = x.value ?? this.item.get(x.key);
      if (val !== undefined) {
        this.set(x.key, val);
      }
    }
    return this;
  }

  set(key: string, value: T): this {
    if (this.max <= 0) return this;

    // Delete first so re-inserted keys move to the newest position
    if (this.item.has(key)) {
      this.item.delete(key);
    }

    this.item.set(key, value);

    if (this.item.size > this.max) {
      const oldestKey = this.item.keys().next().value;
      if (oldestKey !== undefined) {
        this.item.delete(oldestKey);
      }
    }

    return this;
  }

  keys(): string[] {
    return Array.from(this.item.keys());
  }

  values(): T[] {
    return Array.from(this.item.values());
  }

  delete(key: string): boolean {
    return this.item.delete(key);
  }

  clear(): void {
    this.item.clear();
  }
}

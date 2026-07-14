const INVALIDATION_TIMER = 60 * 5 * 1000;

type CacheStatus<T> =
  | { status: "fulfilled"; value: T; addedAt: number }
  | { status: "pending"; value: Promise<T> };

type CacheEntry<T> = CacheStatus<T>;

class Cache {
  private cache = new Map<string, CacheEntry<unknown>>();

  clear() {
    this.cache.clear();
  }

  entries() {
    return Array.from(this.cache).map(([key, entry]) => ({ key, entry }));
  }

  has(key: string) {
    return this.cache.has(key);
  }

  invalidate(key: string) {
    this.cache.delete(key);
  }

  async fetch<T>(fetcher: () => Promise<T>, key: string): Promise<T> {
    const entry = this.cache.get(key);

    if (entry) {
      if (entry.status === "fulfilled") {
        console.log("hit cache -- avoiding calling backend");
        if (Date.now() - entry.addedAt > INVALIDATION_TIMER) {
          this.invalidate(key);
        } else {
          return entry.value as T;
        }
      }

      return entry.value as Promise<T>;
    }

    console.log("calling backend...");
    const request = fetcher()
      .then((data) => {
        this.cache.set(key, {
          addedAt: Date.now(),
          status: "fulfilled",
          value: data,
        });
        return data;
      })
      .catch((error) => {
        this.cache.delete(key);
        throw error;
      });

    this.cache.set(key, { status: "pending", value: request });

    return request;
  }
}

export default Cache;

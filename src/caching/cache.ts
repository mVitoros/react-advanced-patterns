const INVALIDATION_TIMER = 10 * 1000;

type CacheStatus<T> =
  | { status: "fulfilled"; value: T; addedAt: number }
  | { status: "pending"; value: Promise<T> };

type CacheEntry<T> = CacheStatus<T>;

type Unsubscribe = VoidFunction;

type Subscriber<T> = (data: T) => void;

class Cache {
  private cache = new Map<string, CacheEntry<unknown>>();
  private listeners = new Map<string, Set<Subscriber<unknown>>>();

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

  getStatus(key: string) {
    const entry = this.cache.get(key);

    if (!entry) return;

    return entry.status;
  }

  subscribe<T>(key: string, subscriber: (data: T) => void): Unsubscribe {
    const listeners = this.listeners.get(key) ?? new Set<Subscriber<T>>();
    listeners.add(subscriber);

    this.listeners.set(key, listeners);

    return () => this.unsubscribe(key, subscriber);
  }

  private unsubscribe(key: string, subscriber: VoidFunction) {
    const listeners = this.listeners.get(key);

    if (!listeners) return;

    listeners.delete(subscriber);

    this.listeners.set(key, listeners);
  }

  notify<T>(key: string, data: T) {
    const affectedListeners = this.listeners.get(key);

    if (!affectedListeners) return;

    for (const listener of affectedListeners) {
      listener(data);
    }
  }

  refetch<T>(fetcher: () => Promise<T>, key: string) {
    console.log("stale data -- fetching in the background");
    const request = fetcher()
      .then((data) => {
        this.cache.set(key, {
          addedAt: Date.now(),
          status: "fulfilled",
          value: data,
        });
        this.notify(key, data);
        return data;
      })
      .catch((error) => {
        this.cache.delete(key);
        throw error;
      });

    this.cache.set(key, { status: "pending", value: request });

    return request;
  }

  async fetch<T>(fetcher: () => Promise<T>, key: string): Promise<T> {
    const entry = this.cache.get(key);

    if (entry) {
      if (entry.status === "fulfilled") {
        console.log("hit cache -- avoiding calling backend");
        if (Date.now() - entry.addedAt > INVALIDATION_TIMER) {
          this.invalidate(key);
          this.refetch(fetcher, key);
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
        this.notify(key, data);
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

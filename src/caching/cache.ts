import { DEFAULT_INVALIDATION_TIMER } from "./constants";
import type { QueryState, Subscriber } from "./types";

class Cache {
  private cache = new Map<string, QueryState<unknown>>();
  private subscribers = new Map<string, Set<Subscriber<unknown>>>();
  private invalidationTimer: number;

  constructor(invalidationTimer = DEFAULT_INVALIDATION_TIMER) {
    this.invalidationTimer = invalidationTimer;
  }

  getState<T>(key: string) {
    const state = this.cache.get(key);

    if (state === undefined)
      return {
        status: "initialised",
        data: null,
        promise: null,
        error: null,
      } as QueryState<T>;

    return state as QueryState<T>;
  }

  private setState<T>(key: string, state: QueryState<T>): void {
    this.cache.set(key, state);
    this.notify(key);
  }

  invalidate(key: string) {
    this.setState(key, {
      status: "initialised",
      data: null,
      error: null,
      promise: null,
    });
  }

  subscribe<T>(
    key: string,
    subscriber: (state: QueryState<T>) => void,
  ): VoidFunction {
    const currentState = this.getState<T>(key);

    subscriber(currentState);

    const subscribers =
      this.subscribers.get(key) ?? new Set<Subscriber<unknown>>();

    subscribers.add(subscriber as Subscriber<unknown>);
    this.subscribers.set(key, subscribers);

    return () => this.unsubscribe(key, subscriber as Subscriber<unknown>);
  }

  private unsubscribe(key: string, subscriber: Subscriber<unknown>) {
    const subscribers = this.subscribers.get(key);

    if (!subscribers) return;

    subscribers.delete(subscriber);

    this.subscribers.set(key, subscribers);
  }

  private notify(key: string) {
    const affectedListeners = this.subscribers.get(key);
    const state = this.cache.get(key);

    if (!state) return;
    if (!affectedListeners) return;

    for (const listener of affectedListeners) {
      listener(state);
    }
  }

  private executeCall<T>(
    fetcher: () => Promise<T>,
    key: string,
    isRefreshing = false,
  ) {
    const previousState = this.getState(key) as QueryState<T>;

    const request = fetcher()
      .then((data) => {
        this.setState(key, {
          addedAt: Date.now(),
          status: "fulfilled",
          data: data,
          error: null,
          promise: null,
        });
        return data;
      })
      .catch((error) => {
        this.setState(key, {
          status: "error",
          error:
            error instanceof Error ? error : new Error("Something went wrong"),
          data: previousState.data,
          addedAt: null,
          promise: null,
        });
        throw error;
      });

    this.setState(
      key,
      !isRefreshing
        ? {
            status: "pending",
            data: null,
            promise: request,
            error: null,
            addedAt: null,
          }
        : {
            status: "refreshing",
            data:
              previousState?.status === "fulfilled" ? previousState.data : null,
            error: null,
            addedAt:
              previousState?.status === "fulfilled"
                ? previousState.addedAt
                : null,
            promise: request,
          },
    );

    return request;
  }

  fetch<T>(
    fetcher: () => Promise<T>,
    key: string,
    staleTime?: number,
  ): Promise<T> {
    const state = this.getState<T>(key);
    switch (state.status) {
      case "pending":
      case "refreshing":
        return state.promise;

      case "initialised":
      case "error":
        return this.executeCall(fetcher, key);

      case "fulfilled":
        if (
          Date.now() - state.addedAt <
          (staleTime ?? this.invalidationTimer)
        ) {
          return Promise.resolve(state.data);
        }

        return this.executeCall(fetcher, key, true);
    }
  }
}

export default Cache;

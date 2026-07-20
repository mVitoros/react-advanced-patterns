export type QueryState<T> =
  | {
      status: "refreshing";
      data: T | null;
      promise: Promise<T>;
      error: null;
      addedAt: number | null;
    }
  | {
      status: "initialised";
      data: null;
      promise: null;
      error: null;
    }
  | {
      status: "pending";
      data: null;
      error: null;
      promise: Promise<T>;
      addedAt: null;
    }
  | {
      status: "fulfilled";
      data: T;
      error: null;
      promise: null;
      addedAt: number;
    }
  | {
      status: "error";
      data: null | T;
      error: Error;
      promise: null;
      addedAt: null;
    };

export type Subscriber<T> = (state: QueryState<T>) => void;

import { useCallback, useEffect, useState } from "react";
import { useQueryContext } from "./context/context";
import type { QueryState } from "../types";

type UseQueryType<T> = {
  fetcherFn: () => Promise<T>;
  key: string;
  staleTime?: number;
};

export const useQuery = <T>({ fetcherFn, key, staleTime }: UseQueryType<T>) => {
  const cache = useQueryContext();

  if (cache === undefined)
    throw new Error("useQuery can only be used inside QueryProvider.");

  if (cache === null)
    throw new Error("Please initialise the cache inside QueryProvider.");

  const [state, setState] = useState<QueryState<T>>(cache.getState(key));

  const refetch = useCallback(async () => {
    return await cache.fetch(fetcherFn, key, staleTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, key, staleTime]);

  const invalidate = useCallback(
    (cacheKey: string = key) => {
      cache.invalidate(cacheKey);
    },
    [cache, key],
  );

  useEffect(() => {
    const unsubscribe = cache.subscribe(key, setState);

    cache.fetch(fetcherFn, key, staleTime);

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, key, staleTime]);

  return {
    data: state.data,
    isLoading: state.status === "pending",
    isFetching: state.status === "pending" || state.status === "refreshing",
    error: state.error,
    status: state.status,
    refetch,
    invalidate,
  };
};

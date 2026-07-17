import { useCallback, useEffect, useState } from "react";
import { useQueryContext } from "./context";

type UseQueryType<T> = {
  fetcherFn: () => Promise<T>;
  key: string;
};

export const useQuery = <T>({ fetcherFn, key }: UseQueryType<T>) => {
  const cache = useQueryContext();

  if (cache === undefined)
    throw new Error("useQuery can only be used inside QueryProvider.");

  if (cache === null)
    throw new Error("Please initialise the cache inside QueryProvider.");

  const [data, setData] = useState<T | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setIsFetching(true);
    setError(null);

    try {
      await cache.fetch(fetcherFn, key);
      setError(null);
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("Something went wrong");
      }
    } finally {
      setIsFetching(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, key]);

  useEffect(() => {
    const unsubscribe = cache.subscribe(key, (data: T) => setData(data));

    (async () => {
      setIsFetching(true);
      setError(null);

      try {
        await cache.fetch(fetcherFn, key);
        setError(null);
      } catch (error) {
        if (error instanceof Error) {
          setError(error.message);
        } else {
          setError("Something went wrong");
        }
      } finally {
        setIsFetching(false);
      }
    })();

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cache, key]);

  return {
    data,
    isFetching,
    error,
    refetch,
    invalidate: cache.invalidate.bind(cache),
    status: cache.getStatus(key),
  };
};

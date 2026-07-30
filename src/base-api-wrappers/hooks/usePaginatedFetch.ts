import { useCallback, useEffect, useRef, useState } from "react";

type FetcherReturn<T> = {
  total: number;
  skip: number;
  limit: number;
  data: T[];
};

export const usePaginatedFetch = <T>(
  pageSize = 10,
  fetcher: (
    limit: number,
    skip: number,
    signal?: AbortSignal,
  ) => Promise<FetcherReturn<T>>,
) => {
  const [response, setResponse] = useState<FetcherReturn<T> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const [skip, setSkip] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const executeCall = useCallback(async () => {
    abortControllerRef.current?.abort();

    const controller = new AbortController();

    abortControllerRef.current = controller;

    try {
      setIsLoading(true);
      setError(null);

      const response = await fetcher(pageSize, skip, controller.signal);

      if (!controller.signal.aborted) {
        setResponse((prev) => ({
          total: response.total,
          skip: response.skip,
          limit: response.limit,
          data: prev ? [...prev.data, ...response.data] : response.data,
        }));
        setError(null);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      if (!controller.signal.aborted) {
        setError(
          error instanceof Error ? error : new Error("Something went wrong"),
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [fetcher, pageSize, skip]);

  const loadMore = useCallback(() => {
    setSkip((prev) => prev + pageSize);
  }, [pageSize]);

  const refresh = useCallback(() => {
    setError(null);
    setResponse(null);
    setSkip(0);
    setRefreshVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    executeCall();

    return () => abortControllerRef.current?.abort();
  }, [executeCall, refreshVersion]);

  return {
    data: response?.data,
    isLoading,
    error,
    totalItems: response?.total,
    hasMore: (response?.total ?? 0) - (response?.data ?? []).length > 0,
    loadMore,
    refetch: executeCall,
    refresh,
  };
};

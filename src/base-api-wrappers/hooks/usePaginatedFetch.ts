import { useCallback, useEffect, useRef, useState } from "react";

type FetcherReturn<T> = {
  total: number;
  skip: number;
  limit: number;
  data: T[];
};

type PaginatedFetchType<T> = {
  pageSize: number;
  fetcher: (
    limit: number,
    skip: number,
    signal?: AbortSignal,
  ) => Promise<FetcherReturn<T>>;
};

export const usePaginatedFetch = <T>({
  pageSize,
  fetcher,
}: PaginatedFetchType<T>) => {
  const [response, setResponse] = useState<FetcherReturn<T> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const skipRef = useRef(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const executeCall = useCallback(
    async (isRefetch = false) => {
      abortControllerRef.current?.abort();

      const controller = new AbortController();

      abortControllerRef.current = controller;

      try {
        setIsLoading(true);
        setError(null);

        const nextPage = await fetcher(
          pageSize,
          skipRef.current,
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setResponse((prev) => {
            return {
              total: nextPage.total,
              skip: nextPage.skip,
              limit: nextPage.limit,
              data: !prev
                ? nextPage.data
                : !isRefetch
                  ? [...prev.data, ...nextPage.data]
                  : nextPage.skip >= prev.data.length
                    ? [...prev.data, ...nextPage.data]
                    : [
                        ...prev.data.slice(0, nextPage.skip),
                        ...nextPage.data,
                        ...prev.data.slice(nextPage.skip + nextPage.limit),
                      ],
            };
          });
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
    },
    [fetcher, pageSize],
  );

  const loadMore = useCallback(() => {
    skipRef.current = skipRef.current + pageSize;
    executeCall();
  }, [executeCall, pageSize]);

  const refresh = useCallback(() => {
    skipRef.current = 0;
    setError(null);
    setResponse(null);
    executeCall();
  }, [executeCall]);

  const refetch = useCallback(() => {
    executeCall(true);
  }, [executeCall]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    executeCall();

    return () => abortControllerRef.current?.abort();
  }, [executeCall]);

  return {
    data: response?.data,
    isLoading,
    error,
    totalItems: response?.total,
    hasMore: (response?.total ?? 0) - (response?.data ?? []).length > 0,
    loadMore,
    refetch,
    refresh,
  };
};

import { useCallback, useEffect, useRef, useState } from "react";

export const useFetch = <T>(
  fetcher: (signal?: AbortSignal) => Promise<T>,
  autoFetch = true,
) => {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestId = useRef(0);

  const executeCall = useCallback(
    async (signal?: AbortSignal) => {
      const id = ++requestId.current;

      setIsLoading(true);
      setError(null);

      try {
        const result = await fetcher(signal);

        if (!signal?.aborted && id === requestId.current) {
          setData(result);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        if (!signal?.aborted && id === requestId.current) {
          setError(
            error instanceof Error
              ? error
              : new Error("Something went wrong with the request"),
          );
        }
      } finally {
        if (!signal?.aborted && id === requestId.current) {
          setIsLoading(false);
        }
      }
    },
    [fetcher],
  );

  const initiateRequest = useCallback(() => {
    abortControllerRef.current?.abort();

    abortControllerRef.current = new AbortController();

    executeCall(abortControllerRef.current.signal);
  }, [executeCall]);

  useEffect(() => {
    if (!autoFetch) return;

    initiateRequest();

    return () => abortControllerRef.current?.abort();
  }, [initiateRequest, autoFetch]);

  return { data, isLoading, error, refetch: initiateRequest };
};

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

  const executeCall = useCallback(async () => {
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const id = ++requestId.current;

    setIsLoading(true);
    setError(null);

    try {
      const result = await fetcher(controller.signal);

      if (!controller.signal.aborted && id === requestId.current) {
        setData(result);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;

      if (!controller.signal.aborted && id === requestId.current) {
        setError(
          error instanceof Error
            ? error
            : new Error("Something went wrong with the request"),
        );
      }
    } finally {
      if (!controller.signal.aborted && id === requestId.current) {
        setIsLoading(false);
      }
    }
  }, [fetcher]);

  useEffect(() => {
    if (!autoFetch) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    executeCall();

    return () => abortControllerRef.current?.abort();
  }, [executeCall, autoFetch]);

  return { data, isLoading, error, refetch: executeCall };
};

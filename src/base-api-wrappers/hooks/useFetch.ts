import { useEffect, useState } from "react";

export const useFetch = <T>(fetcher: (signal?: AbortSignal) => Promise<T>) => {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const executeCall = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await fetcher(controller.signal);

        if (!controller.signal.aborted) {
          setData(result);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;

        if (!controller.signal.aborted) {
          setData(null);
          setError(
            error instanceof Error
              ? error.message
              : "Something went wrong with the request",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    executeCall();

    return () => controller.abort();
  }, [fetcher]);

  return [data, isLoading, error] as const;
};

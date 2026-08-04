import { useEffect, useRef, useState } from "react";

type InfiniteScrollType = {
  loadMore: () => void | Promise<void>;
  observerOptions?: IntersectionObserverInit;
  isLoading?: boolean;
  hasMore?: boolean;
};

export const useInfiniteScroll = <T extends HTMLElement = HTMLElement>({
  loadMore,
  observerOptions,
  isLoading,
  hasMore,
}: InfiniteScrollType) => {
  const [sentinelRef, setSentinelRef] = useState<T | null>(null);

  const isLoadingRef = useRef(isLoading);

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  useEffect(() => {
    if (!sentinelRef) {
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (isLoadingRef.current || !hasMore) return;
      if (entry.isIntersecting) {
        observer.unobserve(entry.target);
        loadMore();
      }
    }, observerOptions);

    observer.observe(sentinelRef);

    return () => observer.disconnect();
  }, [loadMore, sentinelRef, observerOptions, hasMore]);

  return { sentinelRef: setSentinelRef };
};

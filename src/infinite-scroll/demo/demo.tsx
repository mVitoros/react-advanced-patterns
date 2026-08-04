import { useCallback, useState } from "react";
import { usePaginatedFetch } from "../../base-api-wrappers/hooks/usePaginatedFetch";
import { useInfiniteScroll } from "../useInfiniteScroll";
import "./demo.css";

type Product = {
  id: number;
  title: string;
  brand: string;
  category: string;
  price: number;
  stock: number;
  thumbnail: string;
};

const INITIAL_PAGE_SIZE = 12;

const wait = (duration: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(resolve, duration);

    if (!signal) return;

    const onAbort = () => {
      clearTimeout(timeout);
      reject(new DOMException("Aborted", "AbortError"));
    };

    signal.addEventListener("abort", onAbort, { once: true });
  });

export const InfiniteScrollDemoPage = () => {
  const [instanceKey, setInstanceKey] = useState(0);

  return (
    <InfiniteScrollFeed
      key={instanceKey}
      onRefreshFromStart={() => setInstanceKey((prev) => prev + 1)}
    />
  );
};

function InfiniteScrollFeed({
  onRefreshFromStart,
}: {
  onRefreshFromStart: () => void;
}) {
  const [offset, setOffset] = useState(0);

  const fetchProducts = useCallback(
    async (limit: number, skip: number, signal?: AbortSignal) => {
      const randomDelay = 220 + Math.floor(Math.random() * 480);
      await wait(randomDelay, signal);

      const response = await fetch(
        `https://dummyjson.com/products?limit=${limit}&skip=${skip}&select=id,title,brand,category,price,stock,thumbnail`,
        { signal },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch products.");
      }

      const data: {
        total: number;
        skip: number;
        limit: number;
        products: Product[];
      } = await response.json();

      return {
        total: data.total,
        skip: data.skip,
        limit: data.limit,
        data: data.products,
      };
    },
    [],
  );

  const { data, isLoading, error, totalItems, hasMore, loadMore } =
    usePaginatedFetch<Product>({
      pageSize: INITIAL_PAGE_SIZE,
      fetcher: fetchProducts,
    });

  const { sentinelRef } = useInfiniteScroll({ loadMore, isLoading, hasMore });

  const loadedItems = data?.length ?? 0;
  const maxOffset = Math.max(0, INITIAL_PAGE_SIZE - 1);
  const clampedOffset = Math.min(Math.max(offset, 0), maxOffset);
  const sentinelIndex = hasMore
    ? Math.max(0, loadedItems - 1 - clampedOffset)
    : -1;

  return (
    <main className="iscroll-app">
      <div className="iscroll-container">
        <header className="iscroll-hero">
          <h1>useInfiniteScroll Playground</h1>
          <p>
            Uses only the provided hooks: one large initial page load, then
            loading continues when the last item enters the viewport.
          </p>
        </header>

        <section className="iscroll-toolbar">
          <span>
            Loaded {loadedItems}
            {totalItems ? ` / ${totalItems}` : ""}
          </span>
          <div className="iscroll-toolbar-controls">
            <label htmlFor="sentinelOffset">
              Load Trigger Position: {clampedOffset}
            </label>
            <input
              id="sentinelOffset"
              className="iscroll-range"
              type="range"
              min={0}
              max={maxOffset}
              step={1}
              value={clampedOffset}
              onChange={(e) => setOffset(Number(e.target.value))}
            />
            <small className="iscroll-range-help">
              0 = last card, higher = triggers earlier
            </small>
          </div>
          <span
            className={`iscroll-fetching ${isLoading && loadedItems > 0 ? "iscroll-fetching-visible" : ""}`}
            aria-live="polite"
          >
            Fetching more...
          </span>
          <button
            className="iscroll-secondary"
            onClick={onRefreshFromStart}
            disabled={isLoading}
          >
            Refresh From Start
          </button>
        </section>

        {loadedItems === 0 && !error && (
          <div className="iscroll-notice">Loading products...</div>
        )}

        {error && <div className="iscroll-notice">{error.message}</div>}

        {data && data.length > 0 && (
          <section className="iscroll-list">
            {data.map((product, index) => (
              <article
                key={product.id}
                ref={index === sentinelIndex ? sentinelRef : undefined}
                className={`iscroll-item ${index === sentinelIndex ? "iscroll-item-sentinel" : ""}`}
              >
                <img
                  src={product.thumbnail}
                  alt={product.title}
                  loading="lazy"
                  className="iscroll-image"
                />
                <div>
                  {index === sentinelIndex && hasMore && (
                    <span className="iscroll-sentinel-chip">Sentinel</span>
                  )}
                  <h3>{product.title}</h3>
                  <p>
                    {product.brand} · {product.category}
                  </p>
                  <small>
                    ${product.price} · Stock {product.stock}
                  </small>
                </div>
              </article>
            ))}
          </section>
        )}

        {isLoading && loadedItems > 0 && (
          <div className="iscroll-notice iscroll-notice-loading-more">
            Loading more products...
          </div>
        )}

        {!hasMore && loadedItems > 0 && (
          <p className="iscroll-end">All products loaded.</p>
        )}
      </div>
    </main>
  );
}

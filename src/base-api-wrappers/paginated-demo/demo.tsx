import { useCallback, useMemo, useRef, useState } from "react";
import { usePaginatedFetch } from "../hooks/usePaginatedFetch";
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

const DEFAULT_PAGE_SIZE = 8;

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

export function PaginatedFetchDemoPage() {
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [resetKey, setResetKey] = useState(0);

  return (
    <main className="pfetch-app">
      <div className="pfetch-container">
        <header className="pfetch-hero">
          <h1>usePaginatedFetch Playground</h1>
          <p>
            Explore incremental loading, restart behavior, and request
            cancellation with a dedicated paginated hook demo.
          </p>
        </header>

        <section className="pfetch-top-controls">
          <label htmlFor="pageSize">Page Size</label>
          <input
            id="pageSize"
            type="number"
            min={2}
            max={24}
            step={1}
            value={pageSize}
            onChange={(e) =>
              setPageSize(Math.max(1, Number(e.target.value) || 1))
            }
          />

          <button
            className="pfetch-secondary"
            onClick={() => setResetKey((prev) => prev + 1)}
          >
            Recreate Hook Instance
          </button>
        </section>

        <PaginatedFeed key={`${pageSize}-${resetKey}`} pageSize={pageSize} />
      </div>
    </main>
  );
}

function PaginatedFeed({ pageSize }: { pageSize: number }) {
  const [backendCalls, setBackendCalls] = useState(0);
  const [lastLatency, setLastLatency] = useState<number | null>(null);
  const [forcedErrors, setForcedErrors] = useState(0);
  const forceErrorRef = useRef(false);

  const fetchProducts = useCallback(
    async (limit: number, skip: number, signal?: AbortSignal) => {
      const startTime = performance.now();

      setBackendCalls((count) => count + 1);

      if (forceErrorRef.current) {
        forceErrorRef.current = false;
        throw new Error("Forced demo error: simulated pagination failure.");
      }

      const randomDelay = 280 + Math.floor(Math.random() * 900);
      await wait(randomDelay, signal);

      const response = await fetch(
        `https://dummyjson.com/products?limit=${limit}&skip=${skip}&select=id,title,brand,category,price,stock,thumbnail`,
        { signal },
      );

      if (!response.ok) {
        throw new Error("Failed to fetch paginated products.");
      }

      const data: {
        total: number;
        skip: number;
        limit: number;
        products: Product[];
      } = await response.json();

      setLastLatency(Math.round(performance.now() - startTime));

      return {
        total: data.total,
        skip: data.skip,
        limit: data.limit,
        data: data.products,
      };
    },
    [],
  );

  const {
    data,
    isLoading,
    error,
    totalItems,
    hasMore,
    loadMore,
    refresh,
    refetch,
  } = usePaginatedFetch<Product>({ pageSize, fetcher: fetchProducts });

  const loadedItems = data?.length ?? 0;

  const status = useMemo(() => {
    if (isLoading && loadedItems === 0) return "pending";
    if (error) return "error";
    if (loadedItems === 0) return "empty";
    if (isLoading) return "loading-more";
    return "ready";
  }, [error, isLoading, loadedItems]);

  const handleForceError = () => {
    forceErrorRef.current = true;
    setForcedErrors((count) => count + 1);
    loadMore();
  };

  return (
    <>
      <section className="pfetch-stats">
        <StatCard title="Status">
          <span className={`pfetch-badge pfetch-badge-${status}`}>
            {status}
          </span>
        </StatCard>

        <StatCard title="Page Size">
          <strong>{pageSize}</strong>
        </StatCard>

        <StatCard title="Loaded">
          <strong>
            {loadedItems}
            {totalItems ? ` / ${totalItems}` : ""}
          </strong>
        </StatCard>

        <StatCard title="Backend Calls">
          <strong>{backendCalls}</strong>
        </StatCard>

        <StatCard title="Last Latency">
          <strong>{lastLatency ? `${lastLatency}ms` : "-"}</strong>
        </StatCard>

        <StatCard title="Forced Errors">
          <strong>{forcedErrors}</strong>
        </StatCard>
      </section>

      <section className="pfetch-actions">
        <button
          className="pfetch-primary"
          onClick={() => loadMore()}
          disabled={!hasMore || isLoading}
        >
          {isLoading && loadedItems > 0
            ? "Loading..."
            : hasMore
              ? "Load More"
              : "No More Items"}
        </button>

        <button className="pfetch-primary" onClick={() => refetch()}>
          {isLoading && loadedItems > 0 ? "Loading..." : "Refetch"}
        </button>

        <button
          className="pfetch-secondary"
          onClick={() => refresh()}
          disabled={isLoading}
        >
          Refresh From Start
        </button>

        <button
          className="pfetch-danger"
          onClick={handleForceError}
          disabled={isLoading || !hasMore}
        >
          Force Error On Next Request
        </button>
      </section>

      {isLoading && loadedItems === 0 && (
        <div className="pfetch-notice pfetch-notice-info">
          Loading first page...
        </div>
      )}

      {error && (
        <div className="pfetch-notice pfetch-notice-error">
          Request failed: {error.message}
        </div>
      )}

      {data && data.length > 0 && (
        <section className="pfetch-grid">
          {data.map((product) => (
            <article key={product.id} className="pfetch-card">
              <img src={product.thumbnail} alt={product.title} loading="lazy" />
              <h3>{product.title}</h3>
              <p className="pfetch-subtitle">
                {product.brand} · {product.category}
              </p>
              <p>${product.price}</p>
              <small>Stock: {product.stock}</small>
            </article>
          ))}
        </section>
      )}

      <section className="pfetch-timeline">
        <h3>Try these interactions</h3>
        <ul>
          <li>Load more pages and watch loaded count increase.</li>
          <li>Change page size and recreate the hook instance.</li>
          <li>Click Force Error to verify error handling state.</li>
          <li>Refresh from start to restart pagination from page one.</li>
        </ul>
      </section>
    </>
  );
}

function StatCard({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <div className="pfetch-card-stat">
      <span>{title}</span>
      {children}
    </div>
  );
}

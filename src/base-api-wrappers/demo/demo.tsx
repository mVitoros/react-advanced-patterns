import { useCallback, useMemo, useRef, useState } from "react";
import { api } from "../apiClient";
import { useFetch } from "../hooks/useFetch";
import styles from "./demo.module.css";

type User = {
  id: number;
  name: string;
  username: string;
  email: string;
  address: {
    street: string;
    city: string;
  };
  company: {
    name: string;
  };
};

type Post = {
  userId: number;
  id: number;
  title: string;
  body: string;
};

type Resource = "users" | "posts";

type DemoRow = {
  id: number;
  title: string;
  subtitle: string;
  detailA: string;
  detailB: string;
};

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

const normalizeUsers = (users: User[]): DemoRow[] => {
  return users.map((user) => ({
    id: user.id,
    title: user.name,
    subtitle: `@${user.username}`,
    detailA: `${user.company.name} - ${user.email}`,
    detailB: `${user.address.street}, ${user.address.city}`,
  }));
};

const normalizePosts = (posts: Post[]): DemoRow[] => {
  return posts.map((post) => ({
    id: post.id,
    title: post.title,
    subtitle: `Author #${post.userId}`,
    detailA: post.body,
    detailB: "Fetched via GET /posts",
  }));
};

export const BaseApiWrappersDemoPage = () => {
  const [resource, setResource] = useState<Resource>("users");
  const [limit, setLimit] = useState(6);
  const [backendCalls, setBackendCalls] = useState(0);
  const [lastDuration, setLastDuration] = useState<number | null>(null);

  const [draftTitle, setDraftTitle] = useState("Shipping API wrappers");
  const [draftBody, setDraftBody] = useState(
    "Strong base wrappers reduce repeated request boilerplate.",
  );
  const [mutationCalls, setMutationCalls] = useState(0);
  const forceErrorRef = useRef(false);

  const fetchCollection = useCallback(
    async (signal?: AbortSignal): Promise<DemoRow[]> => {
      const startTime = performance.now();

      setBackendCalls((count) => count + 1);

      if (forceErrorRef.current) {
        forceErrorRef.current = false;
        throw new Error("Forced demo error: simulated GET failure.");
      }

      const fakeNetworkDelay = 300 + Math.floor(Math.random() * 1200);
      await wait(fakeNetworkDelay, signal);

      if (resource === "users") {
        const users = await api.get<User[]>(`users?_limit=${limit}`, {
          signal,
        });
        setLastDuration(Math.round(performance.now() - startTime));
        return normalizeUsers(users);
      }

      const posts = await api.get<Post[]>(`posts?_limit=${limit}`, { signal });
      setLastDuration(Math.round(performance.now() - startTime));
      return normalizePosts(posts);
    },
    [limit, resource],
  );

  const {
    data: rows,
    isLoading,
    error,
    refetch,
  } = useFetch<DemoRow[]>(fetchCollection);

  const createPost = useCallback(
    async (signal?: AbortSignal) => {
      setMutationCalls((count) => count + 1);

      return api.post<Post>(
        "posts",
        {
          userId: 1,
          title: draftTitle,
          body: draftBody,
        },
        { signal },
      );
    },
    [draftBody, draftTitle],
  );

  const {
    data: createdPost,
    isLoading: isCreating,
    error: createError,
    refetch: triggerCreatePost,
  } = useFetch<Post>(createPost, false);

  const status = useMemo(() => {
    if (isLoading) return "pending";
    if (error) return "error";
    if (!rows?.length) return "empty";
    return "fulfilled";
  }, [error, isLoading, rows?.length]);

  const handleForceError = () => {
    forceErrorRef.current = true;
    refetch();
  };

  return (
    <main className={styles.app}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <h1>Base API Wrappers Playground</h1>
          <p>
            Showcase for a typed request layer with reusable GET and POST flows,
            request cancellation, and UI-level state orchestration.
          </p>
        </header>

        <section className={styles.stats}>
          <StatCard title="Status">
            <span className={`${styles.badge} ${styles[`badge_${status}`]}`}>
              {status}
            </span>
          </StatCard>

          <StatCard title="Resource">
            <strong>/{resource}</strong>
          </StatCard>

          <StatCard title="Rows Loaded">
            <strong>{rows?.length ?? 0}</strong>
          </StatCard>

          <StatCard title="Backend Calls">
            <strong>{backendCalls}</strong>
          </StatCard>

          <StatCard title="Last Duration">
            <strong>{lastDuration ? `${lastDuration}ms` : "-"}</strong>
          </StatCard>

          <StatCard title="POST Calls">
            <strong>{mutationCalls}</strong>
          </StatCard>
        </section>

        <section className={styles.controls}>
          <label htmlFor="resource">Resource</label>
          <select
            id="resource"
            value={resource}
            onChange={(e) => setResource(e.target.value as Resource)}
          >
            <option value="users">users</option>
            <option value="posts">posts</option>
          </select>

          <label htmlFor="limit">Rows</label>
          <input
            id="limit"
            type="number"
            min={1}
            max={10}
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value) || 1)}
          />

          <button className={styles.primaryButton} onClick={refetch}>
            Refetch Collection
          </button>

          <button className={styles.dangerButton} onClick={handleForceError}>
            Force GET Error
          </button>
        </section>

        {isLoading && (
          <div className={`${styles.notice} ${styles.notice_info}`}>
            Loading collection from /{resource}...
          </div>
        )}

        {error && (
          <div className={`${styles.notice} ${styles.notice_error}`}>
            GET failed: {error.message}
          </div>
        )}

        {rows && rows.length > 0 && (
          <section className={styles.grid}>
            {rows.map((row) => (
              <article key={row.id} className={styles.card}>
                <p className={styles.cardTag}>ID #{row.id}</p>
                <h3>{row.title}</h3>
                <p className={styles.subtitle}>{row.subtitle}</p>
                <p>{row.detailA}</p>
                <p>{row.detailB}</p>
              </article>
            ))}
          </section>
        )}

        <section className={styles.mutationPanel}>
          <h2>POST Wrapper Demo</h2>
          <p>
            This block uses the same client abstraction to create a resource
            manually with useFetch(autoFetch = false).
          </p>

          <label htmlFor="postTitle">Title</label>
          <input
            id="postTitle"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
          />

          <label htmlFor="postBody">Body</label>
          <textarea
            id="postBody"
            rows={4}
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
          />

          <button
            className={styles.secondaryButton}
            onClick={triggerCreatePost}
            disabled={isCreating}
          >
            {isCreating ? "Creating..." : "Create Post"}
          </button>

          {createError && (
            <div className={`${styles.notice} ${styles.notice_error}`}>
              POST failed: {createError.message}
            </div>
          )}

          {createdPost && (
            <div className={`${styles.notice} ${styles.notice_success}`}>
              Created post #{createdPost.id}: {createdPost.title}
            </div>
          )}
        </section>

        <section className={styles.timeline}>
          <h3>Try this walkthrough</h3>
          <ul>
            <li>Switch between users and posts to hit different endpoints.</li>
            <li>Change rows and refetch to verify query parameter handling.</li>
            <li>
              Trigger multiple refetches quickly and observe stable state.
            </li>
            <li>Submit the POST form to validate mutation wrapper behavior.</li>
          </ul>
        </section>
      </div>
    </main>
  );
};

function StatCard({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <div className={styles.statCard}>
      <span>{title}</span>
      {children}
    </div>
  );
}

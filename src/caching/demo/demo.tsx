import { useState } from "react";
import { useQuery } from "../hooks/useQuery";
import "./demo.css";
import { DEFAULT_INVALIDATION_TIMER } from "../constants";

const millisecToSec = (millisec: number) => millisec / 1000;
const secToMillisec = (sec: number) => sec * 1000;

type Users = {
  results: {
    name: {
      first: string;
      last: string;
    };
    phone: string;
    email: string;
  }[];
};

export function CacheDemoPage() {
  const [backendCalls, setBackendCalls] = useState(0);
  const [staleTime, setStaleTime] = useState(DEFAULT_INVALIDATION_TIMER);

  const [staleTimeInput, setStaleTimeInput] = useState(
    String(millisecToSec(DEFAULT_INVALIDATION_TIMER)),
  );

  const fetchUsers = async (): Promise<Users> => {
    setBackendCalls((count) => count + 1);

    const response = await fetch("https://randomuser.me/api/");

    if (!response.ok) {
      throw new Error("Something went wrong");
    }

    const users: Users = await response.json();

    const delay = Math.floor(Math.random() * (2500 - 300 + 1)) + 300;

    console.log(`Simulated network delay: ${delay}ms`);

    await new Promise((resolve) => setTimeout(resolve, delay));

    return users;
  };

  const { data, status, isLoading, isFetching, error, refetch, invalidate } =
    useQuery({
      fetcherFn: fetchUsers,
      key: "users",
      staleTime: staleTime,
    });

  const handleRefetch = () => {
    refetch();
  };

  const handleStaleTimeChange = (value: string) => {
    setStaleTimeInput(value);

    if (value === "") return;

    const nextValueInSec = Number(value);

    if (Number.isNaN(nextValueInSec)) return;

    const nextStaleTime = secToMillisec(nextValueInSec);

    setStaleTime(nextStaleTime);
  };

  const handleStaleTimeBlur = () => {
    if (staleTimeInput === "") {
      setStaleTimeInput(String(millisecToSec(staleTime)));
    }
  };

  const user = data?.results[0];

  return (
    <main className="app">
      <div className="container">
        <header className="hero">
          <h1>Custom Query Cache</h1>
          <p>
            Demonstrating caching, stale-while-revalidate, invalidation and
            request deduplication.
          </p>
        </header>

        <section className="stats">
          <StatCard title="Status">
            <span className={`badge badge-${status}`}>{status}</span>
          </StatCard>

          <StatCard title="Loading">
            <strong>{String(isLoading)}</strong>
          </StatCard>

          <StatCard title="Fetching">
            <strong>{String(isFetching)}</strong>
          </StatCard>

          <StatCard title="Backend Calls">
            <strong>{backendCalls}</strong>
          </StatCard>
        </section>

        {user && (
          <section className="user-card">
            <div className="avatar">{user.name.first.charAt(0)}</div>

            <div className="details">
              <h2>
                {user.name.first} {user.name.last}
              </h2>

              <p>{user.email}</p>
              <p>{user.phone}</p>
            </div>
          </section>
        )}

        <section className="controls">
          <label htmlFor="staleTime">Stale Time (sec)</label>

          <input
            id="staleTime"
            type="number"
            value={staleTimeInput}
            onChange={(e) => handleStaleTimeChange(e.target.value)}
            onBlur={handleStaleTimeBlur}
          />

          <small>
            Current stale time: <strong>{millisecToSec(staleTime)}sec</strong>
          </small>
        </section>

        <section className="actions">
          <button className="primary" onClick={handleRefetch}>
            Refetch
          </button>

          <button className="secondary" onClick={() => invalidate()}>
            Invalidate Cache
          </button>
        </section>

        {isLoading && (
          <div className="notice info">⏳ Initial request in progress...</div>
        )}

        {!isLoading && isFetching && (
          <div className="notice warning">
            🔄 Refreshing in background while cached data stays visible.
          </div>
        )}

        {error && <div className="notice error">❌ {error.message}</div>}

        <section className="timeline">
          <h3>Try these interactions</h3>

          <ul>
            <li>
              Initial load → <b>pending</b>
            </li>
            <li>Refetch before cache expiry → avoided backend call</li>
            <li>
              Wait for cache expiry → <b>refreshing</b>
            </li>
            <li>Invalidate cache → fresh backend request</li>
          </ul>
        </section>
      </div>
    </main>
  );
}

function StatCard({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <div className="card">
      <span>{title}</span>
      {children}
    </div>
  );
}

import { VirtualizedList } from "../VirtualizedList";
import { useMemo, useState } from "react";
import "./demo.css";

type DataType = {
  id: number;
  name: string;
  age: number;
  city: string;
  role: string;
};

const DEFAULT_COUNT = 3000;
const DEFAULT_OVERSCAN = 6;
const DEFAULT_VIEWPORT = 360;

const names = [
  "Mia",
  "Liam",
  "Sophia",
  "Noah",
  "Emma",
  "Oliver",
  "Ava",
  "Lucas",
  "Amelia",
  "Ethan",
  "Zoe",
  "Mason",
];

const cities = [
  "Berlin",
  "Warsaw",
  "Oslo",
  "Lisbon",
  "Prague",
  "Vienna",
  "Seoul",
  "Tokyo",
  "Helsinki",
  "Dublin",
];

const roles = [
  "Frontend Engineer",
  "Backend Engineer",
  "Product Designer",
  "Data Analyst",
  "QA Engineer",
  "DevOps Engineer",
];

const createRows = (count: number): DataType[] => {
  return Array.from({ length: count }, (_, index) => {
    const id = index + 1;

    return {
      id,
      name: `${names[index % names.length]} ${String.fromCharCode(65 + (index % 26))}.`,
      age: 21 + (index % 39),
      city: cities[(index * 3) % cities.length],
      role: roles[(index * 5) % roles.length],
    };
  });
};

export const VirtualizedListDemoPage = () => {
  const [rowCount, setRowCount] = useState(DEFAULT_COUNT);
  const [overscan, setOverscan] = useState(DEFAULT_OVERSCAN);
  const [viewportHeight, setViewportHeight] = useState(DEFAULT_VIEWPORT);

  const rows = useMemo(() => createRows(rowCount), [rowCount]);
  const estimatedRenderedRows = Math.ceil(viewportHeight / 64) + overscan * 2;

  const renderer = (item: DataType) => {
    return (
      <div className="vlist-row">
        <div className="vlist-primary">
          <strong>{item.name}</strong>
          <small>
            #{item.id} · {item.role}
          </small>
        </div>

        <div className="vlist-secondary">
          <span>{item.city}</span>
          <span>{item.age}y</span>
        </div>
      </div>
    );
  };

  return (
    <main className="vlist-app">
      <div className="vlist-container">
        <header className="vlist-hero">
          <h1>Virtualized List Playground</h1>

          <p>
            Render thousands of records smoothly by mounting only the rows
            currently visible in the viewport.
          </p>
        </header>

        <section className="vlist-stats">
          <StatCard title="Total Rows">
            <strong>{rows.length.toLocaleString()}</strong>
          </StatCard>

          <StatCard title="Overscan">
            <strong>{overscan}</strong>
          </StatCard>

          <StatCard title="Viewport Height">
            <strong>{viewportHeight}px</strong>
          </StatCard>

          <StatCard title="Estimated Mounted Rows">
            <strong>{estimatedRenderedRows}</strong>
          </StatCard>
        </section>

        <section className="vlist-controls">
          <label htmlFor="rowCount">Rows</label>
          <input
            id="rowCount"
            type="number"
            min={100}
            max={20000}
            step={100}
            value={rowCount}
            onChange={(e) => setRowCount(Number(e.target.value) || 100)}
          />

          <label htmlFor="overscan">Overscan</label>
          <input
            id="overscan"
            type="range"
            min={0}
            max={20}
            step={1}
            value={overscan}
            onChange={(e) => setOverscan(Number(e.target.value))}
          />

          <label htmlFor="viewportHeight">Viewport (px)</label>
          <input
            id="viewportHeight"
            type="range"
            min={220}
            max={640}
            step={20}
            value={viewportHeight}
            onChange={(e) => setViewportHeight(Number(e.target.value))}
          />
        </section>

        <section className="vlist-demo">
          <VirtualizedList
            items={rows}
            renderItem={renderer}
            getKey={(item) => item.id}
            overscan={overscan}
            style={{ height: `${viewportHeight}px` }}
          />
        </section>

        <section className="vlist-notes">
          <h3>What to try</h3>

          <ul>
            <li>Increase rows to 10,000+ and scroll quickly.</li>
            <li>Lower overscan to minimize mounted rows.</li>
            <li>Raise overscan to make scroll feel smoother.</li>
            <li>Resize viewport and observe mounted row estimate.</li>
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
    <div className="vlist-card">
      <span>{title}</span>
      {children}
    </div>
  );
}

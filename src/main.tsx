//import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { QueryProvider } from "./caching/context.tsx";
import Cache from "./caching/cache.ts";

const cache = new Cache();

createRoot(document.getElementById("root")!).render(
  // <StrictMode>
  <QueryProvider cache={cache}>
    <App />
  </QueryProvider>,
  // </StrictMode>,
);

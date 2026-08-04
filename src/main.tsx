//import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { QueryProvider } from "./caching/hooks/context/context.tsx";
import Cache from "./caching/cache.ts";
import { createBrowserRouter, RouterProvider } from "react-router";
import { CacheDemoPage } from "./caching/demo/demo.tsx";
import { VirtualizedListDemoPage } from "./virtualization/demo/demo.tsx";
import { BaseApiWrappersDemoPage } from "./base-api-wrappers/demo/demo.tsx";
import { PaginatedFetchDemoPage } from "./base-api-wrappers/paginated-demo/demo.tsx";
import { InfiniteScrollDemoPage } from "./infinite-scroll/demo/demo.tsx";

const cache = new Cache(10 * 1000);

const router = createBrowserRouter([
  {
    path: "/",
    Component: CacheDemoPage,
  },
  {
    path: "list",
    Component: VirtualizedListDemoPage,
  },
  {
    path: "api",
    Component: BaseApiWrappersDemoPage,
  },
  {
    path: "api/paginated",
    Component: PaginatedFetchDemoPage,
  },
  {
    path: "scroll",
    Component: InfiniteScrollDemoPage,
  },
]);

createRoot(document.getElementById("root")!).render(
  // <StrictMode>
  <QueryProvider cache={cache}>
    <RouterProvider router={router} />
  </QueryProvider>,
  // </StrictMode>,
);

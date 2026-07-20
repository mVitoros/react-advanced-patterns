import { createContext, useContext, type ReactNode } from "react";
import type Cache from "../../cache";

const QueryContext = createContext<Cache | null>(null);

export const QueryProvider = ({
  children,
  cache,
}: {
  children: ReactNode;
  cache: Cache;
}) => {
  return (
    <QueryContext.Provider value={cache}>{children}</QueryContext.Provider>
  );
};

export const useQueryContext = () => {
  const queryContext = useContext(QueryContext);

  if (queryContext === undefined) {
    console.warn("useQueryContext cannot be used outside QueryProvider");
    throw new Error("useQueryContext cannot be used outside QueryProvider");
  }

  return queryContext;
};

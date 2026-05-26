import { createContext, useContext, useState, ReactNode } from "react";
import type { BookResult } from "@workspace/api-client-react";

export interface SearchFilters {
  genre?: string;
  publishedAfter?: number;
  publishedBefore?: number;
}

interface SearchContextType {
  results: BookResult[] | null;
  setResults: (results: BookResult[] | null) => void;
  lastQuery: string;
  setLastQuery: (query: string) => void;
  filters: SearchFilters;
  setFilters: (filters: SearchFilters) => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [results, setResults] = useState<BookResult[] | null>(null);
  const [lastQuery, setLastQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>({});

  return (
    <SearchContext.Provider value={{ results, setResults, lastQuery, setLastQuery, filters, setFilters }}>
      {children}
    </SearchContext.Provider>
  );
}

export function useSearchContext() {
  const context = useContext(SearchContext);
  if (context === undefined) {
    throw new Error("useSearchContext must be used within a SearchProvider");
  }
  return context;
}

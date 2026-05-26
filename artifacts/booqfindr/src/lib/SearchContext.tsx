import { createContext, useContext, useState, ReactNode } from "react";
import { BookResult } from "@workspace/api-client-react/src/generated/api.schemas";

interface SearchContextType {
  results: BookResult[] | null;
  setResults: (results: BookResult[] | null) => void;
  lastQuery: string;
  setLastQuery: (query: string) => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export function SearchProvider({ children }: { children: ReactNode }) {
  const [results, setResults] = useState<BookResult[] | null>(null);
  const [lastQuery, setLastQuery] = useState("");

  return (
    <SearchContext.Provider value={{ results, setResults, lastQuery, setLastQuery }}>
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

import { useState } from "react";
import { useLocation } from "wouter";
import { useSearchBooks, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchContext } from "../lib/SearchContext";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const PLACEHOLDERS = [
  "A boy finds out he's a wizard and goes to a magical school in a castle...",
  "An old man fishes alone in the Gulf Stream for 84 days without catching anything...",
  "A dystopian society where books are outlawed and 'firemen' burn any that are found...",
  "Kids are trapped on an island and resort to savagery, involving a conch shell..."
];

const GENRES = [
  { value: "fantasy", label: "Fantasy" },
  { value: "sci-fi", label: "Sci-Fi" },
  { value: "mystery", label: "Mystery" },
  { value: "thriller", label: "Thriller" },
  { value: "romance", label: "Romance" },
  { value: "horror", label: "Horror" },
  { value: "literary", label: "Literary" },
  { value: "historical", label: "Historical" },
  { value: "adventure", label: "Adventure" },
  { value: "young-adult", label: "YA" },
] as const;

export default function Home() {
  const [query, setQuery] = useState("");
  const [, setLocation] = useLocation();
  const searchMutation = useSearchBooks();
  const queryClient = useQueryClient();
  const { setResults, setLastQuery, filters, setFilters } = useSearchContext();
  const [placeholderIndex] = useState(Math.floor(Math.random() * PLACEHOLDERS.length));
  const [showFilters, setShowFilters] = useState(false);

  const [yearFrom, setYearFrom] = useState(filters.publishedAfter ? String(filters.publishedAfter) : "");
  const [yearTo, setYearTo] = useState(filters.publishedBefore ? String(filters.publishedBefore) : "");

  const activeFilterCount =
    (filters.genre ? 1 : 0) +
    (filters.publishedAfter ? 1 : 0) +
    (filters.publishedBefore ? 1 : 0);

  const handleGenreToggle = (value: string) => {
    setFilters({ ...filters, genre: filters.genre === value ? undefined : value });
  };

  const handleYearFrom = (v: string) => {
    setYearFrom(v);
    const n = parseInt(v, 10);
    setFilters({ ...filters, publishedAfter: v && !isNaN(n) && n >= 1000 ? n : undefined });
  };

  const handleYearTo = (v: string) => {
    setYearTo(v);
    const n = parseInt(v, 10);
    setFilters({ ...filters, publishedBefore: v && !isNaN(n) && n >= 1000 ? n : undefined });
  };

  const clearFilters = () => {
    setFilters({});
    setYearFrom("");
    setYearTo("");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    searchMutation.mutate(
      {
        data: {
          query,
          genre: filters.genre as typeof GENRES[number]["value"] | undefined,
          publishedAfter: filters.publishedAfter,
          publishedBefore: filters.publishedBefore,
        },
      },
      {
        onSuccess: (data) => {
          setResults(data.results);
          setLastQuery(query);
          queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
          setLocation("/results");
        },
      }
    );
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-[60vh] max-w-2xl mx-auto w-full">
      <div className="w-full space-y-8 text-center mb-8">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-primary tracking-tight">
            Describe the story.
            <br />
            <span className="text-foreground">We'll find the book.</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Can't remember the title? Tell us about the plot, characters, or even just the vague feeling of the book you're looking for.
          </p>
        </div>

        <form onSubmit={handleSearch} className="w-full relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 rounded-xl blur opacity-25 group-focus-within:opacity-75 transition duration-500"></div>
          <div className="relative flex flex-col items-center bg-card rounded-xl border shadow-sm p-2">
            <Textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={PLACEHOLDERS[placeholderIndex]}
              className="min-h-[120px] text-lg resize-none border-0 focus-visible:ring-0 px-4 py-4 bg-transparent shadow-none"
              disabled={searchMutation.isPending}
              data-testid="input-search-query"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSearch(e);
                }
              }}
            />

            {/* Filter panel */}
            {showFilters && (
              <div className="w-full px-4 pb-3 space-y-4 border-t border-border/50 pt-3">
                {/* Genre chips */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground text-left">Genre</p>
                  <div className="flex flex-wrap gap-1.5">
                    {GENRES.map((g) => (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => handleGenreToggle(g.value)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                          filters.genre === g.value
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-foreground border-border hover:border-primary/50 hover:bg-muted/50"
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date range */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground text-left">Published between</p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="1900"
                      min={1000}
                      max={2100}
                      value={yearFrom}
                      onChange={(e) => handleYearFrom(e.target.value)}
                      className="w-24 h-8 text-sm text-center"
                    />
                    <span className="text-muted-foreground text-sm">—</span>
                    <Input
                      type="number"
                      placeholder={String(new Date().getFullYear())}
                      min={1000}
                      max={2100}
                      value={yearTo}
                      onChange={(e) => handleYearTo(e.target.value)}
                      className="w-24 h-8 text-sm text-center"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="w-full flex justify-between items-center px-2 pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors ${
                    showFilters || activeFilterCount > 0
                      ? "border-primary/40 text-primary bg-primary/5"
                      : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Filters
                  {activeFilterCount > 0 && (
                    <Badge className="h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-primary text-primary-foreground rounded-full ml-0.5">
                      {activeFilterCount}
                    </Badge>
                  )}
                </button>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-3 h-3" />
                    Clear
                  </button>
                )}
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={!query.trim() || searchMutation.isPending}
                className="rounded-lg gap-2"
                data-testid="button-search-submit"
              >
                {searchMutation.isPending ? (
                  <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <Search className="w-5 h-5" />
                )}
                {searchMutation.isPending ? "Searching library..." : "Find Book"}
              </Button>
            </div>
          </div>
        </form>

        {/* Active filter pills below the form */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-2 justify-center -mt-4">
            {filters.genre && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20">
                {GENRES.find((g) => g.value === filters.genre)?.label}
                <button type="button" onClick={() => setFilters({ ...filters, genre: undefined })} className="hover:text-primary/70">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {(filters.publishedAfter || filters.publishedBefore) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/20">
                {filters.publishedAfter && filters.publishedBefore
                  ? `${filters.publishedAfter}–${filters.publishedBefore}`
                  : filters.publishedAfter
                  ? `From ${filters.publishedAfter}`
                  : `Until ${filters.publishedBefore}`}
                <button
                  type="button"
                  onClick={() => {
                    setFilters({ ...filters, publishedAfter: undefined, publishedBefore: undefined });
                    setYearFrom("");
                    setYearTo("");
                  }}
                  className="hover:text-primary/70"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

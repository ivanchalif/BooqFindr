import { useState } from "react";
import { useLocation } from "wouter";
import { useSearchBooks, getGetHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchContext } from "../lib/SearchContext";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const PLACEHOLDERS = [
  "A boy finds out he's a wizard and goes to a magical school in a castle...",
  "An old man fishes alone in the Gulf Stream for 84 days without catching anything...",
  "A dystopian society where books are outlawed and 'firemen' burn any that are found...",
  "Kids are trapped on an island and resort to savagery, involving a conch shell..."
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [, setLocation] = useLocation();
  const searchMutation = useSearchBooks();
  const queryClient = useQueryClient();
  const { setResults, setLastQuery } = useSearchContext();
  const [placeholderIndex] = useState(Math.floor(Math.random() * PLACEHOLDERS.length));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    searchMutation.mutate(
      { data: { query } },
      {
        onSuccess: (data) => {
          setResults(data.results);
          setLastQuery(query);
          queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
          setLocation("/results");
        }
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
            <div className="w-full flex justify-between items-center px-2 pb-2">
              <span className="text-xs text-muted-foreground px-2">Press Enter to search</span>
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
      </div>
    </div>
  );
}

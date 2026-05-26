import { useGetHistory, getGetHistoryQueryKey, useClearHistory } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useSearchContext } from "../lib/SearchContext";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, Trash2, Search, ArrowRight, BookOpen } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { AgentBadge } from "@/components/AgentBadge";

export default function History() {
  const { data: history, isLoading } = useGetHistory({
    query: { queryKey: getGetHistoryQueryKey() }
  });
  const clearHistoryMutation = useClearHistory();
  const queryClient = useQueryClient();
  const { setResults, setLastQuery } = useSearchContext();
  const [, setLocation] = useLocation();

  const handleClearHistory = () => {
    if (confirm("Are you sure you want to clear your search history?")) {
      clearHistoryMutation.mutate(undefined, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetHistoryQueryKey() });
        }
      });
    }
  };

  const handleReRun = (search: any) => {
    if (search.topResults && search.topResults.length > 0) {
      setResults(search.topResults);
      setLastQuery(search.query);
      setLocation("/results");
    }
  };

  return (
    <div className="w-full space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-serif font-bold tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Search History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your past librarian inquiries.
          </p>
        </div>
        {history && history.length > 0 && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleClearHistory}
            disabled={clearHistoryMutation.isPending}
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear All
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
      ) : !history || history.length === 0 ? (
        <div className="text-center py-20 px-4 bg-muted/20 rounded-lg border border-border/50 border-dashed">
          <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h2 className="text-lg font-serif font-semibold mb-2">No history yet</h2>
          <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
            You haven't made any searches. Let the librarian help you find a forgotten book.
          </p>
          <Button onClick={() => setLocation("/")}>
            Start a Search
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <Card key={item.id} className="overflow-hidden hover:border-primary/30 transition-colors">
              <CardContent className="p-0">
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <p className="font-serif italic text-lg leading-snug line-clamp-2 text-foreground/90">
                      "{item.query}"
                    </p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</span>
                      <span>•</span>
                      <span>{item.resultCount} results</span>
                    </div>
                  </div>
                  
                  <Button 
                    variant="secondary" 
                    className="shrink-0 group w-full sm:w-auto"
                    onClick={() => handleReRun(item)}
                    disabled={!item.topResults || item.topResults.length === 0}
                  >
                    View Results
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
                
                {item.topResults && item.topResults.length > 0 && (
                  <div className="bg-muted/30 px-4 py-3 border-t border-border/40 flex flex-wrap gap-3">
                    {item.topResults.slice(0, 3).map((book) => (
                      <div key={book.id} className="flex items-center gap-2 max-w-[200px]">
                        <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <span className="text-xs font-medium truncate text-foreground/70">
                          {book.title}
                        </span>
                      </div>
                    ))}
                    {item.topResults.length > 3 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground italic">
                          +{item.topResults.length - 3} more
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AgentBadge />
    </div>
  );
}

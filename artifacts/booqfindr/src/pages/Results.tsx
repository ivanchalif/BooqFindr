import { useSearchContext } from "../lib/SearchContext";
import { Link, useLocation } from "wouter";
import { AgentBadge } from "@/components/AgentBadge";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookX, Sparkles } from "lucide-react";
import { BookResult } from "@workspace/api-client-react/src/generated/api.schemas";

function BookCard({ book }: { book: BookResult }) {
  const getConfidenceColor = (score: number) => {
    if (score >= 90) return "bg-green-100 text-green-800 border-green-200";
    if (score >= 70) return "bg-yellow-100 text-yellow-800 border-yellow-200";
    return "bg-slate-100 text-slate-800 border-slate-200";
  };

  return (
    <Link href={`/book/${book.id}`}>
      <Card className="h-full overflow-hidden transition-all duration-300 hover:shadow-md hover:-translate-y-1 cursor-pointer border-border/60 hover:border-primary/30 group">
        <div className="flex flex-col h-full">
          <div className="relative aspect-[2/3] w-full bg-muted/30 overflow-hidden flex items-center justify-center">
            {book.coverUrl ? (
              <img 
                src={book.coverUrl} 
                alt={`Cover for ${book.title}`} 
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                loading="lazy"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-secondary/30">
                <BookX className="w-12 h-12 text-muted-foreground/30" />
              </div>
            )}
            <div className="absolute top-2 right-2">
              <Badge variant="outline" className={`${getConfidenceColor(book.confidenceScore)} shadow-sm font-medium backdrop-blur-md`}>
                {book.confidenceScore}% Match
              </Badge>
            </div>
          </div>
          <CardContent className="p-4 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="font-serif font-bold text-lg leading-tight line-clamp-2 mb-1 group-hover:text-primary transition-colors">
                {book.title}
              </h3>
              <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
                {book.authors?.join(", ") || "Unknown Author"}
              </p>
            </div>
            {book.description && (
              <p className="text-xs text-muted-foreground line-clamp-3 mt-2 font-serif italic">
                "{book.description}"
              </p>
            )}
          </CardContent>
        </div>
      </Card>
    </Link>
  );
}

export default function Results() {
  const { results, lastQuery } = useSearchContext();
  const [, setLocation] = useLocation();

  if (!results) {
    setLocation("/");
    return null;
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-serif font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Search Results
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            For: "<span className="italic">{lastQuery}</span>"
          </p>
        </div>
      </div>

      {results.length === 0 ? (
        <div className="text-center py-20 px-4 bg-muted/20 rounded-lg border border-border/50 border-dashed">
          <BookX className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h2 className="text-lg font-serif font-semibold mb-2">No books found</h2>
          <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
            We couldn't find any books matching that description. Try searching again with different details or keywords.
          </p>
          <Button onClick={() => setLocation("/")} variant="outline">
            Try another search
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
          {results.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}

      <AgentBadge />
    </div>
  );
}

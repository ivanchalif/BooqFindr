import { useRoute, useLocation } from "wouter";
import { useGetBook, getGetBookQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, BookX, ExternalLink, Star, FileText, Calendar, Hash } from "lucide-react";
import { AgentBadge } from "@/components/AgentBadge";

export default function BookDetail() {
  const [, params] = useRoute("/book/:bookId");
  const [, setLocation] = useLocation();
  const bookId = params?.bookId;

  const { data: book, isLoading, isError } = useGetBook(bookId || "", {
    query: {
      enabled: !!bookId,
      queryKey: getGetBookQueryKey(bookId || "")
    }
  });

  if (isLoading) {
    return (
      <div className="w-full space-y-6 animate-pulse">
        <Button variant="ghost" disabled className="w-24 h-9" />
        <div className="flex flex-col md:flex-row gap-8">
          <Skeleton className="w-full md:w-1/3 aspect-[2/3] rounded-lg shadow-sm" />
          <div className="flex-1 space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-40 w-full mt-6" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !book) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-serif font-bold text-destructive mb-2">Error loading book</h2>
        <p className="text-muted-foreground mb-6">The book details could not be retrieved.</p>
        <Button onClick={() => window.history.back()}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-10">
      <Button 
        variant="ghost" 
        onClick={() => window.history.back()} 
        className="gap-2 -ml-3 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </Button>

      <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-start">
        <div className="w-full sm:w-2/3 md:w-1/3 max-w-sm mx-auto md:mx-0 shrink-0">
          <div className="aspect-[2/3] rounded-lg overflow-hidden border bg-muted shadow-lg relative">
            {book.coverUrl ? (
              <img 
                src={book.coverUrl} 
                alt={book.title} 
                className="w-full h-full object-cover" 
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookX className="w-16 h-16 text-muted-foreground/30" />
              </div>
            )}
          </div>
          
          <div className="mt-6 flex flex-col gap-2">
            {book.externalLinks?.googleBooks && (
              <Button asChild variant="outline" className="w-full justify-between group">
                <a href={book.externalLinks.googleBooks} target="_blank" rel="noopener noreferrer">
                  View on Google Books
                  <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </a>
              </Button>
            )}
            {book.externalLinks?.amazon && (
              <Button asChild variant="outline" className="w-full justify-between group">
                <a href={book.externalLinks.amazon} target="_blank" rel="noopener noreferrer">
                  Find on Amazon
                  <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </a>
              </Button>
            )}
            {book.externalLinks?.goodreads && (
              <Button asChild variant="outline" className="w-full justify-between group">
                <a href={book.externalLinks.goodreads} target="_blank" rel="noopener noreferrer">
                  View on Goodreads
                  <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </a>
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground leading-tight tracking-tight mb-2">
              {book.title}
            </h1>
            <p className="text-xl text-muted-foreground font-medium">
              By {book.authors?.join(", ") || "Unknown Author"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-border/50 border-b pb-4">
            {book.publishedDate && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>{book.publishedDate}</span>
              </div>
            )}
            {book.pageCount && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground ml-4">
                <FileText className="w-4 h-4" />
                <span>{book.pageCount} pages</span>
              </div>
            )}
            {book.averageRating && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground ml-4">
                <Star className="w-4 h-4 fill-yellow-400 text-yellow-500" />
                <span>{book.averageRating}/5</span>
              </div>
            )}
          </div>

          {book.categories && book.categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {book.categories.map((cat, idx) => (
                <Badge key={idx} variant="secondary" className="font-normal text-xs bg-primary/5 hover:bg-primary/10 text-primary">
                  {cat}
                </Badge>
              ))}
            </div>
          )}

          <div className="prose prose-sm md:prose-base prose-stone max-w-none">
            {book.description ? (
              <p className="text-foreground/90 leading-relaxed font-serif text-lg">
                {book.description}
              </p>
            ) : (
              <p className="italic text-muted-foreground">No description available for this book.</p>
            )}
          </div>

          <div className="pt-6 mt-6 border-t border-border/50">
            <div className="grid grid-cols-2 gap-4 text-sm">
              {book.isbn && (
                <div>
                  <p className="text-muted-foreground mb-1">ISBN</p>
                  <p className="font-mono text-foreground">{book.isbn}</p>
                </div>
              )}
              <div>
                <p className="text-muted-foreground mb-1">Source</p>
                <p className="text-foreground">{book.source}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AgentBadge />
    </div>
  );
}

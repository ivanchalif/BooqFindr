import { Link, useLocation } from "wouter";
import { BookOpen, Settings } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground font-sans">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-md mx-auto items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-serif text-xl font-bold text-primary">
            <BookOpen className="h-6 w-6" />
            <span>BooqFindr</span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/"
              className={`text-sm font-medium transition-colors hover:text-primary ${location === "/" || location === "/results" ? "text-primary" : "text-muted-foreground"}`}
              data-testid="link-home"
            >
              Search
            </Link>
            <Link
              href="/history"
              className={`text-sm font-medium transition-colors hover:text-primary ${location === "/history" ? "text-primary" : "text-muted-foreground"}`}
              data-testid="link-history"
            >
              History
            </Link>
            <Link
              href="/settings"
              className={`flex items-center gap-1 text-sm font-medium transition-colors hover:text-primary ${location === "/settings" ? "text-primary" : "text-muted-foreground"}`}
              data-testid="link-settings"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-screen-md mx-auto px-4 py-6 md:py-8 flex flex-col">
        {children}
      </main>

      <footer className="w-full border-t border-border/40 py-6 mt-auto">
        <div className="container max-w-screen-md mx-auto px-4 flex flex-col items-center justify-center text-center">
          <p className="text-sm text-muted-foreground font-serif italic">
            The digital librarian for forgotten stories.
          </p>
        </div>
      </footer>
    </div>
  );
}

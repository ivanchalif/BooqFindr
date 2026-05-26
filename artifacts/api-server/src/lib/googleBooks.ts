export interface GoogleBookItem {
  id: string;
  volumeInfo: {
    title?: string;
    authors?: string[];
    description?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
    industryIdentifiers?: Array<{ type: string; identifier: string }>;
    publishedDate?: string;
    pageCount?: number;
    categories?: string[];
    averageRating?: number;
    infoLink?: string;
  };
}

export interface NormalizedBook {
  id: string;
  title: string;
  authors: string[];
  description: string | null;
  coverUrl: string | null;
  isbn: string | null;
  publishedDate: string | null;
  pageCount: number | null;
  categories: string[];
  averageRating: number | null;
  source: string;
  infoLink: string | null;
}

const GOOGLE_BOOKS_BASE = "https://www.googleapis.com/books/v1/volumes";
const SOURCE = "Based on Google Books";

export function normalizeBook(item: GoogleBookItem): NormalizedBook {
  const info = item.volumeInfo;
  const isbn =
    info.industryIdentifiers?.find((i) => i.type === "ISBN_13")?.identifier ||
    info.industryIdentifiers?.find((i) => i.type === "ISBN_10")?.identifier ||
    null;

  let coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
  if (coverUrl) {
    coverUrl = coverUrl.replace("http://", "https://");
  }

  return {
    id: item.id,
    title: info.title || "Unknown Title",
    authors: info.authors || [],
    description: info.description || null,
    coverUrl,
    isbn,
    publishedDate: info.publishedDate || null,
    pageCount: info.pageCount || null,
    categories: info.categories || [],
    averageRating: info.averageRating || null,
    source: SOURCE,
    infoLink: info.infoLink || null,
  };
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const NON_FICTION_CATEGORIES = [
  "biography",
  "autobiography",
  "history",
  "science",
  "mathematics",
  "technology",
  "business",
  "economics",
  "politics",
  "self-help",
  "true crime",
  "travel",
  "cooking",
  "health",
  "religion",
  "philosophy",
  "psychology",
  "reference",
  "education",
  "law",
  "medical",
  "sports",
  "nature",
];

const FICTION_SIGNALS = ["fiction", "novel", "fantasy", "mystery", "thriller", "romance"];

function isClearlyNonFiction(book: NormalizedBook): boolean {
  if (book.categories.length === 0) return false;
  const cats = book.categories.map((c) => c.toLowerCase());
  // If any category signals fiction, keep the book
  if (cats.some((c) => FICTION_SIGNALS.some((f) => c.includes(f)))) return false;
  // Only drop if at least one category is an explicit non-fiction subject
  return cats.some((c) => NON_FICTION_CATEGORIES.some((nf) => c.includes(nf)));
}

export async function searchGoogleBooks(query: string, maxResults = 10): Promise<NormalizedBook[]> {
  const url = new URL(GOOGLE_BOOKS_BASE);
  // Append subject:fiction so the API prioritises fiction titles
  url.searchParams.set("q", `${query} subject:fiction`);
  url.searchParams.set("maxResults", String(maxResults));
  url.searchParams.set("printType", "books");
  url.searchParams.set("langRestrict", "en");

  const apiKey = process.env.GOOGLE_BOOKS_API_KEY;
  if (apiKey) {
    url.searchParams.set("key", apiKey);
  }

  const RETRY_DELAYS = [2000, 5000];

  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    const res = await fetch(url.toString());

    if (res.status === 429) {
      if (attempt < RETRY_DELAYS.length) {
        await delay(RETRY_DELAYS[attempt]);
        continue;
      }
      throw new Error("Google Books API error: 429");
    }

    if (!res.ok) {
      throw new Error(`Google Books API error: ${res.status}`);
    }

    const data = (await res.json()) as { items?: GoogleBookItem[] };
    if (!data.items) return [];
    return data.items.map(normalizeBook).filter((b) => !isClearlyNonFiction(b));
  }

  return [];
}

function normalizeKey(title: string, authors: string[]): string {
  const t = title.toLowerCase().replace(/[^a-z0-9]/g, "");
  const a = authors
    .map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ""))
    .sort()
    .join("");
  return `${t}||${a}`;
}

export function deduplicateBooks(books: NormalizedBook[]): NormalizedBook[] {
  const seen = new Set<string>();
  const result: NormalizedBook[] = [];
  for (const book of books) {
    const key = normalizeKey(book.title, book.authors);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(book);
    }
  }
  return result;
}

export async function multiQuerySearch(queries: string[]): Promise<NormalizedBook[]> {
  const allResults: NormalizedBook[] = [];
  const limited = queries.slice(0, 3);
  for (let i = 0; i < limited.length; i++) {
    if (i > 0) await delay(800);
    try {
      const results = await searchGoogleBooks(limited[i], 10);
      allResults.push(...results);
    } catch (err) {
      console.error(`Search failed for query "${limited[i]}":`, err);
    }
  }
  return deduplicateBooks(allResults);
}

export function computeConfidenceScore(book: NormalizedBook, userQuery: string): number {
  const query = userQuery.toLowerCase();
  const words = query.split(/\s+/).filter((w) => w.length > 3);

  let score = 40;

  const titleLower = book.title.toLowerCase();
  const descLower = (book.description || "").toLowerCase();
  const authorsLower = book.authors.join(" ").toLowerCase();

  let matchedWords = 0;
  for (const word of words) {
    if (titleLower.includes(word) || descLower.includes(word) || authorsLower.includes(word)) {
      matchedWords++;
    }
  }

  if (words.length > 0) {
    score += Math.round((matchedWords / words.length) * 45);
  }

  if (book.coverUrl) score += 5;
  if (book.description && book.description.length > 100) score += 5;
  if (book.averageRating && book.averageRating >= 4) score += 5;

  return Math.min(100, Math.max(1, score));
}

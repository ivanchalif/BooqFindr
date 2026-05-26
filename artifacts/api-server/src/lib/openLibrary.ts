import type { NormalizedBook } from "./googleBooks.js";

const OL_SEARCH_BASE = "https://openlibrary.org/search.json";
const COVER_BASE = "https://covers.openlibrary.org/b/id";
const SOURCE = "Based on Open Library";

interface OLDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  subject?: string[];
  number_of_pages_median?: number;
  ratings_average?: number;
}

function normalizeOLDoc(doc: OLDoc): NormalizedBook {
  const rawKey = doc.key ?? "";
  const id = `ol:${rawKey.replace(/^\/works\//, "")}`;

  const coverUrl = doc.cover_i
    ? `${COVER_BASE}/${doc.cover_i}-M.jpg`
    : null;

  const isbn =
    doc.isbn?.find((i) => i.length === 13) ||
    doc.isbn?.find((i) => i.length === 10) ||
    null;

  const publishedDate = doc.first_publish_year
    ? String(doc.first_publish_year)
    : null;

  return {
    id,
    title: doc.title || "Unknown Title",
    authors: doc.author_name || [],
    description: null,
    coverUrl,
    isbn,
    publishedDate,
    pageCount: doc.number_of_pages_median ?? null,
    categories: doc.subject?.slice(0, 5) ?? [],
    averageRating: doc.ratings_average ?? null,
    source: SOURCE,
    infoLink: `https://openlibrary.org${rawKey}`,
  };
}

const NON_FICTION_SUBJECTS = [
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
  return cats.some((c) => NON_FICTION_SUBJECTS.some((nf) => c.includes(nf)));
}

export async function searchOpenLibrary(
  query: string,
  maxResults = 10
): Promise<NormalizedBook[]> {
  const url = new URL(OL_SEARCH_BASE);
  url.searchParams.set("q", query);
  url.searchParams.set("subject", "fiction");
  url.searchParams.set("limit", String(maxResults));
  url.searchParams.set("lang", "eng");
  url.searchParams.set(
    "fields",
    "key,title,author_name,first_publish_year,cover_i,isbn,subject,number_of_pages_median,ratings_average"
  );

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": "BooqFindr/1.0 (book identification app; https://booqfindr.replit.app)",
        "Accept": "application/json",
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { docs?: OLDoc[] };
    if (!data.docs) return [];
    return data.docs.map(normalizeOLDoc).filter((b) => !isClearlyNonFiction(b));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function multiQuerySearchOL(queries: string[]): Promise<NormalizedBook[]> {
  const limited = queries.slice(0, 3);
  const results = await Promise.allSettled(
    limited.map((q) => searchOpenLibrary(q, 10))
  );
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}

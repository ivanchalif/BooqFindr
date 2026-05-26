import type { NormalizedBook, SearchFilters } from "./googleBooks.js";
import { isShouldDrop } from "./fictionFilter.js";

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

export async function searchOpenLibrary(
  query: string,
  maxResults = 10,
  filters: SearchFilters = {}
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

  if (filters.genre) {
    const genreSubject = filters.genre === "sci-fi" ? "science fiction"
      : filters.genre === "young-adult" ? "young adult fiction"
      : filters.genre === "literary" ? "literary fiction"
      : filters.genre === "historical" ? "historical fiction"
      : filters.genre;
    url.searchParams.append("subject", genreSubject);
  }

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
    return data.docs.map(normalizeOLDoc).filter((b) => !isShouldDrop(b));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function multiQuerySearchOL(queries: string[], filters: SearchFilters = {}): Promise<NormalizedBook[]> {
  const limited = queries.slice(0, 3);
  const results = await Promise.allSettled(
    limited.map((q) => searchOpenLibrary(q, 10, filters))
  );
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}

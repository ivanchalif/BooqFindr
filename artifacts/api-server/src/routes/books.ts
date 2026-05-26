import { Router } from "express";
import { db } from "@workspace/db";
import { searchesTable } from "@workspace/db";
import { SearchBooksBody } from "@workspace/api-zod";
import { queryAgent } from "../lib/agent.js";
import { multiQuerySearch, computeConfidenceScore, normalizeBook, deduplicateBooks } from "../lib/googleBooks.js";
import type { GoogleBookItem, SearchFilters } from "../lib/googleBooks.js";
import { multiQuerySearchOL } from "../lib/openLibrary.js";
import { getOrCreateSessionId } from "../lib/session.js";
import { logger } from "../lib/logger.js";

const router = Router();

router.post("/books/search", async (req, res) => {
  const parsed = SearchBooksBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request: query must be at least 3 characters" });
  }

  const { query, genre, publishedAfter, publishedBefore } = parsed.data;
  const filters: SearchFilters = {
    genre: genre ?? undefined,
    publishedAfter: publishedAfter ?? undefined,
    publishedBefore: publishedBefore ?? undefined,
  };
  const sessionId = getOrCreateSessionId(req, res);

  try {
    let searchQueries: string[];
    try {
      const agentResult = await queryAgent(query, filters);
      searchQueries = agentResult.queries;
    } catch (agentErr) {
      logger.warn({ err: agentErr }, "AI agent unavailable — falling back to direct search");
      searchQueries = [query];
    }

    const [googleSettled, olSettled] = await Promise.allSettled([
      multiQuerySearch(searchQueries, filters),
      multiQuerySearchOL(searchQueries, filters),
    ]);

    const gbRaw = googleSettled.status === "fulfilled" ? googleSettled.value : [];
    const olRaw = olSettled.status === "fulfilled" ? olSettled.value : [];

    // Score and sort each source independently
    const scoreAndSort = (list: typeof gbRaw) =>
      list
        .map((b) => ({ ...b, confidenceScore: computeConfidenceScore(b, query) }))
        .sort((a, b) => b.confidenceScore - a.confidenceScore);

    const gbScored = scoreAndSort(gbRaw);
    const olScored = scoreAndSort(olRaw);

    // Cross-deduplicate: build a normalised key set from GB, drop OL duplicates
    function normaliseKey(title: string, authors: string[]) {
      return (
        title.toLowerCase().replace(/[^a-z0-9]/g, "") +
        "||" +
        authors
          .map((a) => a.toLowerCase().replace(/[^a-z0-9]/g, ""))
          .sort()
          .join("")
      );
    }
    const gbKeys = new Set(gbScored.map((b) => normaliseKey(b.title, b.authors)));
    const olUnique = olScored.filter((b) => !gbKeys.has(normaliseKey(b.title, b.authors)));

    // Interleave: 2 GB results then 1 OL result, up to 20 total
    const interleaved: typeof gbScored = [];
    let gi = 0;
    let oi = 0;
    while (interleaved.length < 20 && (gi < gbScored.length || oi < olUnique.length)) {
      for (let take = 0; take < 2 && gi < gbScored.length && interleaved.length < 20; take++) {
        interleaved.push(gbScored[gi++]);
      }
      if (oi < olUnique.length && interleaved.length < 20) {
        interleaved.push(olUnique[oi++]);
      }
    }

    // Post-filter by publish year if date range specified
    function bookYear(publishedDate: string | null): number | null {
      if (!publishedDate) return null;
      const y = parseInt(publishedDate.slice(0, 4), 10);
      return isNaN(y) ? null : y;
    }

    const dateFiltered = interleaved.filter((book) => {
      const year = bookYear(book.publishedDate);
      if (filters.publishedAfter && year !== null && year < filters.publishedAfter) return false;
      if (filters.publishedBefore && year !== null && year > filters.publishedBefore) return false;
      return true;
    });

    const scored = dateFiltered;

    const results = scored.map((book) => ({
      id: book.id,
      title: book.title,
      authors: book.authors,
      description: book.description,
      coverUrl: book.coverUrl,
      isbn: book.isbn,
      publishedDate: book.publishedDate,
      confidenceScore: book.confidenceScore,
      source: book.source,
    }));

    const [savedSearch] = await db
      .insert(searchesTable)
      .values({
        sessionId,
        query,
        resultCount: results.length,
        resultsJson: results,
      })
      .returning({ id: searchesTable.id });

    return res.json({
      query,
      searchId: savedSearch?.id ?? 0,
      results,
    });
  } catch (err) {
    console.error("Search error:", err);
    return res.status(500).json({ error: "Search failed. Please try again." });
  }
});

router.get("/books/:bookId", async (req, res) => {
  const { bookId } = req.params;

  if (!bookId || typeof bookId !== "string") {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  try {
    let book: ReturnType<typeof normalizeBook>;

    if (bookId.startsWith("ol:")) {
      // Open Library work ID e.g. ol:OL123W
      const workId = bookId.slice(3);
      const olRes = await fetch(
        `https://openlibrary.org/works/${encodeURIComponent(workId)}.json`
      );
      if (olRes.status === 404) return res.status(404).json({ error: "Book not found" });
      if (!olRes.ok) return res.status(500).json({ error: "Failed to fetch book details" });

      const olData = (await olRes.json()) as {
        title?: string;
        description?: { value: string } | string;
        covers?: number[];
      };

      // Fetch author info separately
      const authorRes = await fetch(
        `https://openlibrary.org/works/${encodeURIComponent(workId)}/editions.json?limit=1`
      ).catch(() => null);

      book = {
        id: bookId,
        title: olData.title || "Unknown Title",
        authors: [],
        description:
          typeof olData.description === "string"
            ? olData.description
            : olData.description?.value ?? null,
        coverUrl: olData.covers?.[0]
          ? `https://covers.openlibrary.org/b/id/${olData.covers[0]}-L.jpg`
          : null,
        isbn: null,
        publishedDate: null,
        pageCount: null,
        categories: [],
        averageRating: null,
        source: "Based on Open Library",
        infoLink: `https://openlibrary.org/works/${workId}`,
      };

      void authorRes;
    } else {
      // Google Books ID
      const GOOGLE_BOOKS_BASE = "https://www.googleapis.com/books/v1/volumes";
      const response = await fetch(`${GOOGLE_BOOKS_BASE}/${encodeURIComponent(bookId)}`);
      if (response.status === 404) return res.status(404).json({ error: "Book not found" });
      if (!response.ok) return res.status(500).json({ error: "Failed to fetch book details" });
      const item = (await response.json()) as GoogleBookItem;
      book = normalizeBook(item);
    }

    const titleQuery = encodeURIComponent(book.title + " " + book.authors.join(" "));
    return res.json({
      ...book,
      externalLinks: {
        amazon: `https://www.amazon.com/s?k=${titleQuery}`,
        goodreads: `https://www.goodreads.com/search?q=${titleQuery}`,
        googleBooks: book.infoLink,
      },
    });
  } catch (err) {
    console.error("Get book error:", err);
    return res.status(500).json({ error: "Failed to fetch book details" });
  }
});

export default router;

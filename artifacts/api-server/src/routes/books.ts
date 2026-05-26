import { Router } from "express";
import { db } from "@workspace/db";
import { searchesTable } from "@workspace/db";
import { SearchBooksBody } from "@workspace/api-zod";
import { queryAgent } from "../lib/agent.js";
import { multiQuerySearch, computeConfidenceScore, normalizeBook } from "../lib/googleBooks.js";
import type { GoogleBookItem } from "../lib/googleBooks.js";
import { getOrCreateSessionId } from "../lib/session.js";
import { logger } from "../lib/logger.js";

const router = Router();

router.post("/books/search", async (req, res) => {
  const parsed = SearchBooksBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request: query must be at least 3 characters" });
  }

  const { query } = parsed.data;
  const sessionId = getOrCreateSessionId(req, res);

  try {
    let searchQueries: string[];
    try {
      const agentResult = await queryAgent(query);
      searchQueries = agentResult.queries;
    } catch (agentErr) {
      logger.warn({ err: agentErr }, "AI agent unavailable — falling back to direct search");
      searchQueries = [query];
    }

    const books = await multiQuerySearch(searchQueries);

    const scored = books
      .map((book) => ({
        ...book,
        confidenceScore: computeConfidenceScore(book, query),
      }))
      .sort((a, b) => b.confidenceScore - a.confidenceScore)
      .slice(0, 20);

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
    const GOOGLE_BOOKS_BASE = "https://www.googleapis.com/books/v1/volumes";
    const response = await fetch(`${GOOGLE_BOOKS_BASE}/${encodeURIComponent(bookId)}`);

    if (response.status === 404) {
      return res.status(404).json({ error: "Book not found" });
    }

    if (!response.ok) {
      return res.status(500).json({ error: "Failed to fetch book details" });
    }

    const item = (await response.json()) as GoogleBookItem;
    const book = normalizeBook(item);

    const titleQuery = encodeURIComponent(book.title + " " + book.authors.join(" "));
    const amazonUrl = `https://www.amazon.com/s?k=${titleQuery}`;
    const goodreadsUrl = `https://www.goodreads.com/search?q=${titleQuery}`;

    return res.json({
      ...book,
      externalLinks: {
        amazon: amazonUrl,
        goodreads: goodreadsUrl,
        googleBooks: book.infoLink,
      },
    });
  } catch (err) {
    console.error("Get book error:", err);
    return res.status(500).json({ error: "Failed to fetch book details" });
  }
});

export default router;

import { Router } from "express";
import { db } from "@workspace/db";
import { searchesTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.get("/history", async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(searchesTable)
      .orderBy(desc(searchesTable.createdAt))
      .limit(20);

    const history = rows.map((row) => ({
      id: row.id,
      query: row.query,
      createdAt: row.createdAt.toISOString(),
      resultCount: row.resultCount,
      topResults: Array.isArray(row.resultsJson) ? (row.resultsJson as unknown[]).slice(0, 3) : [],
    }));

    return res.json(history);
  } catch (err) {
    console.error("History error:", err);
    return res.status(500).json({ error: "Failed to fetch history" });
  }
});

router.delete("/history", async (_req, res) => {
  try {
    const deleted = await db.delete(searchesTable).returning({ id: searchesTable.id });
    return res.json({ deleted: deleted.length });
  } catch (err) {
    console.error("Clear history error:", err);
    return res.status(500).json({ error: "Failed to clear history" });
  }
});

export default router;

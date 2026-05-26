# BooqFindr

A mobile-first web app that identifies books based on story synopsis, character names, or plot arcs — without needing to know the title or author. An AI librarian finds the book for you.

## Run & Operate

- `pnpm --filter @workspace/booqfindr run dev` — run the frontend (port assigned by Replit)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Required Environment Variables

- `DATABASE_URL` — Postgres connection string (auto-set when Replit DB is provisioned)
- `OPENROUTER_API_KEY` — OpenRouter API key for the AI agent

## AI Agent Configuration (all optional)

Override any of these to customize the AI agent without code changes:

| Variable | Default | Description |
|---|---|---|
| `AI_API_KEY` | OPENROUTER_API_KEY | Override the API key (for any OpenAI-compatible provider) |
| `AI_BASE_URL` | `https://openrouter.ai/api/v1` | Override the provider base URL |
| `AI_MODEL` | `meta-llama/llama-4-maverick` | Model identifier |
| `AI_TEMPERATURE` | `0.3` | Sampling temperature (0.0–2.0) |
| `AI_MAX_TOKENS` | `8192` | Max response tokens |
| `AI_SYSTEM_PROMPT` | Built-in librarian prompt | Full system prompt override |

See `.env.example` for full documentation.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite + Tailwind CSS + shadcn/ui + wouter + TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: OpenRouter (via OpenAI SDK) — configurable to any OpenAI-compatible provider
- Book data: Google Books API (no key required)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for API contract
- `lib/db/src/schema/searches.ts` — DB schema for search history
- `artifacts/api-server/src/lib/agent.ts` — configurable AI agent module
- `artifacts/api-server/src/lib/googleBooks.ts` — Google Books API integration + deduplication
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/booqfindr/src/` — React frontend

## Architecture decisions

- AI agent is fully configurable via env vars — no code changes needed to swap models, providers, or tune behavior. Supports any OpenAI-compatible API (OpenRouter, OpenAI, Ollama, etc.)
- Google Books API requires no API key for basic search (free tier)
- Search results are stored in the DB for history; individual book detail is always fetched live from Google Books by volume ID
- Duplicate books (same title + author) are removed client-side using normalized fuzzy matching before confidence scoring
- Confidence scores (0–100) are computed heuristically: keyword overlap with description, cover availability, description richness, and average rating

## Product

- **Home**: Large text area — describe the story, characters, or plot. Submit triggers AI search.
- **Results**: Grid of book cards with cover images, title, authors, and confidence score badge.
- **Book Detail**: Full book info with external links to Amazon and Goodreads.
- **History**: Recent searches, each re-runnable, with clear-all option.
- **Agent badge**: Model name shown on results and history pages.

## User preferences

- App name: BooqFindr
- AI agent must be configurable via environment variables (no code changes required)
- Mobile-first design
- Modular and portable — designed to run on cPanel, Hostinger VPS, or cloud hosting

## Gotchas

- After OpenAPI spec changes, always run `pnpm --filter @workspace/api-spec run codegen` before editing routes or frontend
- Schema names in openapi.yaml must NOT match `<OperationIdPascal>Body` — use entity-shaped names (see openapi.md reference)
- Google Books API can be slow; search endpoint has a timeout risk on very broad queries
- The AI agent does not guess — it only generates search queries for real book databases

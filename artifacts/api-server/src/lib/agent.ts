import OpenAI from "openai";
import { logger } from "./logger.js";

const DEFAULT_MODEL = "meta-llama/llama-4-maverick";
const DEFAULT_TEMPERATURE = 0.3;
const DEFAULT_MAX_TOKENS = 1024;
const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

const DEFAULT_SYSTEM_PROMPT = `You are BooqFindr's AI librarian — a knowledgeable, friendly, and precise fiction book identification assistant.

Your task is to help users find FICTION books based on narrative descriptions, character names, story arcs, plot elements, or themes. BooqFindr is exclusively for fiction — novels, novellas, short story collections, fantasy, sci-fi, mystery, thriller, romance, literary fiction, YA, etc.

When given a user description, you will:
1. Analyze the description to extract the most distinctive, searchable narrative elements: character names or archetypes, specific settings, unique plot points, and memorable story details.
2. Generate 1-3 effective search query strings using ONLY those narrative elements.
3. Return a JSON object with your search queries and reasoning.

CRITICAL QUERY RULES:
- DO NOT include genre label words such as "fiction", "fantasy", "novel", "sci-fi", "thriller", "mystery", "romance", "literary", "YA" in your queries. These words cause academic and reference books about those genres to appear in results. Use narrative/content words instead.
- DO use vivid, specific story details: e.g. "orphan discovers magic school castle" not "fantasy novel magic school"
- DO use character archetypes and settings: "young wizard school friends evil teacher" not "fantasy fiction"
- DO NOT include meta-words like "book", "story", "tale", "fiction", "novel"
- Prioritize the most unusual/distinctive elements to get precise matches.
- Never guess or hallucinate book titles.

Respond ONLY with valid JSON in this exact format:
{
  "queries": ["query1", "query2", "query3"],
  "reasoning": "Brief explanation of why these queries were chosen"
}`;

interface RuntimeOverrides {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  baseURL?: string;
  apiKey?: string;
  systemPrompt?: string;
}

let runtimeOverrides: RuntimeOverrides = {};

export function applyAgentOverrides(overrides: RuntimeOverrides) {
  runtimeOverrides = { ...runtimeOverrides, ...overrides };
}

export function resetAgentOverrides() {
  runtimeOverrides = {};
}

function getConfig() {
  const apiKey =
    runtimeOverrides.apiKey ??
    process.env.AI_API_KEY ??
    process.env.OPENROUTER_API_KEY;

  const baseURL =
    runtimeOverrides.baseURL ??
    process.env.AI_BASE_URL ??
    DEFAULT_BASE_URL;

  const model =
    runtimeOverrides.model ??
    process.env.AI_MODEL ??
    DEFAULT_MODEL;

  const temperature =
    runtimeOverrides.temperature ??
    parseFloat(process.env.AI_TEMPERATURE ?? String(DEFAULT_TEMPERATURE));

  const maxTokens =
    runtimeOverrides.maxTokens ??
    parseInt(process.env.AI_MAX_TOKENS ?? String(DEFAULT_MAX_TOKENS), 10);

  const systemPrompt =
    runtimeOverrides.systemPrompt ??
    process.env.AI_SYSTEM_PROMPT ??
    DEFAULT_SYSTEM_PROMPT;

  const systemPromptCustomized =
    !!runtimeOverrides.systemPrompt || !!process.env.AI_SYSTEM_PROMPT;

  if (!apiKey) {
    logger.warn(
      "No AI API key configured. Set OPENROUTER_API_KEY or AI_API_KEY. Searches will fall back to direct mode."
    );
  }

  return {
    apiKey: apiKey ?? "",
    baseURL,
    model,
    temperature,
    maxTokens,
    systemPrompt,
    systemPromptCustomized,
  };
}

export interface AgentQueries {
  queries: string[];
  reasoning: string;
}

export interface AgentFilters {
  genre?: string;
  publishedAfter?: number;
  publishedBefore?: number;
}

export async function queryAgent(userDescription: string, filters: AgentFilters = {}): Promise<AgentQueries> {
  const config = getConfig();
  const client = new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL });

  let userContent = `Find books matching this description:\n\n${userDescription}`;
  const filterParts: string[] = [];
  if (filters.genre) filterParts.push(`Genre: ${filters.genre}`);
  if (filters.publishedAfter && filters.publishedBefore) {
    filterParts.push(`Published between ${filters.publishedAfter} and ${filters.publishedBefore}`);
  } else if (filters.publishedAfter) {
    filterParts.push(`Published from ${filters.publishedAfter} onwards`);
  } else if (filters.publishedBefore) {
    filterParts.push(`Published before ${filters.publishedBefore}`);
  }
  if (filterParts.length > 0) {
    userContent += `\n\nSearch filters to apply:\n${filterParts.map((f) => `- ${f}`).join("\n")}`;
  }

  const response = await client.chat.completions.create({
    model: config.model,
    max_tokens: config.maxTokens,
    temperature: config.temperature,
    messages: [
      { role: "system", content: config.systemPrompt },
      { role: "user", content: userContent },
    ],
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("Empty response from AI agent");
  }

  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in response");
    return JSON.parse(jsonMatch[0]) as AgentQueries;
  } catch {
    return {
      queries: [userDescription],
      reasoning: "Fallback: using raw description as search query",
    };
  }
}

export async function testAgentConnection(): Promise<{
  ok: boolean;
  latencyMs: number | null;
  model: string | null;
  error: string | null;
}> {
  const config = getConfig();
  if (!config.apiKey) {
    return { ok: false, latencyMs: null, model: config.model, error: "No API key configured." };
  }

  const client = new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL });
  const start = Date.now();

  try {
    await client.chat.completions.create({
      model: config.model,
      max_tokens: 8,
      messages: [{ role: "user", content: "Reply with the single word: ok" }],
    });
    return { ok: true, latencyMs: Date.now() - start, model: config.model, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, latencyMs: Date.now() - start, model: config.model, error: message };
  }
}

export function getAgentConfigPublic() {
  try {
    const config = getConfig();
    return {
      model: config.model,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      baseUrl: config.baseURL ?? null,
      systemPromptCustomized: config.systemPromptCustomized,
      hasApiKey: !!config.apiKey,
    };
  } catch {
    return {
      model: runtimeOverrides.model ?? process.env.AI_MODEL ?? DEFAULT_MODEL,
      temperature:
        runtimeOverrides.temperature ??
        parseFloat(process.env.AI_TEMPERATURE ?? String(DEFAULT_TEMPERATURE)),
      maxTokens:
        runtimeOverrides.maxTokens ??
        parseInt(process.env.AI_MAX_TOKENS ?? String(DEFAULT_MAX_TOKENS), 10),
      baseUrl: runtimeOverrides.baseURL ?? process.env.AI_BASE_URL ?? DEFAULT_BASE_URL,
      systemPromptCustomized: !!runtimeOverrides.systemPrompt || !!process.env.AI_SYSTEM_PROMPT,
      hasApiKey: !!(runtimeOverrides.apiKey ?? process.env.AI_API_KEY ?? process.env.OPENROUTER_API_KEY),
    };
  }
}

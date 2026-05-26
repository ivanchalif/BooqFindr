import type { NormalizedBook } from "./googleBooks.js";

const FICTION_CATEGORY_SIGNALS = [
  "fiction", "novel", "fantasy", "mystery", "thriller", "romance",
  "horror", "sci-fi", "science fiction", "adventure", "literary",
  "young adult", "children", "juvenile",
];

const NON_FICTION_CATEGORY_SIGNALS = [
  "biography", "autobiography", "history", "science", "mathematics",
  "technology", "business", "economics", "politics", "self-help",
  "true crime", "travel", "cooking", "health", "religion", "philosophy",
  "psychology", "reference", "education", "law", "medical", "sports",
  "nature", "sociology", "anthropology", "journalism",
];

// Title patterns strongly associated with non-fiction
const NON_FICTION_TITLE_PATTERNS = [
  /^how to\b/i,
  /^the guide to\b/i,
  /^a guide to\b/i,
  /^complete guide/i,
  /^the complete\b.*\bguide/i,
  /\bhandbook\b/i,
  /\bworkbook\b/i,
  /\btextbook\b/i,
  /\bencyclopedia\b/i,
  /^introduction to\b/i,
  /^the history of\b/i,
  /^history of\b/i,
  /\bmemoir\b/i,
  /^biography\b/i,
  /^autobiography\b/i,
  /\bself-help\b/i,
  /\bcookbook\b/i,
  /\brecipe book\b/i,
  // Journals and periodicals
  /\bjournal\b/i,
  /\bquarterly\b/i,
  /\bannual\b/i,
  /\bvolume \d+\b/i,
  // Academic books ABOUT a fiction genre rather than being fiction
  /\bin (science fiction|fantasy|horror|romance|mystery|thriller)\b/i,
  /\b(science fiction|fantasy|horror|romance|mystery|thriller) (reader|criticism|studies|scholarship|criticism|review|handbook|companion|encyclopedia|guide|survey|criticism)\b/i,
  /\bwomen in\b/i,
  /\bcontemporary .{0,30}fiction\b/i,
  /\bstrategies of\b/i,
  /\bpoetics of\b/i,
  /^what do i read/i,
  /\bbook review\b/i,
  /\bbook club\b/i,
  /\breading guide\b/i,
  /\bannotated bibliography\b/i,
  // Writing craft books
  /\bcreative writing\b/i,
  /\bthe craft of\b/i,
  /\bwriting (fiction|fantasy|horror|mystery|thriller|romance)\b/i,
  // "[Title/Series] and [academic subject]" books (e.g. "Harry Potter and Philosophy")
  /\band (philosophy|psychology|science|theology|ethics|politics|economics|sociology|feminism|religion)\b/i,
  // "The [adjective] of [series/character]" academic analyses
  /\bthe (psychology|philosophy|science|world|universe|mythology) of\b/i,
  // Reading guides and companions
  /\b(ultimate guide|companion to|introduction to|reading .{0,20}guide)\b/i,
];

// Description phrases strongly associated with non-fiction
const NON_FICTION_DESC_PATTERNS = [
  /\bstep[- ]by[- ]step\b/i,
  /\bthis book (teaches|shows|explains|guides|helps you|will help)\b/i,
  /\blearn how to\b/i,
  /\ba comprehensive guide\b/i,
  /\bpractical guide\b/i,
  /\bhistory of\b/i,
  /\btrue stor(y|ies)\b/i,
  /\bbased on (a true|real) (story|events)\b/i,
  /\bauthor('s| shares)\b.*\bexperience/i,
  /\bhow-to\b/i,
  /\bstep-by-step instructions\b/i,
  /\bresearch (shows|reveals|indicates|suggests)\b/i,
  /\bscientific (study|research|evidence)\b/i,
];

// Description/title phrases that confirm fiction
const FICTION_SIGNALS = [
  /\bnovel\b/i,
  /\ba story of\b/i,
  /\bfantasy\b/i,
  /\bmagic(al)?\b/i,
  /\bsci-fi\b/i,
  /\bscience fiction\b/i,
  /\bthriller\b/i,
  /\bmystery\b/i,
  /\bromance\b/i,
  /\bheroine\b/i,
  /\bprotagonist\b/i,
  /\bchapter one\b/i,
  /\byoung adult\b/i,
];

function hasFictionCategorySignal(cats: string[]): boolean {
  return cats.some((c) =>
    FICTION_CATEGORY_SIGNALS.some((sig) => c.toLowerCase().includes(sig))
  );
}

function hasNonFictionCategorySignal(cats: string[]): boolean {
  const lower = cats.map((c) => c.toLowerCase());
  const hasNonFiction = lower.some((c) =>
    NON_FICTION_CATEGORY_SIGNALS.some((sig) => c.includes(sig))
  );
  const hasFiction = lower.some((c) =>
    FICTION_CATEGORY_SIGNALS.some((sig) => c.includes(sig))
  );
  return hasNonFiction && !hasFiction;
}

function titleLooksNonFiction(title: string): boolean {
  return NON_FICTION_TITLE_PATTERNS.some((p) => p.test(title));
}

function descriptionLooksNonFiction(desc: string): boolean {
  return NON_FICTION_DESC_PATTERNS.some((p) => p.test(desc));
}

function descriptionOrTitleLooksFiction(book: NormalizedBook): boolean {
  const combined = `${book.title} ${book.description ?? ""}`;
  return FICTION_SIGNALS.some((p) => p.test(combined));
}

/**
 * Returns true if the book should be dropped from fiction-only results.
 * Uses a layered approach:
 * 1. If categories explicitly signal non-fiction → drop
 * 2. If title matches non-fiction pattern and nothing signals fiction → drop
 * 3. If description matches non-fiction pattern and nothing signals fiction → drop
 * 4. Otherwise keep (err on the side of inclusion)
 */
export function isShouldDrop(book: NormalizedBook): boolean {
  const cats = book.categories;

  // Layer 1: category-based
  if (cats.length > 0) {
    if (hasFictionCategorySignal(cats)) return false; // explicit fiction → keep
    if (hasNonFictionCategorySignal(cats)) return true; // explicit non-fiction → drop
  }

  // Check if anything looks fiction before applying heuristics
  const looksLikeFiction = descriptionOrTitleLooksFiction(book);
  if (looksLikeFiction) return false;

  // Layer 2: title heuristic
  if (titleLooksNonFiction(book.title)) return true;

  // Layer 3: description heuristic (only if description is substantial)
  const desc = book.description ?? "";
  if (desc.length > 80 && descriptionLooksNonFiction(desc)) return true;

  return false;
}

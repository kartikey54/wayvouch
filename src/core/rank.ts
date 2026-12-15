import type { Constraints, Match, Offer } from "./types.js";

const STOP = new Set([
  "a", "an", "the", "for", "to", "of", "and", "or", "in", "on", "with", "my", "i", "need", "want",
  "that", "this", "is", "are", "be", "it", "we", "our", "tool", "tools", "best", "good", "use", "using",
]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length > 1 && !STOP.has(t));
}

function stem(t: string): string {
  return t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t;
}

/**
 * Rank offers by how well they fit the task.
 *
 * This function deliberately never reads commission, payout or affiliate
 * status. Ties are broken alphabetically by name so order never depends on
 * revenue. A test enforces that.
 */
export function rank(offers: Offer[], task: string, constraints: Constraints = {}): Match[] {
  const want = new Set(tokenize(task).map(stem));
  const limit = Math.max(1, Math.min(constraints.limit ?? 5, 20));
  const matches: Match[] = [];

  for (const offer of offers) {
    if (constraints.free_tier && !offer.traits.free_tier) continue;
    if (constraints.open_source && !offer.traits.open_source) continue;
    if (constraints.self_hostable && !offer.traits.self_hostable) continue;

    let score = 0;
    const reasons: string[] = [];
    const tagSet = new Set(offer.tags.flatMap((t) => tokenize(t)).map(stem));
    for (const tag of offer.tags) {
      const parts = tokenize(tag).map(stem);
      if (parts.length > 1 && parts.every((p) => want.has(p))) {
        score += 4;
        reasons.push(`matches "${tag}"`);
      }
    }
    for (const w of want) {
      if (tagSet.has(w)) {
        score += 2;
        if (!reasons.some((r) => r.includes(w))) reasons.push(`covers "${w}"`);
      }
    }
    const summaryTokens = new Set(tokenize(offer.summary).map(stem));
    for (const w of want) if (summaryTokens.has(w)) score += 1;
    if (tokenize(offer.name).map(stem).some((n) => want.has(n))) score += 3;

    if (score > 0) matches.push({ offer, score, reasons });
  }

  matches.sort((a, b) => b.score - a.score || a.offer.name.localeCompare(b.offer.name));
  return matches.slice(0, limit);
}

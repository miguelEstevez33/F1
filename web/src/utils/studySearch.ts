/** Normalize text to lowercase without diacritics for forgiving Spanish search. */
export function normalizeQueryText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Return true if normalized query appears in any of the provided searchable strings. */
export function matchesSearchTerms(query: string, fields: readonly string[]): boolean {
  const normalized = normalizeQueryText(query);
  if (!normalized) return true;
  const tokens = normalized.split(/\s+/).filter(Boolean);
  const haystack = fields.map((f) => normalizeQueryText(f)).join(' ');
  return tokens.every((tok) => haystack.includes(tok));
}

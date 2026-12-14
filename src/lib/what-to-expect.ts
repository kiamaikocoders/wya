/** Parse admin textarea bullets into display lines. */
export function parseWhatToExpectBullets(text: string): string[] {
  return text
    .split(/\n/)
    .map((line) => line.replace(/^[\s•\-*]+/, '').trim())
    .filter(Boolean);
}

export function eventExpectationLines(event: {
  what_to_expect?: string | null;
  performing_artists?: string[] | null;
  tags?: string[] | null;
}): string[] {
  if (event.what_to_expect?.trim()) {
    return parseWhatToExpectBullets(event.what_to_expect);
  }
  if (event.performing_artists?.length) {
    return event.performing_artists;
  }
  return [];
}

/** Avoid showing the same paragraph twice when copy was pasted into description. */
export function dedupeDescriptionParagraphs(text: string | null | undefined): string {
  if (!text?.trim()) return '';
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const block of blocks) {
    const key = block.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(block);
  }
  return out.join('\n\n');
}
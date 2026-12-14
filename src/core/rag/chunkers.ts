/** Split source text into overlapping chunks while preferring paragraph or sentence boundaries. */
export function chunkText(text: string, size = 900, overlap = 80) {
  if (!Number.isInteger(size) || size < 100 || !Number.isInteger(overlap) || overlap < 0 || overlap >= size) {
    throw new RangeError('Chunk size must be at least 100 and overlap must be smaller than size.');
  }
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + size, text.length);
    if (end < text.length) {
      const window = text.slice(start, end);
      const boundary = Math.max(window.lastIndexOf('\n\n'), window.lastIndexOf('. '), window.lastIndexOf('? '), window.lastIndexOf('! '));
      if (boundary >= size * 0.45) end = start + boundary + 1;
    }
    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end === text.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return chunks;
}

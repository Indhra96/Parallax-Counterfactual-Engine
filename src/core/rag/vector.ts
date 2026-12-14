export function cosineSimilarity(a: number[], b: number[]) {
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) { dot += a[i] * b[i]; aa += a[i] ** 2; bb += b[i] ** 2; }
  return dot / Math.max(1e-9, Math.sqrt(aa * bb));
}
export function vectorScores(vectors: (number[] | undefined)[], query: number[]) {
  return vectors.map(vector => vector ? cosineSimilarity(query, vector) : 0);
}

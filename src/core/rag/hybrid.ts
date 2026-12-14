/** Weighted reciprocal-rank fusion combines lexical and vector rankings without mixing score scales. */
export function reciprocalRankFusion(lexical: number[], semantic: number[], weight = 0.5, k = 60) {
  if (lexical.length !== semantic.length || weight < 0 || weight > 1 || k < 0) throw new RangeError('Invalid fusion parameters.');
  const result = Array(lexical.length).fill(0) as number[];
  for (const [scores, factor] of [[lexical, 1 - weight], [semantic, weight]] as const) {
    scores.map((score, index) => ({ score, index })).sort((a, b) => b.score - a.score || a.index - b.index)
      .forEach((item, rank) => { result[item.index] += factor / (k + rank + 1); });
  }
  return result;
}

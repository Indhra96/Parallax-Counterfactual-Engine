import { describe, expect, it } from 'vitest';
import { buildBM25, bm25Scores } from '../../src/core/rag/bm25';
import { chunkText } from '../../src/core/rag/chunkers';
import { reciprocalRankFusion } from '../../src/core/rag/hybrid';
import { cosineSimilarity, vectorScores } from '../../src/core/rag/vector';

describe('local retrieval pipeline', () => {
  it('chunks long text with overlap while preserving source text', () => {
    const source = `${'A detailed sentence about causal systems and simulation. '.repeat(15)}\n\n${'A second passage about interventions and outcomes. '.repeat(12)}`;
    const chunks = chunkText(source, 240, 40);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks.every(chunk => chunk.length <= 240)).toBe(true);
    expect(chunks[0]).toContain('causal systems');
    expect(chunks.at(-1)).toContain('interventions and outcomes');
    expect(chunks[0].slice(-40)).toBe(chunks[1].slice(0, 40));
  });

  it('ranks lexical matches with BM25 and gives repeatable scores', () => {
    const index = buildBM25(['supplier outage reduces quality', 'city transit expansion improves mobility', 'supplier reserve protects launch quality']);
    const first = bm25Scores(index, 'supplier launch quality');
    expect(first[2]).toBeGreaterThan(first[1]);
    expect(first).toEqual(bm25Scores(index, 'supplier launch quality'));
  });

  it('computes cosine similarity and ranks vector matches', () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    expect(vectorScores([[1, 0], [0, 1]], [0.9, 0.1])[0]).toBeGreaterThan(vectorScores([[1, 0], [0, 1]], [0.9, 0.1])[1]);
  });

  it('fuses lexical and semantic rankings without losing stable ties', () => {
    const scores = reciprocalRankFusion([3, 1, 2], [1, 3, 2], 0.5);
    expect(scores[0]).toBeCloseTo(scores[1]);
    expect(scores[2]).toBeLessThan(scores[0]);
    expect(() => reciprocalRankFusion([1], [], 0.5)).toThrow();
  });
});

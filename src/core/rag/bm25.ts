const STOP = new Set('the a an and or but if then of to in on for with by from is are was were be been being it this that as at into than can may should will would could about after before during over under not no'.split(' '));
export function tokenize(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/[\s-]+/).filter(term => term.length > 2 && !STOP.has(term));
}
/** Build a BM25 index over chunk text for transparent lexical retrieval. */
export function buildBM25(texts: string[], k1 = 1.2, b = 0.75) {
  const documents = texts.map(text => {
    const frequencies = new Map<string, number>();
    for (const term of tokenize(text)) frequencies.set(term, (frequencies.get(term) || 0) + 1);
    return { length: [...frequencies.values()].reduce((sum, count) => sum + count, 0), frequencies };
  });
  const df = new Map<string, number>();
  for (const doc of documents) for (const term of doc.frequencies.keys()) df.set(term, (df.get(term) || 0) + 1);
  return { documents, df, average: documents.reduce((sum, doc) => sum + doc.length, 0) / (documents.length || 1), k1, b };
}
export function bm25Scores(index: ReturnType<typeof buildBM25>, query: string) {
  const terms = [...new Set(tokenize(query))];
  return index.documents.map(doc => terms.reduce((score, term) => {
    const tf = doc.frequencies.get(term) || 0;
    if (!tf) return score;
    const df = index.df.get(term) || 0;
    const idf = Math.log(1 + (index.documents.length - df + 0.5) / (df + 0.5));
    return score + idf * tf * (index.k1 + 1) / (tf + index.k1 * (1 - index.b + index.b * doc.length / (index.average || 1)));
  }, 0));
}

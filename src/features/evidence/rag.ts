import { embedTexts } from '../../ai/localAI';
import { buildBM25, bm25Scores, tokenize } from '../../core/rag/bm25';
import { chunkText } from '../../core/rag/chunkers';
import { reciprocalRankFusion } from '../../core/rag/hybrid';
import { vectorScores } from '../../core/rag/vector';

type Progress = { text?: string; progress?: number; status?: string; file?: string };
export type RetrievalMode = 'lexical' | 'hybrid' | 'semantic';
export type EvidenceChunk = { id: string; docId: string; name: string; chunk: number; text: string; terms: Record<string, number>; embedding?: number[]; createdAt: string };
const DB = 'parallax-evidence-v1', STORE = 'chunks';
function terms(text: string) { const counts: Record<string, number> = {}; for (const term of tokenize(text)) counts[term] = (counts[term] || 0) + 1; return counts; }
function openDatabase() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB is not available in this browser.'));
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => { const db = request.result; if (!db.objectStoreNames.contains(STORE)) { const store = db.createObjectStore(STORE, { keyPath: 'id' }); store.createIndex('docId', 'docId'); } };
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
}
export async function extractDocument(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.txt') || name.endsWith('.md')) return file.text();
  if (name.endsWith('.json')) { const raw = await file.text(); try { return JSON.stringify(JSON.parse(raw), null, 2); } catch { throw new Error('The JSON file could not be parsed.'); } }
  if (name.endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist'); const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default; const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) { const page = await pdf.getPage(pageNumber); const content = await page.getTextContent(); pages.push(content.items.map(item => 'str' in item ? item.str : '').join(' ')); }
    return pages.join('\n\n');
  }
  if (name.endsWith('.docx')) { const mammoth = await import('mammoth/mammoth.browser'); return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value; }
  throw new Error('Unsupported file type. Choose PDF, TXT, Markdown, DOCX, or JSON.');
}
export async function indexDocument(file: File, overlap = 80, semantic = false, onProgress?: (progress: Progress) => void): Promise<number> {
  const text = (await extractDocument(file)).replace(/\r/g, '').replace(/[\t ]+/g, ' ').trim();
  if (!text) throw new Error('No readable text was found in this file.');
  const id = crypto.randomUUID(); const pieces = chunkText(text, 900, overlap); const chunks: EvidenceChunk[] = pieces.map((piece, chunk) => ({
    id: `${id}:${chunk}`, docId: id, name: file.name, chunk, text: piece, terms: terms(piece), createdAt: new Date().toISOString(),
  }));
  if (semantic) { const vectors = await embedTexts(chunks.map(chunk => chunk.text), onProgress); chunks.forEach((chunk, i) => { chunk.embedding = vectors[i]; }); }
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => { const tx = db.transaction(STORE, 'readwrite'); for (const chunk of chunks) tx.objectStore(STORE).put(chunk); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); });
  db.close(); return chunks.length;
}
export async function listDocuments() {
  const db = await openDatabase(); const all = await new Promise<EvidenceChunk[]>((resolve, reject) => { const req = db.transaction(STORE).objectStore(STORE).getAll(); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); db.close();
  return [...new Map(all.map(chunk => [chunk.docId, { name: chunk.name, docId: chunk.docId, chunks: 0 }])).values()].map(doc => ({ ...doc, chunks: all.filter(chunk => chunk.docId === doc.docId).length }));
}
export async function searchEvidence(query: string, topK = 5, mode: RetrievalMode = 'lexical', onProgress?: (progress: Progress) => void) {
  const db = await openDatabase(); const chunks = await new Promise<EvidenceChunk[]>((resolve, reject) => { const req = db.transaction(STORE).objectStore(STORE).getAll(); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); db.close();
  if (!tokenize(query).length || !chunks.length) return { results: [], mode: 'lexical' as RetrievalMode, fallback: false };
  const lexical = bm25Scores(buildBM25(chunks.map(chunk => chunk.text)), query);
  const hasVectors = chunks.some(chunk => chunk.embedding);
  if (mode !== 'lexical' && hasVectors) {
    const queryVector = (await embedTexts([query], onProgress))[0]; const semantic = vectorScores(chunks.map(chunk => chunk.embedding), queryVector);
    const scores = mode === 'semantic' ? semantic : reciprocalRankFusion(lexical, semantic, .5);
    const max = Math.max(...scores, 1e-9);
    const results = chunks.map((chunk, i) => ({ ...chunk, score: scores[i] / max })).filter(chunk => chunk.score > 0).sort((a, b) => b.score - a.score).slice(0, topK);
    return { results, mode, fallback: false };
  }
  const max = Math.max(...lexical, 1e-9); const results = chunks.map((chunk, i) => ({ ...chunk, score: lexical[i] / max })).filter(chunk => chunk.score > 0).sort((a, b) => b.score - a.score).slice(0, topK);
  return { results, mode: 'lexical' as RetrievalMode, fallback: mode !== 'lexical' && !hasVectors };
}
export async function deleteDocument(docId: string) {
  const db = await openDatabase(); const tx = db.transaction(STORE, 'readwrite'); const request = tx.objectStore(STORE).index('docId').openCursor(IDBKeyRange.only(docId));
  request.onsuccess = () => { const cursor = request.result; if (cursor) { cursor.delete(); cursor.continue(); } };
  await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); db.close();
}

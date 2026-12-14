import { env, pipeline } from '@huggingface/transformers';

type WorkerInput = { id: number; texts: string[] };
type WorkerOutput = { id: number; vectors?: number[][]; error?: string; progress?: { text?: string; progress?: number; status?: string; file?: string } };
type Extractor = (text: string, options: { pooling: 'mean'; normalize: true }) => Promise<{ data: ArrayLike<number> }>;
let extractorPromise: Promise<Extractor> | null = null;
async function getExtractor(id: number) {
  if (!extractorPromise) {
    env.useBrowserCache = true;
    extractorPromise = pipeline('feature-extraction', 'onnx-community/all-MiniLM-L6-v2-ONNX', {
      dtype: 'q8', progress_callback: (progress: WorkerOutput['progress']) => self.postMessage({ id, progress } satisfies WorkerOutput),
    }) as unknown as Promise<Extractor>;
    extractorPromise.catch(() => { extractorPromise = null; });
  }
  return extractorPromise;
}
self.onmessage = async (event: MessageEvent<WorkerInput>) => {
  const { id, texts } = event.data;
  try {
    const extractor = await getExtractor(id);
    const vectors: number[][] = [];
    for (let i = 0; i < texts.length; i++) {
      const output = await extractor(texts[i], { pooling: 'mean', normalize: true });
      vectors.push(Array.from(output.data));
      if (texts.length > 1) self.postMessage({ id, progress: { text: `Embedding ${i + 1} / ${texts.length}`, progress: (i + 1) / texts.length } } satisfies WorkerOutput);
    }
    self.postMessage({ id, vectors } satisfies WorkerOutput);
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : String(error) } satisfies WorkerOutput);
  }
};

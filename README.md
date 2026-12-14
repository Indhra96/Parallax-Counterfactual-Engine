# PARALLAX — The Counterfactual Reality Engine

**One change. Infinite possibilities.** PARALLAX is a browser-based lab for constructing hypothetical worlds, tracing dependencies, testing interventions, and comparing simulated futures.

> **Live demo:** enabled by the GitHub Pages workflow after the first successful deployment. No live URL is claimed before deployment completes.

## What you can do

- Start with three complete fictional worlds or draft a custom scenario from natural language.
- Edit entity state, confidence, and directed dependency links.
- Fork, rename, compare, and export simulation branches.
- Run deterministic what-if simulations and seeded Monte Carlo ensembles in Web Workers.
- Ingest PDF, TXT, Markdown, DOCX, or JSON files into a browser-local evidence index.
- Search evidence with BM25, local MiniLM cosine similarity, or weighted reciprocal-rank fusion.
- Attach retrieved source chunks to modeled relationships and inspect provenance.
- Use an optional WebLLM model for local scenario drafting and five specialist analyses.
- Continue in deterministic mode without downloading any model.

PARALLAX requires no account, backend, API key, paid inference service, or cloud database. Scenario data is stored in this browser using localStorage and IndexedDB. Documents and questions are not sent to an inference API. Model weights are downloaded only when the user chooses model setup or semantic indexing; inference and embeddings execute on the device. The first model setup requires network access, browser storage, and compatible WebGPU for the language model.

The demos and engine are exploratory. A citation identifies source text attached to an assumption; it does not prove causality. Monte Carlo outputs express uncertainty under the supplied illustrative model and are not real-world probabilities or forecasts.

## Screenshots

### Reality Observatory

The Observatory compares the baseline with alternate reality branches and shows the current outcome trajectory.

![PARALLAX Reality Observatory with outcome metrics, trajectory, and reality branches](docs/images/parallax-observatory.jpg)

### Monte Carlo uncertainty lab

The uncertainty lab summarizes a reproducible seeded ensemble with outcome means and percentile bands.

![PARALLAX Monte Carlo view with the 1,000-run ensemble summary](docs/images/parallax-monte-carlo.jpg)

## Architecture

```mermaid
flowchart LR
  UI[App shell and feature views] --> World[World model and branch state]
  World --> Engine[Deterministic simulation]
  Engine --> SW[Simulation worker]
  Engine --> Graph[Causal traversal and comparison]
  Docs[Local documents] --> Extract[PDF DOCX text extraction]
  Extract --> Chunks[Boundary-aware overlapping chunks]
  Chunks --> BM25[BM25 lexical index]
  Chunks --> Embed[MiniLM embedding worker]
  BM25 --> Fuse[Vector search and rank fusion]
  Embed --> Fuse
  Fuse --> Cite[Evidence citations]
  UI --> Store[localStorage and IndexedDB]
  UI --> LocalLLM[Optional WebLLM in browser]
```

The project separates application shell, features, simulation, retrieval algorithms, AI adapters, workers, exports, and styles:

```text
src/
  app/                 application shell
  components/           shared settings and controls
  core/rag/             chunking, BM25, cosine similarity, rank fusion
  features/
    agents/              specialist prompts and evaluator
    evidence/            document extraction, indexing, retrieval UI
    simulation/          world schema, seeded engine, Monte Carlo UI
    world/               scenario compiler and editable world model
  ai/                    on-device model adapters
  workers/               embedding and simulation workers
  export/                Markdown, JSON, and CSV reports
  styles/                application presentation
  types/                 browser and package declarations
tests/unit/              engine and retrieval tests
```

Retrieval follows the same modular pattern as [Lumen RAG Cave](https://github.com/Indhra96/lumen-rag-cave): lexical ranking, vector scoring, rank fusion, chunking, and expensive embedding work are separate and testable. PARALLAX adapts those ideas to scenario-linked evidence, rather than copying the cave visualization or its demo corpus.

## Technology

React, TypeScript, Vite, Framer Motion, Recharts, WebLLM, Transformers.js, PDF.js, Mammoth, IndexedDB, and Vitest. Large model code and document parsers load on demand; embedding work runs in a Web Worker and Monte Carlo work runs in its own worker.

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm run dev
```

Run the complete quality check:

```sh
npm run check
```

Or run individual checks with `npm run lint`, `npm test`, and `npm run build`. Use `npm run preview` to inspect the production build locally.

## GitHub Pages

The Actions workflow runs linting, tests, and the production build, sets the correct asset base for a project or user site, and deploys `dist` to GitHub Pages. Push to `main` or trigger **Build and deploy PARALLAX to GitHub Pages** manually. The deployment URL is reported by the Pages environment after a successful run.

For a custom hosting path, set `VITE_BASE_PATH` to an absolute path ending in `/` before building. No deployment is considered successful until the Actions run and live page have both been checked.

## Model and privacy notes

- **Language model:** WebLLM loads `Llama-3.2-1B-Instruct-q4f32_1-MLC` only when requested. Browser WebGPU support and available memory vary by device.
- **Embeddings:** Transformers.js loads a quantized MiniLM model on first semantic indexing. The browser may cache model assets; browser cache can be cleared or evicted.
- **Document index:** extracted chunks and vectors are stored in IndexedDB on the current device. Removing a document deletes its chunks.
- **Causal model:** influence strengths and relationship labels are user-authored or demo assumptions. The simulator uses transparent deterministic heuristics, not validated scientific causal estimates.
- **Static hosting:** no runtime server is required. First model setup requires network access; deterministic simulation and BM25 retrieval do not require model weights.

## License

MIT for project code. Third-party libraries and model assets retain their own licenses and terms.

# Arabic search benchmark

Run from the repo root: `python3 bench/eval2.py` (needs `numpy`, `tokenizers`, `onnxruntime`).

- `build_corpus.py` — rebuilds the 1094 paragraphs, deduped to 417 unique texts, with the same normalisation, stemming and synonym table the app uses.
- `queries.json` — 31 queries. `ref` = the person names a prayer or psalm, gold is that section. `state` = the person describes how they feel, gold is the psalm or prayer whose own text answers that state (chosen by reading the psalm openings).
- `eval2.py` — BM25 with section titles vs zarra_int8 static embeddings, alone and hybrid.
- `eval3.py` — same, with paraphrase-multilingual-MiniLM-L12-v2 int8 through onnxruntime.
- `eval4.py` — BM25 plus a colloquial-Egyptian synonym layer.

Measured hit@3 on the 31 queries: BM25 with titles 21/31, zarra_int8 17/31, multilingual MiniLM int8 11/31, both hybrids below plain BM25.

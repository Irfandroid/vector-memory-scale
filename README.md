# Vector search 1B: 3,1 TB ke 64 GB

Berapa memori yang benar-benar dibutuhkan miliaran vektor pada tiap format?

**Live:** <https://irfandroid.github.io/vector-memory-scale/>

Bagian 6 dari 10 seri **AI System Design Lab**. Tiap desain dari post [@bhavs.ai](https://www.instagram.com/p/DhHaLqfExGo/) (18 Des 2026) berdiri sebagai repo sendiri: kalkulator statis dengan rumus terbuka, test, dan batas yang ditulis eksplisit.

> Vector search at 1B scale: Reduce memory from 3.1 TB to 64 GB

## Yang dihitung

```text
GB = jumlah_vektor x byte_per_vektor / 1e9; overhead HNSW = jumlah_vektor x 2M x 4 / 1e9
```

Output default (semua input bisa digeser di halaman live):

| Besaran | Nilai default |
|---|---|
| **Memori vektor FP32** | **3,07 TB** |
| Memori FP32 mentah | 3,07 TB |
| Rasio kompresi vs FP32 | 1,0x |
| Overhead graf HNSW (M=32) | 256 GB |
| Total dengan graf HNSW | 3,33 TB |

Verdict default: Klaim 3,1 TB cocok dengan 1 miliar vektor 768-d FP32 (3,07 TB); pada input ini FP32 butuh 3,07 TB dan PQ-64 64 GB (48,0x lebih kecil), tetapi 64 GB hanya kode PQ tanpa graf HNSW (256 GB pada M=32) dan penyimpanan re-scoring.

## Asumsi dan batas

- GB desimal (1e9 byte), bukan GiB; metadata dan indeks filter tidak dihitung.
- Overhead graf HNSW diestimasi 2M tautan per vektor dengan ID 4 byte; implementasi nyata bisa berbeda.
- PQ-64, PQ-96, dan binary menyimpan kode/bit kompresi; menjaga recall biasanya butuh penyimpanan vektor asli untuk re-scoring, sering dalam FP16.
- Rasio kompresi dihitung terhadap FP32; latensi, memori saat build, dan kualitas recall tidak dimodelkan.

## Jalan lokal

```bash
npm test          # node --test (Node 24 atau lebih baru)
npm run serve     # http://127.0.0.1:8787/ (PORT=xxxx untuk ganti)
```

Tanpa dependensi runtime dan tanpa build step. Halaman statis di `docs/`; GitHub Pages menyajikan `main` / `docs`.

## Struktur

```text
docs/index.html             halaman (statis, self-contained)
docs/styles.css             gaya, font lokal di docs/fonts/
docs/app.js                 render input + readout + grafik
docs/lab/vector-memory.js   modul: metadata, input, compute()
tests/lab/vector-memory.test.mjstest node:test
scripts/serve.mjs           server statis lokal
```

## Seri

01. [RAG: hybrid search, rerank, dan skala 10 juta dokumen](https://irfandroid.github.io/rag-hybrid-rerank/) ([repo](https://github.com/Irfandroid/rag-hybrid-rerank))
02. [KV cache: bottleneck yang tumbuh per token](https://irfandroid.github.io/kv-cache-budget/) ([repo](https://github.com/Irfandroid/kv-cache-budget))
03. [Agent: 10 langkah menelan 110K token](https://irfandroid.github.io/agent-context-growth/) ([repo](https://github.com/Irfandroid/agent-context-growth))
04. [Multi-agent: 90% mutu, 15x token?](https://irfandroid.github.io/multi-agent-cost/) ([repo](https://github.com/Irfandroid/multi-agent-cost))
05. [LLM gateway: 70% rute, hemat 63%](https://irfandroid.github.io/llm-gateway-routing/) ([repo](https://github.com/Irfandroid/llm-gateway-routing))
06. **Vector search 1B: 3,1 TB ke 64 GB** — repo ini
07. [Recsys: 10 juta item ke 20 rekomendasi <200 ms](https://irfandroid.github.io/recsys-latency-budget/) ([repo](https://github.com/Irfandroid/recsys-latency-budget))
08. [Fraud detection: matematika base-rate](https://irfandroid.github.io/fraud-baserate/) ([repo](https://github.com/Irfandroid/fraud-baserate))
09. [Prompt, RAG, fine-tune: urutan dan titik impasnya](https://irfandroid.github.io/finetune-breakeven/) ([repo](https://github.com/Irfandroid/finetune-breakeven))
10. [Eval 200 kasus bisa melewatkan drop 2 poin](https://irfandroid.github.io/eval-sample-size/) ([repo](https://github.com/Irfandroid/eval-sample-size))

## Sumber dan lisensi

- Klaim: post [@bhavs.ai](https://www.instagram.com/p/DhHaLqfExGo/), 18 Des 2026.
- Kode: MIT ([LICENSE](LICENSE)).
- Font: Space Grotesk dan IBM Plex Mono, SIL Open Font License 1.1 (file lokal di `docs/fonts/`, tanpa CDN).

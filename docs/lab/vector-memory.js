const fmt = (x, d = 0) =>
  x.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });

const fmtGB = (gb) => {
  if (gb >= 1000) return fmt(gb / 1000, 2) + ' TB';
  if (Number.isInteger(gb)) return fmt(gb) + ' GB';
  if (gb < 10) return fmt(gb, 2) + ' GB';
  return fmt(gb, 1) + ' GB';
};

const FORMAT_NAMES = {
  fp32: 'FP32',
  fp16: 'FP16',
  int8: 'INT8',
  binary: 'Binary',
  pq64: 'PQ-64',
  pq96: 'PQ-96'
};

const bytesPerVector = (format, dim) => {
  switch (format) {
    case 'fp16':
      return dim * 2;
    case 'int8':
      return dim;
    case 'binary':
      return dim / 8;
    case 'pq64':
      return 64;
    case 'pq96':
      return 96;
    default:
      return dim * 4;
  }
};

export default {
  id: 'vector-memory',
  n: 6,
  title: 'Vector search 1B: 3,1 TB ke 64 GB',
  category: 'Vector',
  sourceClaim: 'Vector search at 1B scale: Reduce memory from 3.1 TB to 64 GB',
  question: 'Berapa memori yang benar-benar dibutuhkan miliaran vektor pada tiap format?',
  formula:
    'GB = jumlah_vektor x byte_per_vektor / 1e9; overhead HNSW = jumlah_vektor x 2M x 4 / 1e9',
  inputs: [
    {
      key: 'vectorsB',
      label: 'Jumlah vektor',
      unit: 'miliar',
      min: 0.1,
      max: 5,
      step: 0.1,
      value: 1
    },
    {
      key: 'dim',
      label: 'Dimensi vektor',
      type: 'select',
      value: 768,
      options: [
        { value: 384, label: '384 dimensi' },
        { value: 768, label: '768 dimensi' },
        { value: 1024, label: '1024 dimensi' },
        { value: 1536, label: '1536 dimensi' }
      ]
    },
    {
      key: 'format',
      label: 'Format penyimpanan',
      type: 'select',
      value: 'fp32',
      options: [
        { value: 'fp32', label: 'FP32 (4 byte/dimensi)' },
        { value: 'fp16', label: 'FP16 (2 byte/dimensi)' },
        { value: 'int8', label: 'INT8 (1 byte/dimensi)' },
        { value: 'binary', label: 'Binary (1 bit/dimensi)' },
        { value: 'pq64', label: 'PQ-64 (64 byte/vektor)' },
        { value: 'pq96', label: 'PQ-96 (96 byte/vektor)' }
      ]
    },
    {
      key: 'hnswM',
      label: 'Tautan HNSW (M)',
      type: 'select',
      value: 32,
      options: [
        { value: 16, label: 'M = 16' },
        { value: 32, label: 'M = 32' },
        { value: 64, label: 'M = 64' }
      ]
    }
  ],
  compute(v) {
    const vectorsB = Number(v.vectorsB);
    const dim = Number(v.dim);
    const format = v.format;
    const hnswM = Number(v.hnswM);

    const vectorCount = vectorsB * 1e9;
    const gb = (bytes) => (vectorCount * bytes) / 1e9;

    const rawFp32 = gb(dim * 4);
    const selected = gb(bytesPerVector(format, dim));
    const pq64 = gb(64);
    const hnsw = gb(2 * hnswM * 4);
    const total = selected + hnsw;
    const formatName = FORMAT_NAMES[format] ?? 'FP32';
    const compression = rawFp32 / selected;

    const barFormats = [
      { label: 'FP32', bytes: dim * 4 },
      { label: 'INT8', bytes: dim },
      { label: 'Binary', bytes: dim / 8 },
      { label: 'PQ-64', bytes: 64 }
    ];

    return {
      primary: { label: `Memori vektor ${formatName}`, display: fmtGB(selected) },
      metrics: [
        { label: 'Memori FP32 mentah', display: fmtGB(rawFp32) },
        { label: 'Rasio kompresi vs FP32', display: fmt(compression, 1) + 'x' },
        {
          label: `Overhead graf HNSW (M=${fmt(hnswM)})`,
          display: fmtGB(hnsw)
        },
        { label: 'Total dengan graf HNSW', display: fmtGB(total) }
      ],
      bars: barFormats.map((item) => {
        const value = gb(item.bytes);
        return { label: item.label, value, display: fmtGB(value) };
      }),
      verdict: `Klaim 3,1 TB cocok dengan 1 miliar vektor 768-d FP32 (3,07 TB); pada input ini FP32 butuh ${fmtGB(rawFp32)} dan PQ-64 ${fmtGB(pq64)} (${fmt(rawFp32 / pq64, 1)}x lebih kecil), tetapi 64 GB hanya kode PQ tanpa graf HNSW (${fmtGB(hnsw)} pada M=${fmt(hnswM)}) dan penyimpanan re-scoring.`,
      caveats: [
        'GB desimal (1e9 byte), bukan GiB; metadata dan indeks filter tidak dihitung.',
        'Overhead graf HNSW diestimasi 2M tautan per vektor dengan ID 4 byte; implementasi nyata bisa berbeda.',
        'PQ-64, PQ-96, dan binary menyimpan kode/bit kompresi; menjaga recall biasanya butuh penyimpanan vektor asli untuk re-scoring, sering dalam FP16.',
        'Rasio kompresi dihitung terhadap FP32; latensi, memori saat build, dan kualitas recall tidak dimodelkan.'
      ]
    };
  }
};

import test from 'node:test';
import assert from 'node:assert/strict';
import mod from '../../docs/lab/vector-memory.js';

const defaults = () => Object.fromEntries(mod.inputs.map((i) => [i.key, i.value]));
const withInputs = (overrides = {}) => mod.compute({ ...defaults(), ...overrides });

const assertOut = (out) => {
  assert.ok(out.primary.label.length > 0);
  assert.ok(out.primary.display.length > 0);
  assert.doesNotMatch(out.primary.display, /NaN|Infinity/);
  assert.ok(out.metrics.length >= 2 && out.metrics.length <= 6);
  for (const metric of out.metrics) {
    assert.ok(metric.label.length > 0);
    assert.ok(metric.display.length > 0);
    assert.doesNotMatch(metric.display, /NaN|Infinity/);
  }
  assert.ok(out.bars.length >= 2 && out.bars.length <= 6);
  for (const bar of out.bars) {
    assert.equal(typeof bar.value, 'number');
    assert.ok(Number.isFinite(bar.value));
    assert.ok(bar.value >= 0);
    assert.ok(bar.display.length > 0);
    assert.doesNotMatch(bar.display, /NaN|Infinity/);
  }
  assert.ok(out.verdict.length > 0);
  assert.doesNotMatch(out.verdict, /NaN|Infinity/);
  assert.ok(out.caveats.length >= 1);
  for (const caveat of out.caveats) assert.ok(caveat.length > 0);
};

test('metadata dan input sesuai kontrak', () => {
  assert.equal(mod.id, 'vector-memory');
  assert.equal(mod.n, 6);
  assert.equal(mod.category, 'Vector');
  assert.equal(mod.title, 'Vector search 1B: 3,1 TB ke 64 GB');
  assert.equal(
    mod.sourceClaim,
    'Vector search at 1B scale: Reduce memory from 3.1 TB to 64 GB'
  );
  assert.deepEqual(
    mod.inputs.map((i) => i.key),
    ['vectorsB', 'dim', 'format', 'hnswM']
  );
  assert.equal(mod.inputs.length, 4);
  for (const input of mod.inputs) {
    assert.match(input.key, /^[a-z][A-Za-z0-9]*$/);
    if (input.type === 'select') {
      assert.ok(input.options.some((o) => o.value === input.value));
    } else {
      assert.ok(input.value >= input.min && input.value <= input.max);
      assert.ok(input.min <= input.max);
    }
  }
});

test('default: 1 miliar x 768-d FP32 = 3,07 TB dan bar sesuai format', () => {
  const out = withInputs();
  assert.equal(out.primary.label, 'Memori vektor FP32');
  assert.equal(out.primary.display, '3,07 TB');
  assert.equal(out.metrics[0].display, '3,07 TB');
  assert.equal(out.metrics[1].display, '1,0x');
  assert.equal(out.metrics[2].display, '256 GB');
  assert.equal(out.metrics[3].display, '3,33 TB');
  assert.deepEqual(out.bars.map((b) => b.label), ['FP32', 'INT8', 'Binary', 'PQ-64']);
  assert.deepEqual(out.bars.map((b) => b.value), [3072, 768, 96, 64]);
  assert.deepEqual(out.bars.map((b) => b.display), ['3,07 TB', '768 GB', '96 GB', '64 GB']);
  assertOut(out);
});

test('PQ-64 pada 1 miliar vektor = 64 GB, 48x lebih kecil dari FP32', () => {
  const out = withInputs({ format: 'pq64' });
  assert.equal(out.primary.label, 'Memori vektor PQ-64');
  assert.equal(out.primary.display, '64 GB');
  assert.equal(out.bars[3].value, 64);
  assert.equal(out.metrics[1].display, '48,0x');
  assert.equal(out.metrics[2].display, '256 GB');
  assert.equal(out.metrics[3].display, '320 GB');
  assert.match(out.verdict, /64 GB/);
  assert.match(out.verdict, /re-scoring/);
  assertOut(out);
});

test('binary 768-d pada 1 miliar vektor = 96 GB', () => {
  const out = withInputs({ format: 'binary' });
  assert.equal(out.primary.display, '96 GB');
  assert.equal(out.bars[2].value, 96);
  assert.equal(out.metrics[1].display, '32,0x');
  assert.equal(out.metrics[3].display, '352 GB');
  assertOut(out);
});

test('overhead graf HNSW mengikuti M dan skala vektor', () => {
  const expected = { 16: '128 GB', 32: '256 GB', 64: '512 GB' };
  for (const hnswM of [16, 32, 64]) {
    const out = withInputs({ format: 'int8', hnswM });
    assert.equal(out.metrics[2].label, `Overhead graf HNSW (M=${hnswM})`);
    assert.equal(out.metrics[2].display, expected[hnswM]);
  }
  const int8 = withInputs({ format: 'int8', hnswM: 32 });
  assert.equal(int8.metrics[3].display, '1,02 TB');

  const small = withInputs({ vectorsB: 0.1, format: 'int8', hnswM: 32 });
  assert.equal(small.metrics[2].display, '25,6 GB');
  const large = withInputs({ vectorsB: 5, format: 'int8', hnswM: 32 });
  assert.equal(large.metrics[2].display, '1,28 TB');
});

test('skala, dimensi, dan format lain mengikuti rumus', () => {
  const out = withInputs({ vectorsB: 0.1, dim: 384, format: 'pq96', hnswM: 64 });
  assert.equal(out.primary.display, '9,60 GB');
  assert.equal(out.metrics[0].display, '153,6 GB');
  assert.equal(out.metrics[1].display, '16,0x');
  assert.equal(out.metrics[2].display, '51,2 GB');
  assert.equal(out.metrics[3].display, '60,8 GB');
  assert.ok(Math.abs(out.bars[0].value - 153.6) < 1e-9);
  assert.ok(Math.abs(out.bars[1].value - 38.4) < 1e-9);
  assert.ok(Math.abs(out.bars[2].value - 4.8) < 1e-9);
  assert.ok(Math.abs(out.bars[3].value - 6.4) < 1e-9);
});

test('memori naik dengan jumlah vektor dan dimensi', () => {
  const byVectors = [0.1, 0.5, 1, 5].map(
    (vectorsB) => withInputs({ vectorsB }).bars[0].value
  );
  for (let i = 1; i < byVectors.length; i += 1) {
    assert.ok(byVectors[i] > byVectors[i - 1]);
  }

  const byDim = [384, 768, 1024, 1536].map(
    (dim) => withInputs({ dim }).bars[0].value
  );
  for (let i = 1; i < byDim.length; i += 1) {
    assert.ok(byDim[i] > byDim[i - 1]);
  }

  const pqDim384 = withInputs({ dim: 384, format: 'pq64' });
  const pqDim1536 = withInputs({ dim: 1536, format: 'pq64' });
  assert.equal(pqDim384.bars[3].value, 64);
  assert.equal(pqDim1536.bars[3].value, 64);
});

test('semua kombinasi ekstrem dan opsi tetap finite', () => {
  const dims = mod.inputs.find((i) => i.key === 'dim').options.map((o) => o.value);
  const formats = mod.inputs.find((i) => i.key === 'format').options.map((o) => o.value);
  const ms = mod.inputs.find((i) => i.key === 'hnswM').options.map((o) => o.value);
  for (const vectorsB of [0.1, 5]) {
    for (const dim of dims) {
      for (const format of formats) {
        for (const hnswM of ms) {
          const out = mod.compute({ vectorsB, dim, format, hnswM });
          assertOut(out);
        }
      }
    }
  }
});

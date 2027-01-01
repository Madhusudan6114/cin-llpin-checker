import { performance } from 'node:perf_hooks';
import { createServer } from 'vite';

const BATCH_SIZES = [1_000, 10_000, 50_000];
const RUNS_PER_SIZE = 7;

const SAMPLE_STATES = ['MH', 'DL', 'KA', 'TN', 'GJ', 'UW', 'OR', 'TG', 'PN', 'DC'];
const SAMPLE_TYPES = ['PTC', 'PLC', 'OPC', 'NPL', 'FLC', 'FTC', 'GOI', 'SGC'];

function buildPureCinInput(count) {
  const lines = new Array(count);
  for (let i = 0; i < count; i += 1) {
    const listing = i % 5 === 0 ? 'L' : 'U';
    const nic = String(10000 + (i % 89999));
    const state = SAMPLE_STATES[i % SAMPLE_STATES.length];
    const year = String(1950 + (i % 76));
    const type = SAMPLE_TYPES[i % SAMPLE_TYPES.length];
    const serial = String(i + 1).padStart(6, '0');
    lines[i] = `${listing}${nic}${state}${year}${type}${serial}`;
  }
  return lines.join('\n');
}

function buildMixedInput(count) {
  const lines = new Array(count);
  for (let i = 0; i < count; i += 1) {
    const bucket = i % 10;
    if (bucket < 5) {
      // Valid CIN (with periodic duplicates)
      const serial = String((i % 2000) + 1).padStart(6, '0');
      lines[i] = `U62011MH2020PTC${serial}`;
    } else if (bucket < 8) {
      // Valid LLPIN
      const seq = String((i % 9999) + 1).padStart(4, '0');
      lines[i] = `AAA-${seq}`;
    } else if (bucket === 8) {
      // Malformed LLPIN (en dash or missing hyphen)
      lines[i] = i % 2 === 0 ? 'AAA\u20131234' : 'AAA1234';
    } else {
      // Multi-error invalid CIN
      lines[i] = 'X1711AXX2099ZZZ01978A';
    }
  }
  return lines.join('\n');
}

function measureMedianMs(fn, runs) {
  // Warmup pass so V8 JIT compiles hot paths before timing
  fn();

  const samples = [];
  for (let r = 0; r < runs; r += 1) {
    const start = performance.now();
    fn();
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);

  const mid = Math.floor(samples.length / 2);
  const median = samples[mid];
  const min = samples[0];
  const max = samples[samples.length - 1];

  return { min, median, max };
}

async function main() {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const { processBatch } = await server.ssrLoadModule('/src/domain/batchProcessor.ts');
    const { DEFAULT_VALIDATION_CONFIG, getCurrentIndianYear } = await server.ssrLoadModule(
      '/src/domain/constants.ts',
    );

    const fixedConfig = {
      ...DEFAULT_VALIDATION_CONFIG,
      maxIncorporationYear: getCurrentIndianYear(),
    };

    console.log(`Node ${process.version} | ${RUNS_PER_SIZE} timed runs (+1 warmup) per case\n`);

    for (const [label, builder] of [
      ['100% CINs (dynamic IST year)', buildPureCinInput],
      ['100% CINs (overridden year)', buildPureCinInput],
      ['Mixed Workload (dynamic IST year)', buildMixedInput],
    ]) {
      const useOverride = label.includes('overridden');
      console.log(`=== ${label} ===`);

      const tableRows = [];
      for (const size of BATCH_SIZES) {
        const input = builder(size);
        const { min, median, max } = measureMedianMs(
          () => processBatch(input, useOverride ? fixedConfig : DEFAULT_VALIDATION_CONFIG),
          RUNS_PER_SIZE,
        );
        const idsPerSec = Math.round((size / median) * 1000);

        tableRows.push({
          Identifiers: size.toLocaleString('en-US'),
          'Min (ms)': min.toFixed(2),
          'Median (ms)': median.toFixed(2),
          'Max (ms)': max.toFixed(2),
          'Throughput (IDs/s)': idsPerSec.toLocaleString('en-US'),
        });
      }

      console.table(tableRows);
    }
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

// Stream examples for Node.js (ESM + TypeScript)
// Import and call runStreamExamples() from a small runner script to try them.
// These examples demonstrate common stream patterns and best practices.

import fs, { createReadStream, createWriteStream } from 'fs';
import path from 'path';
import { pipeline as pipelineCb, Readable, Transform, PassThrough } from 'stream';
import { pipeline as pipelinePromise } from 'stream/promises';
import zlib from 'zlib';
import crypto from 'crypto';
import readline from 'readline';
import https from 'https';
import { ensureDir, writeText, readText, removeDir } from './FileUtils';

// Helper: promisified callback-style pipeline (kept for illustration)
const pipeline = async (...streams: Array<NodeJS.ReadableStream | NodeJS.WritableStream | NodeJS.ReadWriteStream>) => {
  // Prefer stream/promises.pipeline in real code; this is a thin wrapper to show both styles.
  return new Promise<void>((resolve, reject) => {
    (pipelineCb as any)(...streams, (err: Error | null) => (err ? reject(err) : resolve()));
  });
};

export async function runStreamExamples(): Promise<void> {
  const base = path.join(process.cwd(), 'tmp-stream-examples');
  await ensureDir(base);

  const inputTxt = path.join(base, 'lorem.txt');
  const bigTxt = path.join(base, 'big.txt');
  const upperTxt = path.join(base, 'upper.txt');
  const gzFile = path.join(base, 'big.txt.gz');
  const ungzFile = path.join(base, 'big.unzipped.txt');
  const teeA = path.join(base, 'tee-A.txt');
  const teeB = path.join(base, 'tee-B.txt');
  const hashTxt = path.join(base, 'hash.txt');
  const httpOut = path.join(base, 'http.bin');

  console.log('--- Preparing input files ---');
  await writeText(inputTxt, 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.\n'.repeat(10));

  // A) Readable + Writable with backpressure (manual writes)
  console.log('\nA) Writable stream with backpressure handling');
  // Create a large text by writing many chunks respecting backpressure
  await new Promise<void>((resolve, reject) => {
    const ws = createWriteStream(bigTxt, { encoding: 'utf8' });
    ws.on('error', reject);
    let i = 0;
    const total = 50_000; // 50k lines ~ a few MB
    function write() {
      let ok = true;
      while (i < total && ok) {
        i++;
        ok = ws.write(`line ${i} lorem ipsum dolor sit amet\n`);
      }
      if (i < total) {
        // wait for 'drain' when internal buffer flushes
        ws.once('drain', write);
      } else {
        ws.end();
      }
    }
    ws.on('finish', () => resolve());
    write();
  });
  console.log('Wrote big file with backpressure-aware writes:', bigTxt);

  // B) Transform stream: uppercase
  console.log('\nB) Transform stream (uppercase) using stream/promises.pipeline');
  const upperTransform = new Transform({
    decodeStrings: false,
    transform(chunk, _enc, cb) {
      try {
        const s = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
        cb(null, s.toUpperCase());
      } catch (e) {
        cb(e as Error);
      }
    },
  });
  await pipelinePromise(createReadStream(inputTxt, { encoding: 'utf8' }), upperTransform, createWriteStream(upperTxt));
  console.log('Uppercased into', upperTxt, '| First 60 chars =', (await readText(upperTxt)).slice(0, 60) + '...');

  // C) Compression: gzip + gunzip using pipeline
  console.log('\nC) Compression (gzip + gunzip)');
  await pipelinePromise(createReadStream(bigTxt), zlib.createGzip(), createWriteStream(gzFile));
  await pipelinePromise(createReadStream(gzFile), zlib.createGunzip(), createWriteStream(ungzFile));
  console.log('Gzipped to', gzFile, 'and unzipped back to', ungzFile);

  // D) Line-by-line processing via readline over a stream
  console.log('\nD) Line-by-line processing with readline');
  const rl = readline.createInterface({ input: createReadStream(ungzFile, { encoding: 'utf8' }), crlfDelay: Infinity });
  let lineCount = 0;
  for await (const _line of rl) lineCount++;
  console.log('Line count (unzipped big file):', lineCount);

  // E) Hashing as a streaming operation
  console.log('\nE) Streaming hash (sha256)');
  const hash = crypto.createHash('sha256');
  await pipelinePromise(createReadStream(bigTxt), hash as unknown as NodeJS.WritableStream);
  const digest = hash.digest('hex');
  await writeText(hashTxt, `sha256(big.txt)=${digest}\n`);
  console.log('SHA-256 digest written to', hashTxt, digest);

  // F) Tee using PassThrough: split a readable into two destinations
  console.log('\nF) Tee a stream to two files (PassThrough)');
  await new Promise<void>((resolve, reject) => {
    const src = createReadStream(inputTxt);
    const tee = new PassThrough();
    const wsA = createWriteStream(teeA);
    const wsB = createWriteStream(teeB);

    let doneA = false;
    let doneB = false;
    function tryDone() {
      if (doneA && doneB) resolve();
    }

    src.on('error', reject);
    tee.on('error', reject);
    wsA.on('error', reject);
    wsB.on('error', reject);

    wsA.on('finish', () => { doneA = true; tryDone(); });
    wsB.on('finish', () => { doneB = true; tryDone(); });

    // fan-out: source -> tee -> A and B
    src.pipe(tee);
    tee.pipe(wsA);
    tee.pipe(wsB);
  });
  console.log('Created tee outputs:', teeA, 'and', teeB);

  // G) HTTP response streaming to file while counting bytes
  // Note: requires internet. You can comment out if offline or in restricted envs.
  console.log('\nG) HTTP streaming (download small file)');
  await new Promise<void>((resolve, reject) => {
    const req = https.get('https://www.example.com/', (res) => {
      if (res.statusCode && res.statusCode >= 400) {
        reject(new Error(`HTTP ${res.statusCode}`));
        res.resume();
        return;
      }
      let bytes = 0;
      res.on('data', (chunk) => { bytes += (chunk as Buffer).length; });
      const ws = createWriteStream(httpOut);
      res.pipe(ws);
      ws.on('finish', () => {
        console.log('Downloaded bytes:', bytes);
        resolve();
      });
      ws.on('error', reject);
    });
    req.on('error', reject);
  });
  console.log('HTTP response saved to', httpOut);

  // Read back a few bytes to show content exists
  const httpBuf = await fs.promises.readFile(httpOut);
  console.log('First 32 bytes of HTTP file:', httpBuf.subarray(0, 32));

  // Cleanup (optional). Comment out if you want to inspect files.
  console.log('\nCleanup: removing temp folder');
  await removeDir(base);
  console.log('Done.');
}

// Usage:
// Create scripts/run-stream-utils.ts with:
//   import { runStreamExamples } from '../src/utils/StreamUtils.examples';
//   runStreamExamples().catch((err) => { console.error(err); process.exit(1); });
// Then run:
//   npm run build && node dist/scripts/run-stream-utils.js

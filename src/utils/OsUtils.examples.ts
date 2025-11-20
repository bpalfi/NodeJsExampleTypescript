// Examples for OsUtils usage
// These are demonstration snippets. Import and call runOsExamples() from a small runner if desired.

import path from 'path';
import { OsUtils, platformInfo, cpuSummary, memorySummary, tmpDir, homeDir } from './OsUtils';
import { writeText, readText, ensureDir } from './FileUtils';

export async function runOsExamples(): Promise<void> {
  console.log('--- Platform info ---');
  console.log(platformInfo());

  console.log('\n--- CPU summary ---');
  console.log(cpuSummary());

  console.log('\n--- Memory summary ---');
  console.log(memorySummary());

  console.log('\n--- Uptime ---');
  console.log('System uptime (s):', OsUtils.uptimeSeconds());
  console.log('Process uptime (s):', OsUtils.processUptimeSeconds());

  console.log('\n--- Dirs ---');
  console.log('Home dir:', homeDir());
  console.log('Temp dir:', tmpDir());

  console.log('\n--- Env helpers ---');
  console.log('PATH length:', (OsUtils.env('PATH') ?? '').length);
  console.log('EXAMPLE_FALLBACK:', OsUtils.env('EXAMPLE_FALLBACK', 'default-value'));

  // Touch a temp file using FileUtils
  const base = path.join(tmpDir(), 'os-utils-example');
  const file = path.join(base, 'hello.txt');
  await ensureDir(base);
  await writeText(file, `Hello from OsUtils at ${new Date().toISOString()}\n`);
  console.log('Temp file content:', await readText(file));
}

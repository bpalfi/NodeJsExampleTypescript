// Examples for FileUtils usage
// These examples are meant as documentation/demonstration and are not executed by default.
// You can import and call `runExamples()` from a script or REPL if you want to try them.

import path from 'path';
import {
  FileUtils,
  ensureDir,
  writeText,
  readText,
  appendText,
  writeJson,
  readJson,
  copyFile,
  moveFile,
  deleteFile,
  listDir,
  removeDir,
  sha256,
  readBuffer,
  writeBuffer,
} from './FileUtils';

export async function runExamples(): Promise<void> {
  const base = path.join(process.cwd(), 'tmp-example-files');
  const dataDir = path.join(base, 'data');
  const fileTxt = path.join(dataDir, 'hello.txt');
  const fileJson = path.join(dataDir, 'info.json');
  const fileCopy = path.join(base, 'copy.txt');
  const fileMoved = path.join(base, 'moved.txt');

  // 1) Ensure directory exists
  await ensureDir(dataDir);

  // 2) Write & read text
  await writeText(fileTxt, 'Hello World');
  const text = await readText(fileTxt);
  console.log('Text read:', text);

  // 3) Append text
  await appendText(fileTxt, '\nAppended line');
  const appended = await readText(fileTxt);
  console.log('After append:', appended);

  // 4) Write & read JSON
  await writeJson(fileJson, { name: 'Alice', age: 30 });
  const obj = await readJson<{ name: string; age: number }>(fileJson);
  console.log('JSON read:', obj);

  // 5) Buffer read/write
  const bufPath = path.join(dataDir, 'buffer.bin');
  const someBuf = Buffer.from([0xde, 0xad, 0xbe, 0xef]);
  await writeBuffer(bufPath, someBuf);
  const bufRead = await readBuffer(bufPath);
  console.log('Buffer read:', bufRead);

  // 6) Copy / Move / Delete
  await copyFile(fileTxt, fileCopy);
  console.log('Copied to', fileCopy);
  await moveFile(fileCopy, fileMoved);
  console.log('Moved to', fileMoved);
  await deleteFile(fileMoved);
  console.log('Deleted', fileMoved);

  // 7) List directory
  const entries = await listDir(base);
  console.log('Entries under base:', entries);

  // 8) Hashing
  const hash = await sha256(fileTxt);
  console.log('SHA-256 of hello.txt:', hash);

  // 9) Read lines (async iterator)
  console.log('Lines in hello.txt:');
  for await (const line of FileUtils.readLines(fileTxt)) {
    console.log('- ', line);
  }

  // 10) Cleanup
  await removeDir(base);
  console.log('Cleaned up directory:', base);
}

// If you want to quickly try from CLI, you could create a small runner script like:
// (Create `scripts/run-file-utils.ts` that imports and executes runExamples())
// import { runExamples } from '../src/utils/FileUtils.examples';
// runExamples().catch(console.error);

import { promises as fsp, constants as fsConstants, createReadStream } from 'fs';
import path from 'path';
import crypto from 'crypto';

/**
 * FileUtils — A collection of strongly-typed, promise-based file utilities for Node.js (TypeScript)
 *
 * Notes
 * - All functions are safe to import in ESM TypeScript projects (`"type": "module"`).
 * - Paths can be absolute or relative; relative paths are resolved from the current working directory.
 * - Methods will throw on failure; wrap in try/catch as appropriate.
 *
 * Quick examples
 * ```ts
 * import { FileUtils } from './utils/FileUtils';
 *
 * await FileUtils.ensureDir('data');
 * await FileUtils.writeText('data/hello.txt', 'Hello World');
 * const text = await FileUtils.readText('data/hello.txt');
 * console.log(text);
 * ```
 */
export class FileUtils {
  // ————————————————————————————————————————————————————————————
  // Existence & path helpers
  // ————————————————————————————————————————————————————————————

  /** Returns true if the path exists (file or directory). */
  static async exists(p: string): Promise<boolean> {
    try {
      await fsp.access(p, fsConstants.F_OK);
      return true;
    } catch {
      return false;
    }
  }

  /** Ensure a directory (and its parents) exists. */
  static async ensureDir(dirPath: string): Promise<void> {
    await fsp.mkdir(dirPath, { recursive: true });
  }

  /** Get file or directory stats. */
  static async stat(p: string): Promise<import('fs').Stats> {
    return fsp.stat(p);
  }

  // ————————————————————————————————————————————————————————————
  // Read operations
  // ————————————————————————————————————————————————————————————

  /** Read a file as UTF-8 text. */
  static async readText(filePath: string): Promise<string> {
    return fsp.readFile(filePath, 'utf8');
  }

  /** Read a file as Buffer. */
  static async readBuffer(filePath: string): Promise<Buffer> {
    return fsp.readFile(filePath);
  }

  /** Read and parse JSON from a file. */
  static async readJson<T = unknown>(filePath: string): Promise<T> {
    const data = await fsp.readFile(filePath, 'utf8');
    return JSON.parse(data) as T;
  }

  /**
   * Efficiently iterate file lines as an async generator.
   * Example:
   * ```ts
   * for await (const line of FileUtils.readLines('data.log')) {
   *   console.log(line);
   * }
   * ```
   */
  static async *readLines(filePath: string): AsyncGenerator<string> {
    const stream = createReadStream(filePath, { encoding: 'utf8' });
    let leftover = '';
    for await (const chunk of stream) {
      const parts = (leftover + chunk).split(/\r?\n/);
      leftover = parts.pop() ?? '';
      for (const line of parts) yield line;
    }
    if (leftover) yield leftover;
  }

  // ————————————————————————————————————————————————————————————
  // Write/modify operations
  // ————————————————————————————————————————————————————————————

  /** Write UTF-8 text to a file, creating parents if needed. */
  static async writeText(filePath: string, content: string): Promise<void> {
    await FileUtils.ensureDir(path.dirname(filePath));
    await fsp.writeFile(filePath, content, 'utf8');
  }

  /** Write a Buffer to file, creating parents if needed. */
  static async writeBuffer(filePath: string, content: Buffer): Promise<void> {
    await FileUtils.ensureDir(path.dirname(filePath));
    await fsp.writeFile(filePath, content);
  }

  /** Stringify and write JSON with optional spacing. */
  static async writeJson(filePath: string, data: unknown, space: number = 2): Promise<void> {
    await FileUtils.ensureDir(path.dirname(filePath));
    const json = JSON.stringify(data, null, space) + '\n';
    await fsp.writeFile(filePath, json, 'utf8');
  }

  /** Append UTF-8 text to a file (creates file if missing). */
  static async appendText(filePath: string, content: string): Promise<void> {
    await FileUtils.ensureDir(path.dirname(filePath));
    await fsp.appendFile(filePath, content, 'utf8');
  }

  /** Append Buffer to a file (creates file if missing). */
  static async appendBuffer(filePath: string, content: Buffer): Promise<void> {
    await FileUtils.ensureDir(path.dirname(filePath));
    await fsp.appendFile(filePath, content);
  }

  // ————————————————————————————————————————————————————————————
  // File management
  // ————————————————————————————————————————————————————————————

  /** Copy a file; creates destination directories as needed. */
  static async copyFile(src: string, dest: string): Promise<void> {
    await FileUtils.ensureDir(path.dirname(dest));
    await fsp.copyFile(src, dest);
  }

  /** Move (rename) a file; cross-device safe via copy+unlink fallback. */
  static async moveFile(src: string, dest: string): Promise<void> {
    await FileUtils.ensureDir(path.dirname(dest));
    try {
      await fsp.rename(src, dest);
    } catch (err: any) {
      if (err?.code === 'EXDEV') {
        await fsp.copyFile(src, dest);
        await fsp.unlink(src);
      } else {
        throw err;
      }
    }
  }

  /** Delete a file if it exists. */
  static async deleteFile(filePath: string): Promise<void> {
    try {
      await fsp.unlink(filePath);
    } catch (err: any) {
      if (err?.code !== 'ENOENT') throw err;
    }
  }

  /** Remove a directory recursively (like rm -rf). */
  static async removeDir(dirPath: string): Promise<void> {
    // Node 18+ supports recursive rm
    await fsp.rm(dirPath, { recursive: true, force: true });
  }

  /** List directory entries (files and dirs). */
  static async listDir(dirPath: string): Promise<string[]> {
    const items = await fsp.readdir(dirPath);
    return items.map((name) => path.join(dirPath, name));
  }

  // ————————————————————————————————————————————————————————————
  // Utilities
  // ————————————————————————————————————————————————————————————

  /** Compute SHA-256 hash of a file (hex). */
  static async sha256(filePath: string): Promise<string> {
    const hash = crypto.createHash('sha256');
    const stream = createReadStream(filePath);
    return await new Promise<string>((resolve, reject) => {
      stream.on('data', (chunk) => hash.update(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(hash.digest('hex')));
    });
  }
}

// ————————————————————————————————————————————————————————————
// Convenience standalone functions (optional alternative to class methods)
// ————————————————————————————————————————————————————————————
export const exists = FileUtils.exists.bind(FileUtils) as (p: string) => Promise<boolean>;
export const ensureDir = FileUtils.ensureDir.bind(FileUtils) as (dirPath: string) => Promise<void>;
export const readText = FileUtils.readText.bind(FileUtils) as (filePath: string) => Promise<string>;
export const readBuffer = FileUtils.readBuffer.bind(FileUtils) as (filePath: string) => Promise<Buffer>;
export const readJson = FileUtils.readJson.bind(FileUtils) as <T = unknown>(filePath: string) => Promise<T>;
export const writeText = FileUtils.writeText.bind(FileUtils) as (filePath: string, content: string) => Promise<void>;
export const writeBuffer = FileUtils.writeBuffer.bind(FileUtils) as (filePath: string, content: Buffer) => Promise<void>;
export const writeJson = FileUtils.writeJson.bind(FileUtils) as (filePath: string, data: unknown, space?: number) => Promise<void>;
export const appendText = FileUtils.appendText.bind(FileUtils) as (filePath: string, content: string) => Promise<void>;
export const appendBuffer = FileUtils.appendBuffer.bind(FileUtils) as (filePath: string, content: Buffer) => Promise<void>;
export const copyFile = FileUtils.copyFile.bind(FileUtils) as (src: string, dest: string) => Promise<void>;
export const moveFile = FileUtils.moveFile.bind(FileUtils) as (src: string, dest: string) => Promise<void>;
export const deleteFile = FileUtils.deleteFile.bind(FileUtils) as (filePath: string) => Promise<void>;
export const removeDir = FileUtils.removeDir.bind(FileUtils) as (dirPath: string) => Promise<void>;
export const listDir = FileUtils.listDir.bind(FileUtils) as (dirPath: string) => Promise<string[]>;
export const sha256 = FileUtils.sha256.bind(FileUtils) as (filePath: string) => Promise<string>;

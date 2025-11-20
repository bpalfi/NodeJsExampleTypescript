import os from 'os';

/**
 * OsUtils — Typed helpers around Node's `os` and process information.
 */
export interface PlatformInfo {
  platform: NodeJS.Platform;
  release: string;
  arch: string;
  hostname: string;
  nodeVersion: string;
}

export interface CpuCoreInfo {
  model: string;
  speedMHz: number;
}

export interface CpuSummary {
  cores: number;
  model: string;
  speedMHz: number;
  allCores: CpuCoreInfo[];
}

export interface MemorySummary {
  totalBytes: number;
  freeBytes: number;
  usedBytes: number;
  loadAverage: [number, number, number];
}

export class OsUtils {
  /** Basic platform information */
  static platformInfo(): PlatformInfo {
    return {
      platform: process.platform,
      release: os.release(),
      arch: process.arch,
      hostname: os.hostname(),
      nodeVersion: process.version,
    };
  }

  /** CPU information summary */
  static cpuSummary(): CpuSummary {
    const cpus = os.cpus() ?? [];
    const cores = cpus.length;
    const model = cores > 0 ? cpus[0].model : 'unknown';
    const speedMHz = cores > 0 ? cpus[0].speed : 0;
    return {
      cores,
      model,
      speedMHz,
      allCores: cpus.map((c) => ({ model: c.model, speedMHz: c.speed })),
    };
  }

  /** Memory & load summary */
  static memorySummary(): MemorySummary {
    const totalBytes = os.totalmem();
    const freeBytes = os.freemem();
    const usedBytes = totalBytes - freeBytes;
    const loadAverage = os.loadavg() as [number, number, number];
    return { totalBytes, freeBytes, usedBytes, loadAverage };
  }

  /** System uptime (seconds) */
  static uptimeSeconds(): number {
    return os.uptime();
  }

  /** Current process uptime (seconds) */
  static processUptimeSeconds(): number {
    return process.uptime();
  }

  /** Home directory of the current user */
  static homeDir(): string {
    return os.homedir();
  }

  /** Temp directory for the OS */
  static tmpDir(): string {
    return os.tmpdir();
  }

  /** Get environment variable, returning `fallback` if missing */
  static env(name: string, fallback?: string): string | undefined {
    const v = process.env[name];
    return v ?? fallback;
  }

  /** Get required environment variable, throwing if absent */
  static envRequired(name: string): string {
    const v = process.env[name];
    if (v == null) {
      throw new Error(`Required environment variable not set: ${name}`);
    }
    return v;
  }
}

// Convenience re-exports as standalone functions
export const platformInfo = OsUtils.platformInfo.bind(OsUtils) as () => PlatformInfo;
export const cpuSummary = OsUtils.cpuSummary.bind(OsUtils) as () => CpuSummary;
export const memorySummary = OsUtils.memorySummary.bind(OsUtils) as () => MemorySummary;
export const uptimeSeconds = OsUtils.uptimeSeconds.bind(OsUtils) as () => number;
export const processUptimeSeconds = OsUtils.processUptimeSeconds.bind(OsUtils) as () => number;
export const homeDir = OsUtils.homeDir.bind(OsUtils) as () => string;
export const tmpDir = OsUtils.tmpDir.bind(OsUtils) as () => string;
export const env = OsUtils.env.bind(OsUtils) as (name: string, fallback?: string) => string | undefined;
export const envRequired = OsUtils.envRequired.bind(OsUtils) as (name: string) => string;

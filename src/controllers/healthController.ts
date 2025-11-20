import type { Request, Response } from 'express';
import mongoose from 'mongoose';

/**
 * HealthController
 *
 * Express handler for GET /health that reports application liveness and MongoDB readiness.
 * - Returns 200 when Mongo is connected and ping succeeds; otherwise 503.
 * - Payload includes timestamp, process uptime, and Mongo connection details + ping latency.
 */
export async function health(_req: Request, res: Response) {
  // Map Mongoose readyState to human string
  const stateCode = mongoose.connection.readyState; // 0=disconnected,1=connected,2=connecting,3=disconnecting
  const stateMap: Record<number, 'disconnected' | 'connected' | 'connecting' | 'disconnecting'> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  let mongoOk = false;
  let latencyMs: number | undefined;
  try {
    // Only attempt an admin ping when we have an active db handle
    const db = mongoose.connection.db;
    if (stateCode === 1 && db) {
      const t0 = Date.now();
      // Ping admin to ensure the connection is truly usable
      await db.admin().command({ ping: 1 });
      latencyMs = Date.now() - t0;
      mongoOk = true;
    }
  } catch (_err) {
    mongoOk = false;
  }

  const overallOk = stateCode === 1 && mongoOk;
  const payload = {
    status: overallOk ? 'ok' : stateCode === 2 ? 'degraded' : 'error',
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    mongo: {
      state: stateMap[stateCode] ?? 'unknown',
      ok: mongoOk,
      latencyMs,
    },
  } as const;

  return res.status(overallOk ? 200 : 503).json(payload);
}

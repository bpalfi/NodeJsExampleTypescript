import { NextFunction, Request, Response } from 'express';
import { logger } from '../config/logger';

/**
 * Centralized Express error handler.
 * Logs the error and returns a consistent JSON error response.
 * - If `err.status` is a number, uses it as HTTP status, otherwise 500.
 * - If `err.message` is a string, uses it as message, otherwise generic text.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  logger.error({ err }, 'Unhandled error');

  const isObj = (v: unknown): v is { [k: string]: unknown } => typeof v === 'object' && v !== null;
  const status = isObj(err) && typeof (err as { status?: unknown }).status === 'number' ? (err as { status: number }).status : 500;
  const message = isObj(err) && typeof (err as { message?: unknown }).message === 'string' ? (err as { message: string }).message : 'Internal Server Error';

  res.status(status).json({ success: false, error: message });
}

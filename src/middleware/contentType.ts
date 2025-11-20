import { NextFunction, Request, Response } from 'express';
import { logger } from '../config/logger';

/**
 * Enforces that requests with a body use Content-Type: application/json.
 * Skips for safe/typical bodyless methods (GET, HEAD, OPTIONS).
 * If Content-Type is missing or not JSON, responds with 400 Bad Request.
 */
export function contentTypeJson(req: Request, res: Response, next: NextFunction) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  // Allow empty body without Content-Type
  const contentLength = req.headers['content-length'];
  const hasBody = typeof contentLength === 'string' ? parseInt(contentLength, 10) > 0 : true;

  if (!hasBody) {
    return next();
  }

  const isJson = req.is('application/json');
  if (!isJson) {
    logger.warn({ path: req.path, method: req.method, contentType: req.headers['content-type'] }, 'Rejected non-JSON request');
    return res.status(400).json({ success: false, error: 'Content-Type must be application/json' });
  }

  return next();
}

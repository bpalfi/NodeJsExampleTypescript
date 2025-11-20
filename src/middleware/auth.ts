import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { JwtPayload } from '../lib/types';

/**
 * Express Request extended with `user` decoded from JWT.
 */
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

/**
 * JWT authentication middleware.
 * - Reads Authorization header in the form `Bearer <token>`.
 * - Verifies the token and attaches the decoded payload to `req.user`.
 * - Responds 401 for missing/invalid headers or expired tokens.
 */
export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers['authorization'];
  if (!header) {
    return res.status(401).json({ success: false, error: 'Missing Authorization header' });
  }
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, error: 'Invalid Authorization header format. Use Bearer <token>' });
  }
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

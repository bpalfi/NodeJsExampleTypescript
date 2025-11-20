import { Request, Response } from 'express';
import type { ApiResponse, UserDTO, LoginRequestDTO, RegisterRequestDTO } from '../lib/types';
import { AuthProvider } from '../providers/AuthProvider';
import {logger} from "../config/logger";

/**
 * Register a new user.
 * Delegates business logic to AuthProvider.
 */
export async function register(req: Request, res: Response<ApiResponse<UserDTO>>) {
  try {
    const { email, name, password } = req.body as RegisterRequestDTO; // validated by middleware
    const user = await AuthProvider.register(email, name, password);
    return res.status(201).json({ success: true, data: user });
  } catch (err) {
    const e = err as { status?: number; message?: string };
    logger.error(e.message ?? 'Internal Server Error', err.message);
    return res.status(e.status ?? 500).json({ success: false, error: e.message ?? 'Internal Server Error' });
  }
}

/**
 * Authenticate a user by email and password.
 * Delegates to AuthProvider.login.
 */
export async function login(req: Request, res: Response<ApiResponse<{ token: string; user: UserDTO }>>) {
  try {
    const { email, password } = req.body as LoginRequestDTO; // validated by middleware
    const result = await AuthProvider.login(email, password);
    return res.json({ success: true, data: result });
  } catch (err) {
    const e = err as { status?: number; message?: string };
    return res.status(e.status ?? 500).json({ success: false, error: e.message ?? 'Internal Server Error' });
  }
}

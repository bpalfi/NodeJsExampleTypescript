import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { User, IUser } from '../models/User';
import { env } from '../config/env';
import type { JwtPayload, UserDTO } from '../lib/types';

export type UserLike = Pick<IUser, 'email' | 'name' | 'createdAt'> & { _id: Types.ObjectId; id?: string };

/**
 * Convert a Mongoose User-like object to a transport-safe UserDTO.
 */
export function toUserDTO(u: UserLike): UserDTO {
  const id = String(u.id ?? u._id);
  return {
    id,
    email: u.email,
    name: u.name,
    createdAt: u.createdAt.toISOString()
  };
}

/**
 * Provider encapsulating authentication-related operations.
 */
export class AuthProvider {
  /**
   * Registers a new user. Throws { status, message } on validation/uniqueness errors.
   */
  static async register(email: string, name: string, password: string): Promise<UserDTO> {
    const existing = await User.findOne({ email });
    if (existing) {
      throw { status: 409, message: 'Email already in use' };
    }
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const user = await User.create({ email, name, passwordHash });
    return toUserDTO(user as unknown as UserLike);
  }

  /**
   * Authenticates a user and returns a JWT token with the user DTO.
   * Throws { status, message } on invalid credentials.
   */
  static async login(email: string, password: string): Promise<{ token: string; user: UserDTO }> {
    const user = await User.findOne({ email });
    if (!user) {
      throw { status: 401, message: 'Invalid credentials' };
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      throw { status: 401, message: 'Invalid credentials' };
    }
    const payload: JwtPayload = { sub: String(user.id), email: user.email, name: user.name };
    const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: '1h' });
    return { token, user: toUserDTO(user as unknown as UserLike) };
  }
}

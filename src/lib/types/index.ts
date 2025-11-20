export type UserDTO = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export type BookDTO = {
  id: string;
  title: string;
  author: string;
  publishedYear?: number;
  tags?: string[];
  metadata?: Record<string, string>;
  createdAt: string;
  createdBy: string; // user id
};

export type JwtPayload = {
  sub: string; // user id
  email: string;
  name: string;
  iat?: number;
  exp?: number;
};

export type ApiResponse<T> = {
  success: true;
  data: T;
} | {
  success: false;
  error: string;
};

// Request DTOs
export type RegisterRequestDTO = {
  email: string;
  name: string;
  password: string;
};

export type LoginRequestDTO = {
  email: string;
  password: string;
};

export type AddBookRequestDTO = {
  title: string;
  author: string;
  publishedYear?: number;
  tags?: string[];
  metadata?: Record<string, string>;
};

// Partial update DTO: all fields optional
export type UpdateBookRequestDTO = {
  title?: string;
  author?: string;
  publishedYear?: number;
  tags?: string[];
  metadata?: Record<string, string>;
};

// Password policy used by validators and docs
export const PASSWORD_POLICY = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: true
} as const;

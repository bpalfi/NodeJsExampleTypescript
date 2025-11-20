import { Request, Response, NextFunction } from 'express';
import { PASSWORD_POLICY } from '../lib/types';
import type { AddBookRequestDTO, LoginRequestDTO, RegisterRequestDTO, UpdateBookRequestDTO } from '../lib/types';

export type ValidationErrorMap = Record<string, string>;

export type ValidationResult<T> = {
  ok: true;
  value: T;
} | {
  ok: false;
  errors: ValidationErrorMap;
};

// Basic helpers
const isString = (v: unknown): v is string => typeof v === 'string';
const isNonEmptyString = (v: unknown): v is string => isString(v) && v.trim().length > 0;

export const isEmail = (v: unknown): v is string => isString(v) && /.+@.+\..+/.test(v);

export function passwordComplexity(pw: unknown): boolean {
  if (!isString(pw)) return false;
  const { minLength, requireLowercase, requireNumber, requireSpecial, requireUppercase } = PASSWORD_POLICY;
  if (pw.length < minLength) return false;
  if (requireLowercase && !/[a-z]/.test(pw)) return false;
  if (requireUppercase && !/[A-Z]/.test(pw)) return false;
  if (requireNumber && !/[0-9]/.test(pw)) return false;
  if (requireSpecial && !/[^A-Za-z0-9]/.test(pw)) return false;
  return true;
}

export class RegisterValidator {
  static validate(body: unknown): ValidationResult<RegisterRequestDTO> {
    const errors: ValidationErrorMap = {};
    const b = body as Partial<RegisterRequestDTO>;

    if (!isEmail(b?.email)) errors.email = 'Valid email is required';
    if (!isNonEmptyString(b?.name)) errors.name = 'Name is required';
    if (!isString(b?.password) || !passwordComplexity(b?.password)) {
      errors.password = `Password must be at least ${PASSWORD_POLICY.minLength} chars and include upper, lower, number, special`;
    }

    if (Object.keys(errors).length) return { ok: false, errors };
    return { ok: true, value: { email: b!.email!, name: b!.name!, password: b!.password! } };
  }
}

export class LoginValidator {
  static validate(body: unknown): ValidationResult<LoginRequestDTO> {
    const errors: ValidationErrorMap = {};
    const b = body as Partial<LoginRequestDTO>;
    if (!isEmail(b?.email)) errors.email = 'Valid email is required';
    if (!isNonEmptyString(b?.password)) errors.password = 'Password is required';
    if (Object.keys(errors).length) return { ok: false, errors };
    return { ok: true, value: { email: b!.email!, password: b!.password! } };
  }
}

export class AddBookValidator {
  static validate(body: unknown): ValidationResult<AddBookRequestDTO> {
    const errors: ValidationErrorMap = {};
    const b = body as Partial<AddBookRequestDTO>;

    if (!isNonEmptyString(b?.title)) errors.title = 'title is required';
    if (!isNonEmptyString(b?.author)) errors.author = 'author is required';

    if (typeof b?.publishedYear !== 'undefined' && typeof b?.publishedYear !== 'number') {
      errors.publishedYear = 'publishedYear must be a number';
    }
    if (typeof b?.tags !== 'undefined') {
      if (!Array.isArray(b.tags) || !b.tags.every((t) => isString(t))) {
        errors.tags = 'tags must be an array of strings';
      }
    }
    if (typeof b?.metadata !== 'undefined') {
      if (b.metadata === null || typeof b.metadata !== 'object' || Array.isArray(b.metadata)) {
        errors.metadata = 'metadata must be an object with string values';
      } else {
        for (const [k, v] of Object.entries(b.metadata as Record<string, unknown>)) {
          if (!isString(v)) {
            errors[`metadata.${k}`] = 'metadata values must be strings';
          }
        }
      }
    }

    if (Object.keys(errors).length) return { ok: false, errors };
    return {
      ok: true,
      value: {
        title: b!.title!,
        author: b!.author!,
        publishedYear: b?.publishedYear,
        tags: b?.tags,
        metadata: b?.metadata as Record<string, string> | undefined
      }
    };
  }
}

export class UpdateBookValidator {
  static validate(body: unknown): ValidationResult<UpdateBookRequestDTO> {
    const errors: ValidationErrorMap = {};
    const b = body as Partial<UpdateBookRequestDTO>;

    // Allow empty object, but ensure at least one known field provided
    const allowedKeys = ['title', 'author', 'publishedYear', 'tags', 'metadata'];
    const keys = b && typeof b === 'object' ? Object.keys(b as object) : [];
    if (keys.length === 0) {
      errors._ = 'At least one field must be provided';
    }
    for (const k of keys) {
      if (!allowedKeys.includes(k)) {
        errors[k] = 'Unknown field';
      }
    }

    if (typeof b?.title !== 'undefined' && !isNonEmptyString(b.title)) {
      errors.title = 'title must be a non-empty string';
    }
    if (typeof b?.author !== 'undefined' && !isNonEmptyString(b.author)) {
      errors.author = 'author must be a non-empty string';
    }
    if (typeof b?.publishedYear !== 'undefined' && typeof b.publishedYear !== 'number') {
      errors.publishedYear = 'publishedYear must be a number';
    }
    if (typeof b?.tags !== 'undefined') {
      if (!Array.isArray(b.tags) || !b.tags.every((t) => isString(t))) {
        errors.tags = 'tags must be an array of strings';
      }
    }
    if (typeof b?.metadata !== 'undefined') {
      if (b.metadata === null || typeof b.metadata !== 'object' || Array.isArray(b.metadata)) {
        errors.metadata = 'metadata must be an object with string values';
      } else {
        for (const [k, v] of Object.entries(b.metadata as Record<string, unknown>)) {
          if (!isString(v)) {
            errors[`metadata.${k}`] = 'metadata values must be strings';
          }
        }
      }
    }

    if (Object.keys(errors).length) return { ok: false, errors };
    return { ok: true, value: {
      title: b.title,
      author: b.author,
      publishedYear: b.publishedYear,
      tags: b.tags,
      metadata: b.metadata as Record<string, string> | undefined
    }};
  }
}

/** Middleware factory to validate req.body with a given validator class. */
export function validateBody<T>(validator: { validate: (body: unknown) => ValidationResult<T> }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = validator.validate(req.body);
    if (!('ok' in result) || !result.ok) {
      const errors = (result as { ok: false; errors: ValidationErrorMap }).errors;
      return res.status(400).json({ success: false, error: JSON.stringify(errors) });
    }
    // replace body with validated value for downstream safety
    req.body = (result as { ok: true; value: T }).value as unknown as Request['body'];
    return next();
  };
}

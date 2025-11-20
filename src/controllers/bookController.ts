import { Response } from 'express';
import type { ApiResponse, BookDTO, UpdateBookRequestDTO } from '../lib/types';
import { AuthenticatedRequest } from '../middleware/auth';
import { FilterQuery } from 'mongoose';
import { IBook } from '../models/Book';
import { BookProvider } from '../providers/BookProvider';

/**
 * List books with optional filters: `author` (exact match) and `q` (text search).
 */
export async function listBooks(req: AuthenticatedRequest, res: Response<ApiResponse<BookDTO[]>>) {
  const { author, q } = req.query as { author?: string; q?: string };
  const base: FilterQuery<IBook> = {};
  if (author) base.author = author;
  const text = q ? ({ $text: { $search: q } } as FilterQuery<IBook>) : undefined;
  const filter = { ...base, ...(text || {}) } as FilterQuery<IBook>;
  const books = await BookProvider.list(filter);
  return res.json({ success: true, data: books });
}

/**
 * Add a new book for the authenticated user.
 */
export async function addBook(req: AuthenticatedRequest, res: Response<ApiResponse<BookDTO>>) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  const { title, author, publishedYear, tags, metadata } = req.body as {
    title: string; author: string; publishedYear?: number; tags?: string[]; metadata?: Record<string, string>
  }; // validated by middleware
  const book = await BookProvider.add({ title, author, publishedYear, tags, metadata, createdBy: req.user.sub });
  return res.status(201).json({ success: true, data: book });
}

/**
 * Delete a book by id. Only for authenticated users.
 */
export async function deleteBook(req: AuthenticatedRequest, res: Response<ApiResponse<{ id: string }>>) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  const { id } = req.params as { id: string };
  const deleted = await BookProvider.delete(id);
  if (!deleted) {
    return res.status(404).json({ success: false, error: 'Book not found' });
  }
  return res.json({ success: true, data: deleted });
}

/**
 * Return the latest books, default limit is 5 (configurable via `?limit=`).
 */
export async function latestBooks(_req: AuthenticatedRequest, res: Response<ApiResponse<BookDTO[]>>) {
  const limit = Number((_req.query.limit as string) || 5);
  const books = await BookProvider.latest(limit);
  return res.json({ success: true, data: books });
}

/**
 * Search books by exact author name provided as a path param.
 */
export async function searchByAuthor(req: AuthenticatedRequest, res: Response<ApiResponse<BookDTO[]>>) {
  const { author } = req.params as { author: string };
  const books = await BookProvider.byAuthor(author);
  return res.json({ success: true, data: books });
}

/**
 * Search books by metadata key and value (query params `key` and `value`).
 */
export async function searchByMetadata(req: AuthenticatedRequest, res: Response<ApiResponse<BookDTO[]>>) {
  const { key, value } = req.query as { key?: string; value?: string };
  if (!key || typeof value === 'undefined') {
    return res.status(400).json({ success: false, error: 'key and value query params are required' });
  }
  const books = await BookProvider.byMetadata(key, value);
  return res.json({ success: true, data: books });
}

/**
 * Partially update a book by id. Uses provider.update with a Promise chain.
 */
export function patchBook(req: AuthenticatedRequest, res: Response<ApiResponse<BookDTO>>) {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  const { id } = req.params as { id: string };
  const payload = req.body as UpdateBookRequestDTO; // validated by middleware

  return BookProvider.update(id, payload)
    .then((updated) => {
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Book not found' });
      }
      return res.json({ success: true, data: updated });
    })
    .catch((err) => {
      const e = err as { status?: number; message?: string };
      return res.status(e.status ?? 500).json({ success: false, error: e.message ?? 'Internal Server Error' });
    });
}

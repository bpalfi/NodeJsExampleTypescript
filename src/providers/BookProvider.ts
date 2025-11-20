import { FilterQuery, Types } from 'mongoose';
import { Book, IBook } from '../models/Book';
import type { BookDTO } from '../lib/types';

export type BookLike = Pick<IBook, 'title' | 'author' | 'publishedYear' | 'tags' | 'createdAt' | 'createdBy'> & {
  id?: string;
  _id?: Types.ObjectId;
  metadata?: Map<string, string> | Record<string, string>;
};

export function toBookDTO(b: BookLike): BookDTO {
  const id = String(b.id ?? b._id);
  const metadata = (() => {
    if (!b.metadata) return undefined;
    if (b.metadata instanceof Map) return Object.fromEntries(b.metadata);
    return b.metadata;
  })();
  return {
    id,
    title: b.title,
    author: b.author,
    publishedYear: b.publishedYear,
    tags: b.tags,
    metadata,
    createdAt: b.createdAt.toISOString(),
    createdBy: String(b.createdBy)
  };
}

export class BookProvider {
  static async list(filter: FilterQuery<IBook>): Promise<BookDTO[]> {
    const books = await Book.find(filter).sort({ createdAt: -1 });
    return books.map((b) => toBookDTO(b as unknown as BookLike));
  }

  static async latest(limit: number): Promise<BookDTO[]> {
    const books = await Book.find({}).sort({ createdAt: -1 }).limit(limit);
    return books.map((b) => toBookDTO(b as unknown as BookLike));
  }

  static async byAuthor(author: string): Promise<BookDTO[]> {
    const books = await Book.find({ author }).sort({ createdAt: -1 });
    return books.map((b) => toBookDTO(b as unknown as BookLike));
  }

  static async byMetadata(key: string, value: string): Promise<BookDTO[]> {
    const query = { [`metadata.${key}`]: value } as unknown as FilterQuery<IBook>;
    const books = await Book.find(query).sort({ createdAt: -1 });
    return books.map((b) => toBookDTO(b as unknown as BookLike));
  }

  static async add(params: {
    title: string;
    author: string;
    publishedYear?: number;
    tags?: string[];
    metadata?: Record<string, string>;
    createdBy: string; // user id
  }): Promise<BookDTO> {
    const { title, author, publishedYear, tags, metadata, createdBy } = params;
    const book = await Book.create({
      title,
      author,
      publishedYear,
      tags: Array.isArray(tags) ? tags : [],
      metadata,
      createdBy: new Types.ObjectId(createdBy)
    });
    return toBookDTO(book as unknown as BookLike);
  }

  /**
   * Update a book by id using a partial payload. Returns updated BookDTO or null if not found.
   * Implemented using a Promise chain as requested.
   */
  static update(id: string, payload: Partial<Pick<IBook, 'title' | 'author' | 'publishedYear' | 'tags' | 'metadata'>>): Promise<BookDTO | null> {
    // sanitize payload to only allowed fields and convert empty arrays/objects appropriately
    const update: Partial<IBook> = {};
    if (typeof payload.title !== 'undefined') update.title = payload.title;
    if (typeof payload.author !== 'undefined') update.author = payload.author;
    if (typeof payload.publishedYear !== 'undefined') update.publishedYear = payload.publishedYear;
    if (typeof payload.tags !== 'undefined') update.tags = Array.isArray(payload.tags) ? payload.tags : [];
    if (typeof payload.metadata !== 'undefined') update.metadata = payload.metadata || {};

    return Book.findByIdAndUpdate(id, update, { new: true })
      .then((doc) => (doc ? toBookDTO(doc as unknown as BookLike) : null));
  }

  static async delete(id: string): Promise<{ id: string } | null> {
    const deleted = await Book.findByIdAndDelete(id);
    if (!deleted) return null;
    return { id };
  }
}

import { Types } from 'mongoose';
import { jest } from '@jest/globals';

// Ensure JWT secret is set before importing modules that read env
process.env.JWT_SECRET = 'test-secret';

// ESM-friendly mocks with ts-jest default-esm preset
jest.unstable_mockModule('../../models/User', () => ({
  User: {
    findOne: jest.fn(),
    create: jest.fn()
  }
}));

jest.unstable_mockModule('bcryptjs', () => ({
  default: {
    genSalt: jest.fn(),
    hash: jest.fn(),
    compare: jest.fn()
  }
}));

jest.unstable_mockModule('jsonwebtoken', () => ({
  default: { sign: jest.fn() }
}));

// Import after setting up mocks
const { AuthProvider, toUserDTO } = await import('../AuthProvider');
const { User } = await import('../../models/User');
const bcrypt = (await import('bcryptjs')).default as any;
const jwt = (await import('jsonwebtoken')).default as any;

// Create strongly-typed mock handles to avoid TS inferring `never`
const userFindOne = (User as any).findOne as jest.MockedFunction<any>;
const userCreate = (User as any).create as jest.MockedFunction<any>;

describe('AuthProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('toUserDTO', () => {
    test('converts _id and fields correctly', () => {
      const createdAt = new Date('2025-01-01T00:00:00.000Z');
      const u = {
        _id: new Types.ObjectId(),
        email: 'a@b.com',
        name: 'Alice',
        createdAt
      } as any;
      const dto = toUserDTO(u);
      expect(dto).toEqual({
        id: u._id.toString(),
        email: 'a@b.com',
        name: 'Alice',
        createdAt: '2025-01-01T00:00:00.000Z'
      });
    });
  });

  describe('register', () => {
    test('throws 409 when email already exists', async () => {
      userFindOne.mockResolvedValue({ id: 'existing' });
      await expect(AuthProvider.register('a@b.com', 'Alice', 'pw')).rejects.toMatchObject({ status: 409 });
      expect(userCreate).not.toHaveBeenCalled();
      expect(bcrypt.genSalt).not.toHaveBeenCalled();
      expect(bcrypt.hash).not.toHaveBeenCalled();
    });

    test('hashes password, creates user and returns DTO', async () => {
      userFindOne.mockResolvedValue(null);
      bcrypt.genSalt.mockResolvedValue('salt');
      bcrypt.hash.mockResolvedValue('hashed');
      const doc = {
        _id: new Types.ObjectId(),
        email: 'a@b.com',
        name: 'Alice',
        createdAt: new Date('2025-01-01T00:00:00.000Z')
      };
      userCreate.mockResolvedValue(doc);

      const dto = await AuthProvider.register('a@b.com', 'Alice', 'pw');

      expect(bcrypt.genSalt).toHaveBeenCalledWith(10);
      expect(bcrypt.hash).toHaveBeenCalledWith('pw', 'salt');
      expect(User.create).toHaveBeenCalledWith({ email: 'a@b.com', name: 'Alice', passwordHash: 'hashed' });
      expect(dto).toEqual({
        id: doc._id.toString(),
        email: 'a@b.com',
        name: 'Alice',
        createdAt: '2025-01-01T00:00:00.000Z'
      });
    });
  });

  describe('login', () => {
    test('throws 401 when user not found', async () => {
      userFindOne.mockResolvedValue(null);
      await expect(AuthProvider.login('a@b.com', 'pw')).rejects.toMatchObject({ status: 401 });
      expect(bcrypt.compare).not.toHaveBeenCalled();
      expect(jwt.sign).not.toHaveBeenCalled();
    });

    test('throws 401 when password invalid', async () => {
      userFindOne.mockResolvedValue({
        id: new Types.ObjectId().toString(),
        email: 'a@b.com',
        name: 'Alice',
        passwordHash: 'hashed',
        createdAt: new Date('2025-01-01T00:00:00.000Z')
      });
      bcrypt.compare.mockResolvedValue(false);
      await expect(AuthProvider.login('a@b.com', 'pw')).rejects.toMatchObject({ status: 401 });
      expect(jwt.sign).not.toHaveBeenCalled();
    });

    test('returns token and user DTO on success', async () => {
      const userDoc = {
        id: new Types.ObjectId().toString(),
        email: 'a@b.com',
        name: 'Alice',
        passwordHash: 'hashed',
        createdAt: new Date('2025-01-01T00:00:00.000Z')
      };
      userFindOne.mockResolvedValue(userDoc);
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue('signed.jwt.token');

      const result = await AuthProvider.login('a@b.com', 'pw');

      expect(jwt.sign).toHaveBeenCalledWith(
        { sub: userDoc.id.toString(), email: 'a@b.com', name: 'Alice' },
        'test-secret',
        { expiresIn: '1h' }
      );

      expect(result).toEqual({
        token: 'signed.jwt.token',
        user: {
          id: userDoc.id.toString(),
          email: 'a@b.com',
          name: 'Alice',
          createdAt: '2025-01-01T00:00:00.000Z'
        }
      });
    });
  });
});

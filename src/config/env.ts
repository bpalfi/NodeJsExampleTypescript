import dotenv from 'dotenv';

dotenv.config();

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3000', 10),
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/library_example',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-me',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info'
} as const;

export type Env = typeof env;

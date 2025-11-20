import morgan from 'morgan';
import { logger } from '../config/logger';

// Morgan stream to forward logs to pino
const stream = {
  write: (message: string) => logger.info(message.trim())
};

/**
 * HTTP request logging middleware using Morgan, piping output to Pino.
 */
export const requestLogger = morgan(':method :url :status :res[content-length] - :response-time ms', { stream });

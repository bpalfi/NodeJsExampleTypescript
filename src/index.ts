import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import { logger } from './config/logger';
import { connectMongo } from './config/db';
import { requestLogger } from './middleware/logger';
import { errorHandler } from './middleware/errorHandler';
import { contentTypeJson } from './middleware/contentType';
import { swaggerUi, swaggerSpec } from './config/swagger';
import authRoutes from './routes/auth';
import bookRoutes from './routes/books';
import { health } from './controllers/healthController';

async function main() {
  await connectMongo();

  const app = express();
  app.use(cors());
  app.use(express.json());

  // Enforce JSON Content-Type for requests with body
  app.use(contentTypeJson);

  // Logging middleware example
  app.use(requestLogger);

  // Healthcheck — includes Mongo connectivity check (moved to controller)
  app.get('/health', health);

  // Swagger UI
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/books', bookRoutes);

  // Error handler should be last
  app.use(errorHandler);

  app.listen(env.PORT, () => {
    logger.info(`Server listening on http://localhost:${env.PORT} — docs at http://localhost:${env.PORT}/docs`);
  });
}

main().catch((err) => {
  logger.error({ err }, 'Fatal error starting app');
  process.exit(1);
});

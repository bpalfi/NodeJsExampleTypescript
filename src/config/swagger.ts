import swaggerJsdoc from 'swagger-jsdoc';
import * as swaggerUi from 'swagger-ui-express';
import { env } from './env';

/**
 * Swagger (OpenAPI 3.0) specification generated from JSDoc comments.
 */
export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Library Example API',
      version: '1.0.0',
      description: 'Beginner-friendly Node.js + TypeScript Express API with MongoDB and JWT.'
    },
    servers: [
      { url: `http://localhost:${env.PORT}`, description: 'Local dev' }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        ApiResponseSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', enum: [true] },
            data: {}
          },
          required: ['success', 'data']
        },
        ApiResponseError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', enum: [false] },
            error: { type: 'string' }
          },
          required: ['success', 'error']
        },
        UserDTO: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            name: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' }
          },
          required: ['id', 'email', 'name', 'createdAt']
        },
        BookDTO: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            author: { type: 'string' },
            publishedYear: { type: 'integer', format: 'int32' },
            tags: { type: 'array', items: { type: 'string' } },
            metadata: { type: 'object', additionalProperties: { type: 'string' } },
            createdAt: { type: 'string', format: 'date-time' },
            createdBy: { type: 'string' }
          },
          required: ['id', 'title', 'author', 'createdAt', 'createdBy']
        }
      }
    }
  },
  apis: [
    './src/routes/*.ts',
    './src/controllers/*.ts'
  ]
});

export { swaggerUi };

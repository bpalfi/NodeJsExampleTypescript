# NodeJsExampleTypescript

Example Node.js + TypeScript application with Express, MongoDB, JWT authentication, and comprehensive logging.

## Features

- **Express.js** - Web framework for building REST APIs
- **TypeScript** - Type-safe development with ES2020 target
- **MongoDB** - NoSQL database with Mongoose ODM
- **JWT Authentication** - Secure user authentication with bcrypt password hashing
- **Swagger UI** - Interactive API documentation at `/docs`
- **Pino Logger** - High-performance JSON logging with pretty printing
- **Health Check** - MongoDB connectivity monitoring at `/health`
- **Docker Support** - Containerized deployment with Docker Compose

## Project Structure

```
.
├── src/
│   ├── config/          # Configuration (env, db, logger, swagger)
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Express middleware (auth, error handling, logging)
│   ├── models/          # MongoDB models (User, Book)
│   ├── providers/       # Business logic (AuthProvider, BookProvider)
│   ├── routes/          # API routes (auth, books)
│   ├── utils/           # Utility functions
│   └── index.ts         # Application entry point
├── scripts/             # Build scripts
├── dist/                # Compiled JavaScript output
├── Dockerfile           # Docker image definition
├── docker-compose.yml   # Multi-container orchestration
└── package.json         # Dependencies and scripts
```

## Prerequisites

- **Node.js** v24 or higher
- **npm** (comes with Node.js)
- **MongoDB** (for local development) or Docker/Docker Compose

## Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd NodeJsExampleTypescript
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment file and adjust values:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
NODE_ENV=development
PORT=3000
MONGO_URI=mongodb://localhost:27017/library_example
JWT_SECRET=replace-with-a-long-random-secret
LOG_LEVEL=info
```

**Environment Variables:**

- `NODE_ENV` - Environment mode (`development`, `production`)
- `PORT` - Port number for the server (default: 3000)
- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT token signing
- `LOG_LEVEL` - Logging level (`trace`, `debug`, `info`, `warn`, `error`, `fatal`)

### 4. Start MongoDB (Local Development)

If not using Docker, ensure MongoDB is running locally:

```bash
# macOS (with Homebrew)
brew services start mongodb-community

# Linux (systemd)
sudo systemctl start mongod

# Or run directly
mongod --dbpath /path/to/data/db
```

## Development

### Build the Project

Compile TypeScript to JavaScript:

```bash
npm run build
```

This runs `tsc` and applies ESM fixes via the build script.

### Development Mode

Watch mode for automatic recompilation on file changes:

```bash
npm run dev
```

In a separate terminal, run the application:

```bash
npm start
```

### Run the Application

After building, start the server:

```bash
npm start
```

The application will be available at:
- **API**: `http://localhost:3000`
- **Swagger Docs**: `http://localhost:3000/docs`
- **Health Check**: `http://localhost:3000/health`

### Run Tests

Execute the test suite:

```bash
npm test
```

Watch mode for tests:

```bash
npm test:watch
```

## Docker

### Build Docker Image

Build the Docker image manually:

```bash
docker build -t nodejs-example-ts:latest .
```

The Dockerfile:
- Uses Ubuntu 22.04 base image
- Installs Node.js v24 from NodeSource
- Builds the TypeScript project inside the container
- Exposes port 81 (configurable via `PORT` environment variable)

### Run with Docker

Run the container (requires MongoDB connection):

```bash
docker run -d \
  -p 81:81 \
  -e MONGO_URI=mongodb://host.docker.internal:27017/library_example \
  -e JWT_SECRET=your-secret-key \
  -e LOG_LEVEL=info \
  --name nodejs-example-ts-app \
  nodejs-example-ts:latest
```

## Docker Compose

The recommended way to run the application with all dependencies.

### Start Services

Start the application and MongoDB:

```bash
docker-compose up
```

Or run in detached mode:

```bash
docker-compose up -d
```

### Service Configuration

**docker-compose.yml** defines two services:

1. **app** - Node.js application
   - Port: `81` (host) → `81` (container)
   - Depends on MongoDB with health check
   - Environment variables configured for production
   - Auto-restart enabled

2. **mongo** - MongoDB database
   - Port: `27018` (host) → `27017` (container)
   - Persistent volume: `mongo_data`
   - Health check enabled
   - Database: `library_example`

### Access the Application

Once running:
- **API**: `http://localhost:81`
- **Swagger Docs**: `http://localhost:81/docs`
- **Health Check**: `http://localhost:81/health`
- **MongoDB**: `mongodb://localhost:27018` (from host)

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f mongo
```

### Stop Services

```bash
docker-compose down
```

To remove volumes (deletes database data):

```bash
docker-compose down -v
```

### Rebuild After Code Changes

```bash
docker-compose up --build
```

## API Endpoints

### Authentication

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and receive JWT token

### Books

- `GET /api/books` - List all books (requires authentication)
- `POST /api/books` - Create a book (requires authentication)
- `GET /api/books/:id` - Get book by ID (requires authentication)
- `PUT /api/books/:id` - Update book (requires authentication)
- `DELETE /api/books/:id` - Delete book (requires authentication)

### System

- `GET /health` - Health check (includes MongoDB connectivity)
- `GET /docs` - Swagger API documentation

**Authentication:**

Protected endpoints require a JWT token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

## Scripts Overview

| Script | Command | Description |
|--------|---------|-------------|
| `build` | `npm run build` | Compile TypeScript and apply ESM fixes |
| `start` | `npm start` | Run the compiled application |
| `dev` | `npm run dev` | Watch mode for development |
| `test` | `npm test` | Run Jest tests |
| `test:watch` | `npm test:watch` | Run tests in watch mode |

## Technology Stack

### Core Dependencies
- `express` - Web framework
- `mongoose` - MongoDB ODM
- `jsonwebtoken` - JWT authentication
- `bcryptjs` - Password hashing
- `dotenv` - Environment configuration
- `cors` - Cross-Origin Resource Sharing
- `pino` / `pino-pretty` - Logging
- `swagger-jsdoc` / `swagger-ui-express` - API documentation

### Development
- `typescript` - TypeScript compiler
- `jest` / `ts-jest` - Testing framework
- `@types/*` - TypeScript type definitions

## Troubleshooting

### Port Already in Use

If port 3000 (or 81 for Docker) is already in use:

```bash
# Find and kill the process using the port
lsof -ti:3000 | xargs kill -9

# Or change PORT in .env or docker-compose.yml
```

### MongoDB Connection Issues

**Local Development:**
- Ensure MongoDB is running: `mongod --version`
- Check connection string in `.env`

**Docker:**
- Check MongoDB health: `docker-compose ps`
- View MongoDB logs: `docker-compose logs mongo`

### Docker Build Fails

Clear Docker cache and rebuild:

```bash
docker-compose down
docker system prune -f
docker-compose up --build
```

### ESM Module Errors

The project uses ES modules. Ensure:
- `"type": "module"` in `package.json`
- Build script runs: `npm run build` (includes ESM fix)

## License

This project is private and for educational/demonstration purposes.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

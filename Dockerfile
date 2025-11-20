# ------------------------------------------------------------
# Dockerfile — Ubuntu-based image with Node.js 24 for this app
# ------------------------------------------------------------
# This Dockerfile is intentionally verbose for presentation purposes.
# Each step is documented to explain what and why.
#
# Requirements addressed:
# - Use Ubuntu base image
# - Install Node.js v24 (from NodeSource)
# - Build the TypeScript project inside the container
# - Expose and run the app on port 81 (configurable via PORT env)
#
# Notes:
# - This is a simple single-stage image. For smaller images you could
#   refactor to a multi-stage build and/or use distroless for runtime.

# 1) Start from a minimal Ubuntu LTS base image
FROM ubuntu:22.04

# 2) Avoid interactive prompts during apt operations
ENV DEBIAN_FRONTEND=noninteractive

# 3) Install OS dependencies and Node.js 24 from NodeSource
#    - ca-certificates, curl, and gnupg are needed to add NodeSource repo
#    - nodejs provides both node and npm
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends ca-certificates curl gnupg; \
    mkdir -p /etc/apt/keyrings; \
    curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg; \
    echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main" > /etc/apt/sources.list.d/nodesource.list; \
    apt-get update; \
    apt-get install -y --no-install-recommends nodejs; \
    node --version; npm --version; \
    apt-get clean; rm -rf /var/lib/apt/lists/*

# 4) Create and switch to the working directory inside the container
WORKDIR /app

# 5) Copy only package manifests first to leverage Docker layer caching
#    (changes in source code won't invalidate dependency layer)
COPY package*.json ./
# 6) Install production and dev dependencies cleanly
#    - npm ci is deterministic and uses package-lock.json
RUN npm ci

# 7) Copy the rest of the application source code
#    - Includes TypeScript sources (src/), build config, and scripts
COPY tsconfig.json ./
COPY scripts ./scripts
COPY src ./src

# 8) Build the project (TypeScript -> dist/) and apply ESM fix script
RUN npm run build

# 9) Set environment variables
#    - PORT defaults to 81 as requested, but can be overridden by compose/env
#    - NODE_ENV to production by default
ENV PORT=81 \
    NODE_ENV=production

# 10) Expose the application port for documentation (not a runtime requirement)
EXPOSE 81

# 11) Define the default command to start the app
#     - Uses the build output: node dist/index.js (via npm start script)
CMD ["npm", "start"]

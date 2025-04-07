FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Install dependencies based on the lockfile
FROM base AS deps
RUN apk add --no-cache python3 make g++ # Required for native dependencies
COPY package.json package-lock.json ./
RUN npm ci

# Build the app
FROM deps AS builder
COPY . .
RUN npm run build

# Production image, copy all the files and run the app
FROM base AS runner
ENV NODE_ENV=production

# Install SQLite for production
RUN apk add --no-cache sqlite

# Create data directory and set permissions
RUN mkdir -p /app/data && chmod 777 /app/data

# Create a non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 appuser

# Create volume for database persistence
VOLUME /app/data

# Copy necessary files
COPY --from=builder --chown=appuser:nodejs /app/dist ./dist
COPY --from=builder --chown=appuser:nodejs /app/package.json ./package.json
COPY --from=deps --chown=appuser:nodejs /app/node_modules ./node_modules

# Switch to non-root user
USER appuser

# Expose the port the app runs on
EXPOSE 5000

# Start the application with database setup
CMD ["sh", "-c", "ln -sf /app/data/s3manager.db /app/s3manager.db && npm run start"] 
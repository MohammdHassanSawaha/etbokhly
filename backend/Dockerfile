
# ==========================================
# BASE
# ==========================================

FROM node:24-alpine AS base

WORKDIR /app

# Install system dependencies
RUN apk add --no-cache ca-certificates openssl


# ==========================================
# BUILD STAGE
# ==========================================

FROM base AS build

# Copy package files
COPY package*.json ./

# Install all dependencies
RUN npm ci

# Only send application files to the build stage.
COPY *.ts tsconfig.json ./
COPY lib ./lib
COPY modules ./modules
COPY utils ./utils
COPY prisma ./prisma
COPY tests ./tests

# Generate Prisma Client
RUN npx prisma generate
RUN npm run typecheck
RUN npm test


# ==========================================
# PRODUCTION STAGE
# ==========================================

FROM base AS production

ENV NODE_ENV=production
ENV PORT=4000

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev --omit=peer \
    && npm cache clean --force

# Copy application source
COPY --from=build --chown=node:node /app/script.ts ./script.ts
COPY --from=build --chown=node:node /app/app.ts ./app.ts
COPY --from=build --chown=node:node /app/utils ./utils
COPY --from=build --chown=node:node /app/lib ./lib
COPY --from=build --chown=node:node /app/modules ./modules

# Copy generated Prisma Client
COPY --from=build --chown=node:node /app/generated ./generated

# Copy TypeScript configuration
COPY --from=build --chown=node:node /app/tsconfig.json ./tsconfig.json

# Application port
EXPOSE 4000

# Run as non-root user
USER node

# Container health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "const p=process.env.PORT||4000; fetch('http://127.0.0.1:'+p+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Start application
CMD ["npm", "start"]

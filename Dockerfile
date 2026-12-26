# Stage 1: Build React frontend
FROM node:22-bookworm-slim AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

RUN npm run build


# Stage 2: Production backend
FROM node:22-bookworm-slim AS production

ENV NODE_ENV=production
ENV PORT=5000

WORKDIR /app/backend

COPY backend/package*.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force

COPY --chown=node:node backend/ ./

# Copy compiled React application
COPY --from=frontend-build --chown=node:node \
    /app/frontend/dist /app/frontend/dist

# Run as a non-root user
USER node

EXPOSE 5000

# Container health monitoring
HEALTHCHECK --interval=30s \
    --timeout=5s \
    --start-period=20s \
    --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

STOPSIGNAL SIGTERM

CMD ["node", "src/server.js"]
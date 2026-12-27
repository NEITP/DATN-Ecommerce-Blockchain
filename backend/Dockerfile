ARG NODE_IMAGE=node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f
FROM ${NODE_IMAGE}

WORKDIR /app/backend

# Create non-root user and group
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY backend/package*.json ./
RUN npm ci --no-audit --no-fund

COPY backend/src ./src
COPY backend/.sequelizerc ./.sequelizerc
COPY blockchain/artifacts /app/blockchain/artifacts

RUN mkdir -p /app/backend/uploads && chown -R appuser:appgroup /app

USER appuser

ENV NODE_ENV=production
ENV PORT=8063

EXPOSE 8063

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8063) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]

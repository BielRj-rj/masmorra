# Ready-to-deploy multi-stage Dockerfile (prepared for Phase 5 VPS / container deploy)
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json vite.config.ts vitest.config.ts ./
COPY scripts ./scripts
COPY src ./src
COPY jogo/lpc ./jogo/lpc
RUN npm run typecheck && npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV DISABLE_AUTO_UPDATE=1
ENV DISABLE_TUNNEL_WATCHER=1

RUN addgroup -S masmorra && adduser -S masmorra -G masmorra
COPY --from=builder /app/server.js ./server.js
COPY --from=builder /app/jogo ./jogo
RUN mkdir -p /app/dados && chown -R masmorra:masmorra /app

USER masmorra
EXPOSE 8080
VOLUME ["/app/dados"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/api/ping || exit 1

CMD ["node", "server.js"]

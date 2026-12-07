FROM node:22.23.5-bookworm-slim AS deps
WORKDIR /srv/igas
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22.23.5-bookworm-slim AS build
WORKDIR /srv/igas
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /srv/igas/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22.23.5-bookworm-slim AS runner
WORKDIR /srv/igas
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV TZ=Asia/Kolkata
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
ENV PDF_DIR=/srv/igas/storage/agreements
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
    libdbus-1-3 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 \
    libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 libatspi2.0-0 \
    libx11-6 libx11-xcb1 libxcb1 libxext6 libxshmfence1 fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /srv/igas/public ./public
COPY --from=build /srv/igas/.next/standalone ./
COPY --from=build /srv/igas/.next/static ./.next/static
COPY --from=build /srv/igas/node_modules/playwright ./node_modules/playwright
COPY --from=build /srv/igas/node_modules/playwright-core ./node_modules/playwright-core

RUN node node_modules/playwright/cli.js install chromium

COPY infra/entrypoint.sh /entrypoint.sh
RUN chmod 755 /entrypoint.sh \
  && mkdir -p /srv/igas/storage/agreements \
  && chown -R node:node /srv/igas
EXPOSE 3000
ENTRYPOINT ["/entrypoint.sh"]
CMD ["node", "server.js"]

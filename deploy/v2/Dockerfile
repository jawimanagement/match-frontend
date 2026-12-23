FROM node:24-bookworm-slim AS backend
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --no-audit --no-fund
COPY server/tsconfig.json server/prisma.pg.config.ts ./
COPY server/src ./src
COPY server/scripts ./scripts
COPY deploy/v2/seed.cjs ./scripts/seed-v2-test.cjs
RUN npm run build && mkdir -p var && chown node:node var
ENV NODE_ENV=production
USER node
CMD ["npm", "run", "start:v2"]

FROM node:24-bookworm-slim AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY index.html tsconfig*.json vite.config.ts tailwind.config.ts ./
COPY public ./public
COPY src ./src
ENV VITE_ADMIN_V2_API_URL=/v2
RUN npm run build -- --base /

FROM nginx:stable-alpine AS nginx
COPY --from=frontend /app/dist /usr/share/nginx/html

FROM node:20-bookworm

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ENV PORT=3000
ENV HOST=0.0.0.0
ENV DATABASE_PATH=/app/data/catraca.db
ENV GATEWAY_PROFILE=default

EXPOSE 3000

CMD ["sh", "-c", "mkdir -p /app/data && node src/seed.js && node src/server.js"]

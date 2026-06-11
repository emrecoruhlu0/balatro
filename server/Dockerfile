FROM node:20-alpine

RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --omit=dev

COPY src ./src

RUN addgroup -S app && adduser -S app -G app \
  && mkdir -p /data && chown app:app /data

USER app
ENV DB_PATH=/data/leaderboard.db
ENV NODE_ENV=production
EXPOSE 3001

CMD ["node", "src/index.js"]

FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine

RUN apk add --no-cache python3 make g++ nginx

WORKDIR /app/api
COPY server/package.json server/package-lock.json* ./
RUN npm install --omit=dev
COPY server/src ./src

RUN mkdir -p /data && addgroup -S app && adduser -S app -G app && chown app:app /data

COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.prod.conf /etc/nginx/http.d/default.conf
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh

ENV DB_PATH=/data/leaderboard.db
ENV NODE_ENV=production
ENV PORT=3001
ENV CORS_ORIGINS=https://balatro.avesitesi.xyz,http://balatro.avesitesi.xyz

EXPOSE 80

CMD ["/docker-entrypoint.sh"]

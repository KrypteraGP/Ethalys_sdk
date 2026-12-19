FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY mcp ./mcp
COPY sdk ./sdk

RUN addgroup -S mcp && adduser -S mcp -G mcp
USER mcp

ENTRYPOINT ["node", "./mcp/server.mjs"]

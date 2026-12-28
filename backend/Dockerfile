FROM node:24-bookworm-slim
WORKDIR /app/backend
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
COPY public ./public
ENV HOST=0.0.0.0
EXPOSE 3001
CMD ["npm","start"]

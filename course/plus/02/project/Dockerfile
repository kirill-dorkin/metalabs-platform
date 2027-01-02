# ▸ 1
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
# ◂
# ▸ 2
COPY . .
RUN npm run build
# ◂
# ▸ 5
FROM node:24-alpine
WORKDIR /app
COPY package.json ./
COPY --from=build /app/dist ./dist
# ◂
# ▸ 6
ENV HERO="Айпери"
# ◂
# ▸ 3
CMD ["node", "dist/main.js"]
# ◂

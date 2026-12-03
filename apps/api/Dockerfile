FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN npm install
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build --workspace=packages/shared
WORKDIR /app/apps/api
RUN npx prisma generate && npm run build
EXPOSE 4000
CMD ["npm", "run", "start:prod"]

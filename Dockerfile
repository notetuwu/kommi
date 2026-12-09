# The pages and the server bundle come out the same on every kind of processor, so they are built on
# whatever machine does the building, at its full speed. When an image for another processor is made
# (an ARM one, on GitHub's Intel/AMD runners), only installing the packages runs emulated, which is slow.
FROM --platform=$BUILDPLATFORM node:22-bookworm-slim AS build
WORKDIR /app
# Compiler toolchain for the SQLite driver, in case no prebuilt binary is available.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# The packages the running site needs, for the processor it will run on. Some are native (SQLite, images).
FROM node:22-bookworm-slim AS packages
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:22-bookworm-slim
# Everything the app stores lives under /data. The keys saved in Settings go to CONFIG_DIR, which
# docker-compose.yml moves to a volume of its own so that data backups do not contain them.
ENV NODE_ENV=production DATA_DIR=/data CONFIG_DIR=/data/config PORT=8787
WORKDIR /app
# A font, so watermark text can be drawn onto preview images.
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
COPY package.json ./
COPY --from=packages /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
COPY migrations ./migrations
# The app runs as an unprivileged user and can only write to its two folders.
RUN mkdir /data /config && chown node:node /data /config
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/public/site').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist-server/index.js"]

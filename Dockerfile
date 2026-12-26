# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive \
    CI=true \
    NOOK_APK_PATH=/app/apks/app-release.apk

# Install Android ADB (platform-tools), curl, git, and CA certificates
RUN apt-get update && apt-get install -y --no-install-recommends \
    android-tools-adb \
    ca-certificates \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first for optimal Docker layer caching
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy MobileWright config, POMs, specs, fixtures, and entrypoint
COPY tsconfig.json mobilewright.config.ts ./
COPY tests ./tests
COPY scripts ./scripts

RUN chmod +x /app/scripts/docker-entrypoint.sh \
    && npx tsc --noEmit

ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
CMD ["npm", "test"]

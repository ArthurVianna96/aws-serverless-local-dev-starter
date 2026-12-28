FROM node:24-bookworm-slim
WORKDIR /app
RUN corepack enable
COPY package.json yarn.lock .yarnrc.yml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/workers/package.json apps/workers/
COPY packages/database/package.json packages/database/
COPY packages/contracts/package.json packages/contracts/
COPY packages/features/package.json packages/features/
COPY packages/ui/package.json packages/ui/
COPY packages/workflows/package.json packages/workflows/
RUN yarn workspaces focus @starter/api @starter/workers

COPY tsconfig.node.json ./
COPY packages/contracts/src packages/contracts/src
COPY packages/features/src packages/features/src
COPY packages/database/drizzle packages/database/drizzle
COPY packages/workflows/src packages/workflows/src
COPY packages/database/src packages/database/src
COPY packages/database/scripts packages/database/scripts
COPY apps/api/src apps/api/src
COPY apps/workers/src apps/workers/src
COPY apps/workers/scripts apps/workers/scripts
USER node
ENTRYPOINT ["node", "--import", "tsx"]

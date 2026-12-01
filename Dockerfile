# syntax=docker/dockerfile:1
# Produkcyjny obraz galwork-dashboard: statyczny eksport Next.js (output:
# 'export') serwowany przez nginx, który też proxuje /v1/ do galwork-hub.
#
# Kontekst builda to katalog nadrzędny (/projekty/galwork), zgodnie z
# docker-compose.yml. Zależności @galicea-lab/* pochodzą z publicznego
# rejestru Forgejo (mapowanie scope'a w galwork-dashboard/.yarnrc.yml).

FROM node:26-alpine AS build
WORKDIR /build

# AI 2026-11-29: Node 25+ nie zawiera corepacka - instalujemy go z npm; corepack
# pobiera Yarna w wersji z "packageManager" (z weryfikacją sha512).
# Rejestr @galicea-lab (publiczny, bez tokenu) jest w galwork-dashboard/.yarnrc.yml.
RUN npm install -g corepack@0.36.0 && corepack enable

WORKDIR /build/galwork-dashboard
COPY galwork-dashboard/package.json galwork-dashboard/yarn.lock galwork-dashboard/.yarnrc.yml ./
RUN --mount=type=cache,target=/root/.yarn/berry/cache \
    yarn install --immutable

COPY galwork-dashboard/ ./
# Puste NEXT_PUBLIC_API_URL = wywołania względne '/v1/wf',
# co jest zalecane w produkcji na jednej domenie.
# pełna lista nadpisywalnych wartości src/configs/config.ts
# (NEXT_PUBLIC_* jest wklejane na trwałe do statycznego bundla w tym kroku).
ARG NEXT_PUBLIC_API_URL=""
ARG NEXT_PUBLIC_KEYCLOAK_URL
ARG NEXT_PUBLIC_KEYCLOAK_CLIENT
ARG NEXT_PUBLIC_APP_NAME
ARG NEXT_PUBLIC_APP_VERSION
ARG NEXT_PUBLIC_FOOTER_TEXT
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_KEYCLOAK_URL=${NEXT_PUBLIC_KEYCLOAK_URL} \
    NEXT_PUBLIC_KEYCLOAK_CLIENT=${NEXT_PUBLIC_KEYCLOAK_CLIENT} \
    NEXT_PUBLIC_APP_NAME=${NEXT_PUBLIC_APP_NAME} \
    NEXT_PUBLIC_APP_VERSION=${NEXT_PUBLIC_APP_VERSION} \
    NEXT_PUBLIC_FOOTER_TEXT=${NEXT_PUBLIC_FOOTER_TEXT}

RUN yarn build


FROM nginx:1.30-alpine AS runtime

COPY galwork-dashboard/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /build/galwork-dashboard/out /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1

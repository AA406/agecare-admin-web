# Frontend de la consola de administración AgeCare.
# Etapa 1: compila la aplicación con la misma versión de pnpm del proyecto.
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Etapa 2: sirve los archivos estáticos con nginx y reenvía /api a la API.
FROM nginx:1.27-alpine
# El contenedor de nginx reemplaza ${API_UPSTREAM} al iniciar (plantillas en /etc/nginx/templates).
ENV API_UPSTREAM=http://api:8000
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD wget -qO /dev/null http://127.0.0.1/ || exit 1

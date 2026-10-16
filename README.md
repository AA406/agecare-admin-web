# AgeCare · Frontend administrativo

Consola construida con **React, Vite y TypeScript** a partir de los documentos, backlog, wireframe y contratos del proyecto. Todo el trabajo se concentra en esta carpeta; el backend entregado permanece sin cambios.

## Ejecutar

Requiere Node.js 22.12 o superior y pnpm. El proyecto fija sus dependencias en `pnpm-lock.yaml`.

```powershell
cd agecare-admin-web
npx pnpm@11.19.0 install --frozen-lockfile
npx pnpm@11.19.0 dev
```

Abre [http://localhost:5173](http://localhost:5173).

Si pnpm ya está instalado, puedes usar `pnpm install --frozen-lockfile` y `pnpm dev`.

En este equipo Windows, si `npx` no está disponible y las dependencias ya están instaladas, también puedes iniciar el frontend con el Node disponible localmente:

```powershell
cd H:\AGECARE\agecare-admin-web
& "$env:USERPROFILE\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" ".\node_modules\vite\bin\vite.js" --host 127.0.0.1
```

Mantén la terminal abierta y detén el servidor con `Ctrl + C`. No es necesario abrir ni modificar el backend para usar la demostración.

La pantalla inicial permite iniciar sesión con la API o entrar a una **demostración independiente**, seleccionando uno de los cinco roles. La demostración permite revisar y modificar datos de ejemplo sin iniciar el backend.

## Conectar con la API existente

1. Copia `.env.example` a `.env.local`.
2. El equipo responsable del backend debe iniciar su API. El frontend espera por defecto `http://127.0.0.1:8000`.
3. Reinicia Vite cuando cambies la configuración de entorno.
4. Inicia sesión con una cuenta de staff del backend. Las credenciales de prueba están documentadas en el README de `../agecare-admin-api`.

```dotenv
VITE_API_BASE_URL=/api/v1/admin
API_PROXY_TARGET=http://127.0.0.1:8000
VITE_ENABLE_DEMO=true
```

Vite redirige `/api` a `API_PROXY_TARGET`, de modo que en desarrollo no se necesitan cambios de CORS en el backend. Las variables `VITE_` son públicas: no deben contener contraseñas, claves privadas ni secretos JWT. `API_PROXY_TARGET` es configuración del servidor de desarrollo/preview y no se incluye en el bundle del navegador.

La demostración se habilita por defecto en desarrollo y se deshabilita en producción. `VITE_ENABLE_DEMO=true` permite habilitarla explícitamente para una presentación; usa `VITE_ENABLE_DEMO=false` para una entrega conectada a datos reales, especialmente si copiaste el archivo de ejemplo. Una falla de la API siempre muestra un error: no activa la demostración automáticamente.

## Proyecto completo con Docker

`docker-compose.yml` levanta los tres componentes del proyecto en contenedores:

| Servicio | Contenido                                                                                                                                                                   | Acceso                                         |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `db`     | PostgreSQL 16 con un volumen persistente (`pgdata`).                                                                                                                        | Solo dentro de la red de Docker.               |
| `api`    | API del equipo backend, construida desde [Pombet/agecare-admin-api](https://github.com/Pombet/agecare-admin-api). Aplica las migraciones y carga los datos de demostración. | Solo dentro de la red de Docker.               |
| `web`    | Este frontend compilado y servido con nginx. Reenvía `/api` a la API y aplica las mismas cabeceras de seguridad que Vercel.                                                 | [http://localhost:8080](http://localhost:8080) |

Requiere Docker Desktop iniciado.

```powershell
cd H:\AGECARE\agecare-admin-web
docker compose up --build -d
```

Inicia sesión con una de las cuentas de demostración del README de la API. Para detener los contenedores usa `docker compose down`; agrega `-v` para borrar también la base de datos.

- Los datos de demostración se cargan solo la primera vez, cuando la base está vacía (`docker/seed-if-empty.py`); los reinicios conservan los cambios. Para empezar de nuevo, usa `docker compose down -v` y vuelve a levantar. `$env:SEED='false'` omite la carga.
- Para construir la API desde una copia local en vez de GitHub, define `$env:API_CONTEXT='..\agecare-admin-api'` antes de `docker compose up --build`.
- Solo el frontend en un contenedor, apuntando a otra API: `docker build -t agecare-admin-web .` y `docker run -p 8080:80 -e API_UPSTREAM=http://host.docker.internal:8000 agecare-admin-web`.

## Comandos

| Comando                   | Resultado                                                     |
| ------------------------- | ------------------------------------------------------------- |
| `pnpm dev`                | Servidor local, puerto 5173                                   |
| `pnpm typecheck`          | Validación estricta de TypeScript                             |
| `pnpm check:architecture` | Comprueba límites de dependencias entre módulos               |
| `pnpm check`              | Comprueba arquitectura, pruebas unitarias y build con tipos   |
| `pnpm audit`              | Consulta vulnerabilidades conocidas de dependencias           |
| `pnpm build`              | Valida los tipos y genera `dist/`                             |
| `pnpm preview`            | Prueba local del build en el puerto 4173                      |
| `pnpm test`               | Pruebas de HTTP, permisos, transiciones y formulario          |
| `pnpm test:e2e`           | Recorridos funcionales y comprobaciones visuales en navegador |
| `pnpm format`             | Formatea el código                                            |
| `pnpm format:check`       | Verifica el formato sin modificar archivos                    |

En Windows las pruebas de navegador usan Microsoft Edge instalado. En otros sistemas ejecuta `pnpm exec playwright install chromium`. Puedes seleccionar otro canal con `PLAYWRIGHT_CHANNEL`.

## Entrega del build

`dist/` contiene los archivos estáticos de la aplicación. El entorno que los publique debe:

- Servir `index.html` como fallback para rutas como `/soporte` o `/configuracion`.
- Redirigir `/api/v1/admin` al backend si se mantiene la configuración de mismo origen.
- Alternativamente, compilar con una `VITE_API_BASE_URL` absoluta y contar con CORS autorizado por el equipo del backend.
- Servir la consola con HTTPS y establecer sus encabezados de seguridad en el alojamiento correspondiente.

El proxy de Vite es para desarrollo/preview; no se incorpora al build estático. No se ha publicado la aplicación en un servicio externo.

## Publicar en Vercel

Arquitectura acordada: el frontend y la API son dos proyectos de Vercel y la base de datos es Neon (PostgreSQL), agregada desde el Marketplace de Vercel. `vercel.json` configura el build, el fallback del SPA (recargar `/soporte` no da 404), las cabeceras de seguridad (CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; HTTPS y HSTS los aplica Vercel) y un proxy de `/api/*` hacia la API, de modo que el navegador usa un solo origen y el backend no necesita CORS.

Orden de despliegue:

1. **Base de datos.** En Vercel, Storage → Neon. Adapta la URL sin pooler para `asyncpg`: prefijo `postgresql+asyncpg://` y `?ssl=require` en lugar de `?sslmode=require&channel_binding=require`.
2. **Tablas y datos de prueba, una sola vez.** Desde `../agecare-admin-api`, con Docker: `docker compose run --rm --no-deps -e ADMIN_DATABASE_URL="<url adaptada>" api sh -c "alembic upgrade head && python -m scripts.seed"`. El seed borra todos los datos antes de cargar los de ejemplo: no lo uses como comando de build.
3. **API.** Proyecto de Vercel desde `agecare-admin-api` (Vercel detecta FastAPI en `app/main.py`) con `ADMIN_DATABASE_URL`, `ADMIN_JWT_SECRET` (valor largo y aleatorio) y `ADMIN_ENVIRONMENT=staging`. Comprueba `https://<api>/health`.
4. **Frontend.** El primer `rewrite` de `vercel.json` apunta al dominio de producción de la API, hoy `agecare-admin-pruebas.vercel.app` (API del equipo backend, repositorio Pombet/agecare-admin-api); si cambia, corrige su `destination`. Usa siempre el dominio de producción: las vistas previas suelen tener protección de acceso y el proxy fallaría. Variables del proyecto: `VITE_ENABLE_DEMO=false` y `ENABLE_EXPERIMENTAL_COREPACK=1` (usa pnpm 11.19.0 del campo `packageManager`).

Con la API publicada, las cuentas del seed y sus contraseñas documentadas en el backend quedan accesibles para cualquiera que las conozca: cámbialas después del paso 2. Para una presentación sin backend basta con desplegar el frontend con `VITE_ENABLE_DEMO=true`; el proxy de `/api` no se usa en ese modo.

## Organización

```text
src/
  api/          Contratos, transporte HTTP, sesión, configuración y errores
  auth/         Sesión, permisos de acceso e inicio con TOTP
  components/   Navegación, tablas, formularios, modales y estados comunes
  lib/          Permisos, transiciones, consultas y formato chileno
  features/     Doce módulos con páginas, operaciones y reglas propias
  mocks/        Datos y operaciones de demostración
  test/         Pruebas unitarias y de componentes
  tokens.css    Paleta de la guía de diseño
  styles/       Estilos separados por responsabilidad
  styles.css    Orden de importación de estilos
e2e/            Recorridos de navegador
docs/           Alcance, manual y validación
```

React Query maneja consultas, invalidación y caché. React Router protege rutas y organiza la navegación. Recharts dibuja las series con tablas equivalentes y resúmenes textuales. Lucide aporta iconos. Nunito Sans se sirve localmente desde el paquete de fuentes.

La sesión se guarda en `sessionStorage` y se elimina inmediatamente al cerrar la sesión, aunque la revocación remota tarde. El cliente adjunta el access token, coordina la renovación y conserva los tokens rotatorios. Una versión local de sesión impide que respuestas antiguas restauren una sesión cerrada o se reenvíen con otra cuenta. Nunca almacena la contraseña. Los tokens siguen siendo accesibles a JavaScript: este contrato no equivale a cookies HttpOnly. La autorización definitiva de los cambios corresponde al backend.

## Documentación

- [Alcance y trazabilidad](docs/ALCANCE.md)
- [Manual de uso](docs/MANUAL.md)
- [Pruebas y estado de validación](docs/VALIDACION.md)
- [Organización y reglas de arquitectura](docs/ARQUITECTURA.md)
- [Revisión y estado de seguridad](docs/REVISION_SEGURIDAD.md)

Referencias técnicas utilizadas: [React](https://react.dev/), [Vite](https://vite.dev/guide/).

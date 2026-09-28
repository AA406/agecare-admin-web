# Validación del frontend AgeCare

Comprobación adicional del Sprint 1, 17 de septiembre de 2026: actualización de staff persistida en la API, permisos de cuatro roles, suites repetidas y defecto de devolución de foco corregido y verificado con dos nuevas pruebas de regresión. Consulta el [informe del Sprint 1](COMPROBACION_SPRINT_1.md) para resultados, límites y casos trazados. Las secciones siguientes conservan el alcance histórico de las ejecuciones del 13 y 15 de septiembre.

Fecha de ejecución de las suites del frontend: 13 de septiembre de 2026. Comprobación adicional con API y PostgreSQL locales: 15 de septiembre de 2026. Versión del frontend: 1.0.0.

Actualización tras la reorganización: los dos fallos de coordinación de sesión detectados en la revisión fueron corregidos. La suite mantenida ahora contiene 38 pruebas, incluidas regresiones de sesión, validación de formularios y actualización selectiva de consultas. Consulta [Revisión de seguridad](REVISION_SEGURIDAD.md). Los resultados funcionales siguientes no acreditan seguridad completa ni cumplimiento ISO.

## Resultado

| Verificación                       | Resultado                                                                                                                                 |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript estricto                | Correcto, sin errores                                                                                                                     |
| Build de producción                | Correcto, generado en `dist/`                                                                                                             |
| Pruebas unitarias y de componentes | 38 de 38 aprobadas                                                                                                                        |
| Recorridos en navegador            | 12 de 12 aprobados                                                                                                                        |
| Accesibilidad automatizada         | Sin infracciones reportadas por axe en acceso, los 12 módulos y el formulario de creación de ticket, con reglas WCAG 2 A/AA y WCAG 2.1 AA |
| Revisión visual                    | Capturas de acceso, dashboard y soporte; escritorio de 1440 px y móvil de 390 px                                                          |
| Desbordamiento móvil               | El documento no supera el ancho de pantalla; las tablas conservan su desplazamiento interior                                              |
| Build servido con preview          | Acceso, demo deshabilitada por defecto, rechazo de sesión demo guardada y ruta interna protegida; sin errores JavaScript                  |

La revisión automática de accesibilidad es evidencia parcial, no una certificación de conformidad completa. Se comprobó además el uso de Escape, foco dentro del formulario y navegación mediante menú móvil.

La comprobación `pnpm check:architecture` también pasó. Los servidores temporales de la revisión del 13 de septiembre se cerraron al finalizar. Esos recorridos operativos usan demostración en desarrollo; la comprobación del build verifica la configuración de producción.

## Casos ejecutados

### Regresiones incorporadas

- Conservar tokens nuevos al renovar durante el login.
- Evitar que una respuesta tardía restaure la sesión después del logout.
- Cerrar el acceso local sin esperar la revocación remota.
- Mantener una identidad nueva frente a respuestas antiguas de login, 401 o refresh.
- Invalidar solamente consultas del módulo afectado y auditoría, respetando límites de ruta.
- Rechazar fechas inválidas o pasadas, opciones no admitidas y precios inválidos.
- Conservar notas existentes cuando se deja el campo vacío y omitir campos ajenos al contrato.
- Evitar enviar autodesactivación y exigir MFA al crear administradores desde la interfaz.

### HTTP, sesión y permisos

- Encabezado Bearer, envío JSON y respuesta sin contenido 204.
- Una única renovación de tokens ante solicitudes 401 concurrentes.
- Renovación al recuperar el perfil después de recargar.
- Cierre de sesión cuando el refresh es revocado.
- Conservación de sesión en un fallo de red de la renovación.
- Un 403 no dispara una renovación y conserva el mensaje y la referencia del servicio.
- Conflicto optimista 409 y detalles de validación.
- Error de conexión sin activar la demostración.
- Codificación de filtros, incluidos valores `false` y cero.
- Matriz de lectura para los cinco roles y restricciones de escritura.
- Transiciones válidas de tickets y estado cerrado sin reapertura.
- El formulario conserva lo ingresado cuando la operación falla.

### Recorridos de navegador

1. Login con TOTP, renovación de sesión, error 403 y cierre con el refresh vigente, mediante respuestas HTTP controladas.
2. Caída del servicio de acceso sin entrar automáticamente en la demostración.
3. Navegación por los doce módulos, cambio de período y descarga CSV.
4. Creación/actualización de ticket, nota interna persistente, recarga y búsqueda sin resultados.
5. Creación/publicación de contenido y actualización del precio de un artículo.
6. Edición de integrante, cambio de configuración y creación de una versión legal.
7. Analista con acceso de consulta, acciones ocultas, ruta restringida y logout.
8. Acceso inicial de editor/moderador y rechazo de contenido con motivo.
9. Capturas y accesibilidad del dashboard de escritorio.
10. Vista móvil, menú, formulario y Escape.
11. Registro/resolución de incidente y suspensión de un perfil de cuidadora.
12. Accesibilidad del resto de módulos, pantalla de acceso y formulario de ticket.

## Conexión con API y PostgreSQL locales — 15 de septiembre

Se inició el backend existente en Docker, conectado a PostgreSQL 16, y el frontend de Vite en `http://127.0.0.1:5173`. Las solicitudes pasaron por el proxy del frontend hacia `http://127.0.0.1:8000`. El proceso de Vite se inició con `VITE_ENABLE_DEMO=false`; el recorrido no interceptó ni simuló respuestas HTTP.

- PostgreSQL contenía 4 cuentas de administración, 251 tickets, 2 productos y 3 contenidos después de la carga de ejemplo realizada por el usuario.
- `/health` respondió 200 y el perfil sin autenticación respondió 401 a través del proxy.
- El acceso con la cuenta de prueba de administración respondió 200 y recuperó el perfil mediante `/auth/me`.
- Las pantallas principales de los 12 módulos cargaron sin errores HTTP ni excepciones JavaScript.
- La recarga de la pantalla de soporte conservó la sesión y volvió a consultar la API.
- El cierre de sesión respondió 204, vació la sesión local y mostró nuevamente el acceso.

Resultado: **conexión frontend → API → PostgreSQL verificada con datos de ejemplo**. No se modificaron los archivos del backend ni se volvió a ejecutar la carga de datos durante esta comprobación. El recorrido realizó consultas y operaciones de sesión; no probó cambios de negocio sobre la base de datos.

La evidencia local está en `.local/live-api-review/result.json` y `.local/live-api-review/support-api.png`; el recorrido utilizado está en `.local/live-api-check.mjs`. No contiene tokens ni contraseñas en el informe. La API quedó en el contenedor `agecare-admin-api-local`, accesible únicamente por `127.0.0.1:8000`, y el frontend quedó disponible para la prueba manual.

## Reproducir

```powershell
pnpm test
pnpm test:e2e
pnpm build
pnpm preview
```

Playwright genera `playwright-report/index.html`. Si falla un recorrido, guarda captura y traza en `test-results/`. Las capturas de revisión local están en `.local/review/`, fuera del código distribuible.

## Alcance de la evidencia

Las suites del 13 de septiembre se ejecutaron únicamente sobre el frontend: la demostración local para los recorridos operativos y respuestas HTTP controladas para los contratos de autenticación/error. La comprobación adicional del 15 de septiembre utilizó la API existente y PostgreSQL locales con datos de ejemplo; no acredita conexión a fuentes de producción. No se modificó el código del backend ni se enviaron notificaciones a personas.

Queda para el entorno de integración del equipo confirmar credenciales y TOTP de ese entorno, permisos efectivos de todos los roles, datos agregados provenientes de las fuentes reales y persistencia de las operaciones de negocio en la API. La aprobación funcional del Product Owner, la publicación en infraestructura del proyecto y las integraciones futuras del backend no se declaran realizadas.

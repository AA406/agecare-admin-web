# Alcance y trazabilidad del frontend

La entrega corresponde exclusivamente a la consola web de administración. Se crea en `agecare-admin-web`; no modifica la API, sus modelos, sus datos, sus migraciones ni su configuración.

## Documentación utilizada

- `G5_Informe de Proyecto AgeCare Administración.docx`: alcance frontend, objetivos y módulos.
- `Product_Backlog_AgeCare.xlsx`: criterios PB-04 a PB-21.
- `Cronograma_AgeCare.xlsx`: agrupación de módulos de los cuatro sprints.
- `Wireframe_Consola_Administracion_v1 (2).html`: estructura de navegación, indicadores y vistas analíticas.
- `AgeCare_Guia_de_Diseno_v1.docx`: identidad visual, Nunito Sans, crema, marino, verde azulado, roles y estados.
- `AgeCare_Consola_Admin_Especificacion_Endpoints_v1.docx` y código de `agecare-admin-api`: contratos de solicitudes, respuestas, paginación, permisos y transiciones.
- `AgeCare_Objetivos_Generales_y_Especificos_v1.docx`: propósito de la consola y separación de las aplicaciones para usuarios finales.

La guía de diseño más reciente prevalece sobre los colores azules y tipografía de sistema del wireframe. Los contratos implementados siguen el código de la API entregada cuando es más preciso que el documento.

## Módulos implementados

| Ítems del backlog   | Implementación                                                                                             | Comprobación                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| PB-04, PB-05, PB-06 | Navegación, componentes comunes, formularios etiquetados, foco, modales nativos, tablas y adaptación móvil | Navegación de 12 módulos, revisión visual, teclado, axe en dashboard y prueba de formulario |
| PB-07, PB-20        | React, Vite, TypeScript estricto, compilación, configuración pública y carga de páginas bajo demanda       | Comprobación de tipos y build de producción                                                 |
| PB-08, PB-09        | Cliente HTTP, login, TOTP, renovación de tokens, logout, permisos de menú/ruta/acción                      | Pruebas del cliente, matriz de roles y recorridos de analista, editor y moderador           |
| PB-10               | Listado, detalle, creación y edición de staff                                                              | Edición de integrante en recorrido de navegador                                             |
| PB-11               | Tickets, filtros, detalle, estados válidos, prioridad, asignación y conversación                           | Crear/editar ticket, guardar nota, recargar y buscar sin resultados                         |
| PB-12               | Uso comercial, usuarios por perfil, soporte y adopción de funcionalidades                                  | Navegar indicadores, cambiar período y exportar CSV                                         |
| PB-13               | Estado de componentes, latencias, procesos e incidentes                                                    | Consulta de operación y formulario sujeto a contratos                                       |
| PB-14               | Crear, editar, previsualizar, programar, publicar, retirar y eliminar contenido                            | Creación y publicación de contenido en navegador                                            |
| PB-15               | Revisar cuidadoras, actualizar estados y notas, crear/editar artículos; moderación con motivos             | Actualización de artículo y rechazo de contenido                                            |
| PB-16               | Parámetros según esquema, versión optimista, versiones legales y auditoría                                 | Edición de configuración, conflicto HTTP 409, creación de versión legal                     |
| PB-17, PB-18, PB-19 | Pruebas unitarias, de componentes, HTTP y recorridos de navegador                                          | Suites Vitest y Playwright incluidas                                                        |
| PB-21               | Instrucciones de ejecución, integración, uso y evidencia                                                   | README, manual y documentación de pruebas                                                   |

PB-01 a PB-03 y PB-22 incluyen decisiones de gestión, aceptación del Product Owner y transferencia al equipo. No se declaran cumplidas por generar el código. La aceptación formal y la verificación contra el entorno de integración real corresponden al equipo del proyecto.

## Límites actuales de la API que afectan la interfaz

- Staff: no hay endpoint individual GET; el detalle usa la fila completa del listado. La API crea cuentas pendientes y no implementa la entrega de correo ni el proceso de activación. El frontend informa el estado y no simula un envío de invitación en modo API.
- TOTP: el frontend captura el código cuando el login devuelve `OTP_REQUIRED` o `OTP_INVALID`. No existe un endpoint de configuración o enrolamiento de MFA; se gestiona fuera de esta consola.
- Soporte: la búsqueda de la API admite asunto, correo o número. La asignación ofrece el listado de staff a administradores. Para soporte, que no puede listar staff, ofrece la asignación actual, la cuenta propia y desasignar.
- Notificaciones: la API guarda respuestas, pero el envío de correos y push está marcado como integración futura. La confirmación de la interfaz indica que la respuesta se guardó.
- Contenido: la publicación depende de `audio_available`; si la API devuelve `TTS_PENDING`, se conserva el error del servicio. No se genera audio desde el frontend.
- Cuidadoras: la API no devuelve las notas internas existentes en el listado. El formulario permite agregar/reemplazar una nota y omite el campo si se deja vacío, evitando borrar una nota no visible. La verificación de certificaciones pertenece a la API.
- Legales: no existe GET para leer el texto completo ni editar un borrador existente. Se muestran metadatos, se crean versiones y se publican. La publicación requiere que el usuario confirme que revisó su fuente documental.
- No hay endpoints para cobros, transacciones comerciales, exportación masiva o métricas personalizadas. El CSV exporta el resumen mostrado en pantalla.
- El seed de métricas de la API tiene una fecha fija en agosto de 2026. Si se usa mucho después, algunos períodos pueden carecer de registros. El frontend muestra los valores/fechas recibidos y no los rellena con datos ficticios.

## Demostración

Es una opción explícita de la pantalla de acceso. No se utiliza ante errores de red ni reemplaza respuestas vacías de la API. Los ejemplos de analítica se basan en el wireframe y se identifican como datos de demostración al 28 de agosto de 2026. Los listados operativos contienen personas y solicitudes de ejemplo. Los cambios persisten en `sessionStorage` de la pestaña y no se envían a ningún servicio.

La simulación permite recorrer la interfaz y probar cambios locales; no es un backend ni sustituye la validación de las reglas de negocio en el servicio real.

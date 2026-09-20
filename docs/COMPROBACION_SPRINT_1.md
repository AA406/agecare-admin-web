# Comprobación del Sprint 1

Fecha: 17 de septiembre de 2026. Base revisada: commit `8b9dfdf`, con la corrección local de foco y sus pruebas de regresión añadidas durante esta comprobación.

La comprobación cubre el frontend y su integración con la API local existente. No se modificó el código, la configuración ni el esquema del backend. Se utilizaron las cuentas y los datos de ejemplo que ya estaban en PostgreSQL.

## Resultado

El guardado de staff funciona con la API y persiste al recargar. Los permisos ensayados funcionan. Se detectó y corrigió la pérdida de foco al cerrar la edición de staff. Permanecen evidencias de gestión y la revisión de los criterios por el equipo pendientes de confirmación.

| Comprobación                            | Resultado y alcance                                                                                                                                                                                                                       |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquitectura, TypeScript y build        | Aprobados el 17 de septiembre.                                                                                                                                                                                                            |
| Pruebas unitarias y de componentes      | 38/38 aprobadas el 17 de septiembre.                                                                                                                                                                                                      |
| Suite de navegador                      | Primera ejecución: 11/12. El caso de analista falló al cargar `App.tsx` con `net::ERR_NO_BUFFER_SPACE`, antes de comprobar permisos. Repetido aisladamente, aprobó sin cambios de código. Los 12 casos aprobaron entre ambas ejecuciones. |
| Accesibilidad automática                | Axe sin infracciones en las pantallas y el formulario cubiertos por la suite. También pasó en el formulario de edición de staff conectado a la API.                                                                                       |
| Integración real                        | 8 casos aprobados: login con teclado, staff, validación, actualización persistente, cancelación y permisos de soporte, analista y editor. Administración fue la cuenta del recorrido principal.                                           |
| Devolución del foco                     | Defecto corregido. Dos regresiones de navegador aprobadas cubren Cancelar, Escape y Guardar. Repetición con API: Cancelar devuelve el foco al botón del integrante y Tab continúa en su fila.                                             |
| Comprobaciones después de la corrección | Arquitectura, tipos, build y 38 pruebas unitarias aprobadas. Los cinco casos afectados de staff se repitieron con API real y aprobaron, incluida la restauración de datos.                                                                |
| Restauración de datos                   | Se restauró el nombre original del analista de ejemplo. API y consulta directa a PostgreSQL confirmaron nombre, rol y estado originales. No se crearon ni eliminaron cuentas.                                                             |

Las operaciones de acceso y edición generan registros de auditoría y actualizan fechas de acceso. Esos registros se conservan; la restauración se refiere a los campos de staff editados durante la prueba.

## Casos de integración ejecutados

Los sufijos `.1`, `.2` y `.3` indican el número del criterio de aceptación dentro del ítem del backlog.

| Caso y criterios                        | Datos y pasos                                                                                                                               | Resultado esperado y observado                                                                                                                             |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1-API-01 · PB-09.1, PB-06.1            | Cuenta de ejemplo de administración. Alcanzar correo, contraseña y acceso con Tab; escribir y activar con Enter.                            | Iniciar sesión con la API, sin demo. Aprobado.                                                                                                             |
| S1-API-02 · PB-08.1/3, PB-10.1, PB-06.1 | Navegar con teclado a Equipo y accesos; abrir el detalle del analista de ejemplo y su edición.                                              | Listado y detalle visibles, campos cargados desde la API. Aprobado.                                                                                        |
| S1-API-03 · PB-10.2, PB-06.1/2          | Introducir `A` como nombre y activar Guardar con teclado.                                                                                   | Rechazar longitud insuficiente, mantener el formulario y no enviar PATCH. Aprobado.                                                                        |
| S1-API-04 · PB-08.3, PB-10.3, PB-06.1   | Cambiar temporalmente solo el nombre, guardar con teclado, observar confirmación, recargar y realizar una nueva consulta.                   | PATCH 200, confirmación visible y nuevo nombre recibido por GET después de recargar. Rol y estado conservados. Aprobado. Foco visible de 3 px en el campo. |
| S1-API-05 · PB-06.1/3                   | Abrir edición con teclado, ejecutar axe, escribir otro nombre y cancelar.                                                                   | Sin infracciones automáticas y sin persistir el cambio cancelado. Aprobado para esos controles; la devolución de foco se evalúa separadamente abajo.       |
| S1-ROLE-support · PB-09.1/2/3           | Acceder con soporte, comprobar menú, abrir `/equipo`, solicitar listado de staff directamente, revisar acción Nuevo ticket y cerrar sesión. | Menú permitido, ruta restringida, API 403 sin listado, creación de ticket visible y cierre de sesión. Aprobado.                                            |
| S1-ROLE-analyst · PB-09.1/2/3           | Repetir con analista.                                                                                                                       | Menú de consulta, ruta restringida, API 403 sin listado, Nuevo ticket oculto y cierre de sesión. Aprobado.                                                 |
| S1-ROLE-editor · PB-09.1/2/3            | Acceder con editor, comprobar menú, abrir `/equipo`, solicitar listado de staff y cerrar sesión.                                            | Menú de contenido/marketplace, ruta restringida, API 403 sin listado y cierre de sesión. Aprobado.                                                         |
| S1-A11Y-FOCUS · PB-06.1                 | Con teclado: Equipo → detalle del analista → Editar integrante → Cancelar → Tab. No guardar cambios.                                        | Falló antes de la corrección. Después aprobó: foco en el botón del integrante y siguiente Tab en Ver detalle de esa misma fila.                            |

La comprobación de permisos usa expectativas explícitas de menú, independientes de la matriz importada por el frontend. No se interceptaron respuestas HTTP en estos ocho casos de integración.

## Defecto corregido y verificado

**S1-A11Y-FOCUS: pérdida de foco al cancelar edición de staff.**

Antes de la corrección, pasar del detalle a edición desmontaba el botón que abrió el nuevo diálogo. Al cerrar la edición el foco quedaba en `BODY` y el siguiente Tab volvía al inicio de la página. La comprobación reprodujo ese comportamiento antes de modificar el frontend.

Corrección en `src/features/staff/Page.tsx`: conservar el botón del listado que inició el recorrido durante la transición detalle/edición y devolverle el foco después de cerrar. Si la fila ya no existe, usar el botón Agregar integrante como destino estable.

Pruebas mantenidas en `e2e/staff-focus.spec.ts`: dos recorridos con Tab y Enter reales, sin forzar el foco desde el test. Verifican Cancelar y Escape desde el botón de nombre, y Guardar desde Ver detalle, devolviendo el foco al activador de la fila actualizada. Ambas aprobaron. La prueba adicional con API confirmó la devolución al nombre y la continuidad en la misma fila. El guardado persistente con API se volvió a comprobar y los valores de prueba se restauraron.

## Estado frente a los ítems del Sprint 1

| Ítem  | Evidencia y pendiente                                                                                                                                                                                                                                                                                                               |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PB-01 | Alcance y contratos documentados. Confirmar acuerdos y registro de decisiones del equipo.                                                                                                                                                                                                                                           |
| PB-02 | Backlog y prioridades disponibles. Confirmar revisión con Product Owner y registro de riesgos, respuestas y responsables.                                                                                                                                                                                                           |
| PB-03 | Cronograma disponible. Confirmar responsabilidades, eventos y Definición de Terminado compartida.                                                                                                                                                                                                                                   |
| PB-04 | Navegación implementada y recorridos aprobados. Confirmar revisión del prototipo con usuarios o Product Owner.                                                                                                                                                                                                                      |
| PB-05 | Componentes reutilizables y estados comprobados por suites de formulario y navegador.                                                                                                                                                                                                                                               |
| PB-06 | Etiquetas, foco visible, recorrido de edición por teclado y axe comprobados. S1-A11Y-FOCUS corregido y verificado con Cancelar, Escape y Guardar. La evidencia no equivale a una evaluación completa con lector de pantalla.                                                                                                        |
| PB-07 | Instrucciones, entornos, tipos y build comprobados.                                                                                                                                                                                                                                                                                 |
| PB-08 | Consulta y actualización reales verificadas. Carga, vacío y errores cubiertos por las suites existentes.                                                                                                                                                                                                                            |
| PB-09 | Sesión y permisos del frontend cubiertos por suites. API real probada con admin, support, analyst y editor. Moderator y TOTP real no se probaron en este entorno; no hay cuenta de ejemplo de moderador ni MFA habilitado. La expiración/revocación y TOTP conservan evidencia de pruebas controladas, no una nueva ejecución real. |
| PB-10 | Listado, detalle, validación, confirmación y persistencia de edición verificados con API antes y después de la corrección de foco.                                                                                                                                                                                                  |
| PB-17 | Casos automatizados existentes y casos de integración trazados aquí. Completar la trazabilidad de los demás criterios y la revisión del equipo; no corresponde «Por iniciar».                                                                                                                                                       |

No se afirma aceptación del Product Owner ni cierre de los acuerdos de gestión. El estado del cronograma y del backlog no fue modificado.

## Evidencia local y reproducción

La evidencia detallada permanece dentro de `.local/sprint1/`, excluida de Git. Este informe sí puede compartirse con el repositorio.

- `e2e/result.json` y `e2e/report/index.html`: primera ejecución, incluido el fallo de recursos.
- `e2e/recheck/result.json` y `e2e/recheck/report/index.html`: repetición aprobada del caso de analista.
- `api/result.json`: casos de integración, respuestas HTTP y restauración, sin tokens ni contraseñas.
- `api/staff-persisted.png`: listado tras guardar y recargar.
- `api/focus-result.json`: repetición aprobada de la comprobación de foco después de la corrección. `api/result.json` conserva la observación original de foco en BODY.
- `staff-recheck/result.json`: cinco casos de staff repetidos con API después de la corrección, con restauración confirmada.
- `e2e/focus-regression/result.json` y `e2e/focus-regression/report/index.html`: dos nuevas regresiones aprobadas.
- `verify-api.mjs` y `check-focus.mjs`: recorridos locales utilizados.

Para reproducir manualmente la prueba de persistencia, iniciar el frontend con demo deshabilitada y la API de pruebas conectada a PostgreSQL. Usar una cuenta de administración de prueba y un integrante de prueba. Anotar sus valores originales, editar solo su nombre, guardar, comprobar la confirmación y recargar. Restaurar el nombre y verificarlo nuevamente. No ejecutar una carga de datos sobre una base que se desea conservar.

Las cuentas y contraseñas usadas pertenecen al seed de desarrollo ya suministrado con la API; no son credenciales de producción. Para repetir las pruebas en otro entorno se necesitan sus cuentas autorizadas.

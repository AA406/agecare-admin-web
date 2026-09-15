# Revisión de seguridad y calidad del frontend

Fecha: 13 de septiembre de 2026. Alcance: `agecare-admin-web`.

La revisión inicial encontró dos defectos de sesión. Ambos fueron corregidos durante la reorganización del frontend y cuentan con pruebas de regresión. Permanecen controles que requieren coordinación con el backend y el alojamiento. No se acredita cumplimiento ISO ni conformidad completa con OWASP ASVS.

La API no se inició ni se modificó. Las comprobaciones de autenticación usaron respuestas simuladas y cuentas ficticias. La evaluación inicial fue de diagnóstico; la actualización posterior sí corrigió el frontend, separó responsabilidades y amplió sus pruebas. No se agregaron dependencias ni se modificó la API.

## Defectos detectados y corregidos

Los siguientes escenarios y números de línea describen la versión anterior a la reorganización. El estado actual se valida en `src/test/auth.test.tsx` y `src/test/client.test.ts`.

### F-01. Una respuesta tardía puede restaurar la sesión local después del logout

Prioridad: alta. Responsable: frontend. Estado: corregido y verificado.

Ubicación: `src/auth/AuthProvider.tsx`, especialmente la línea 55.

El login guarda la sesión y después solicita el perfil. Si el usuario cierra sesión mientras esa consulta sigue pendiente, el logout limpia la sesión, pero la respuesta tardía del perfil vuelve a escribir el resultado original del login.

Reproducción controlada:

1. Responder correctamente al login y retrasar `/auth/me`.
2. Cerrar sesión y comprobar que el almacenamiento quedó vacío.
3. Entregar la respuesta pendiente de `/auth/me`.
4. La sesión reaparece cuando debería seguir vacía.

El efecto demostrado es la restauración de la sesión del cliente. La aceptación de los tokens y el acceso real a datos dependen del servidor; no se probó una evasión de la autorización de la API.

Corrección aplicada: invalidar operaciones pendientes al cerrar o cambiar de sesión y rechazar respuestas pertenecientes a una operación anterior. Coordinar la validación inicial del perfil con el estado de acceso de la interfaz.

### F-02. El login puede sobrescribir los tokens recién renovados

Prioridad: media. Responsable: frontend. Estado: corregido y verificado.

Ubicación: `src/auth/AuthProvider.tsx`, líneas 54 y 55.

Si `/auth/me` devuelve un 401 durante el login y el cliente renueva los tokens, la posterior llamada a `setSession({ ...result, admin })` conserva los tokens del resultado inicial, que ya son antiguos.

La prueba obtiene `old-refresh` donde debe conservarse `new-refresh`. Esto puede causar expiraciones y reutilización de un refresh invalidado. La especificación del proyecto exige rotación estricta; la respuesta efectiva del backend a este escenario no se verificó.

Corrección aplicada: aplicar el perfil a la sesión vigente de la misma operación, preservando los tokens rotados, y cubrir conjuntamente los cambios de identidad y el logout.

## Riesgos y controles pendientes

- **Tokens accesibles a JavaScript:** `src/api/session.ts` guarda ambos tokens en `sessionStorage`. Una eventual XSS podría leerlos; esta revisión no demostró una XSS. La menor persistencia respecto a `localStorage` no aísla los datos de los scripts. Una estrategia con cookies `HttpOnly`, `Secure` y `SameSite` exige coordinación con el backend, incluyendo protección CSRF. Referencia: [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html).
- **Demostración en producción — corregido:** `src/api/config.ts` exige habilitación explícita para producción. Se verificó que el build por defecto oculta el acceso a la demo y rechaza una sesión demo guardada. La demostración sigue disponible en desarrollo con datos ficticios.
- **Protecciones del alojamiento:** el README menciona HTTPS y encabezados, pero no hay una configuración de despliegue verificable en esta carpeta que los garantice. Queda verificar HTTPS, CSP, protección contra inclusión en marcos, `X-Content-Type-Options`, política de referencia y caché apropiada para respuestas sensibles. No se inspeccionó un entorno de producción. Referencia: [OWASP HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html).
- **Inactividad:** no se encontró un bloqueo por inactividad en la interfaz. La expiración y renovación se atienden al recibir respuestas del servicio. Debe acordarse una política para equipos compartidos, implementar su experiencia en el frontend y verificar el límite efectivo en el servidor. Esto no se presenta como una infracción de una cláusula ISO concreta.
- **Automatización:** hay scripts de tipos, formato y pruebas, pero no se encontró un flujo de integración continua en esta carpeta que los ejecute obligatoriamente. La consulta de vulnerabilidades debe repetirse durante el mantenimiento.

## Prácticas presentes

- Permisos centralizados en `src/lib/permissions.ts`, con protección de rutas y navegación en `src/components/Layout.tsx`. Son controles de interfaz: la autorización efectiva corresponde a la API.
- Contraseñas enviadas para autenticación sin guardarlas en el almacenamiento de sesión. Campo TOTP cuando lo solicita el servicio. El frontend no verifica ni impone por sí solo la política real de MFA.
- Cliente HTTP centralizado, Bearer, renovación coordinada ante 401 concurrentes y tratamiento diferenciado de errores. Los defectos F-01 y F-02 afectan la coordinación del proveedor de sesión con ese cliente.
- Ausencia de fallback automático a la demostración cuando falla la API.
- Contenido renderizado como texto de React: no se encontraron usos de `dangerouslySetInnerHTML`, `innerHTML`, `eval` ni `new Function` en `src`. Esta búsqueda no demuestra ausencia total de XSS.
- Enlaces de marketplace y moderación restringidos a prefijos HTTPS y abiertos con `noopener noreferrer`. Esto no garantiza que el destino sea confiable.
- Validaciones de formularios, confirmaciones de operaciones delicadas y tratamiento de conflictos. El servidor debe validar nuevamente los datos.
- Exportación CSV con escape de comillas y neutralización de varios prefijos de fórmula. No se evaluaron exhaustivamente todas las aplicaciones de hoja de cálculo.
- TypeScript estricto, componentes reutilizables, separación de responsabilidades y dependencias registradas en un lockfile.
- Pruebas funcionales y de accesibilidad documentadas. La accesibilidad automatizada aporta evidencia parcial y requiere revisión manual complementaria.

## Evidencia inicial y actualización

Después de las correcciones: **38 pruebas unitarias y de componentes aprobadas**, **12 recorridos de navegador aprobados**, TypeScript y build correctos, y comprobación de dependencias entre módulos aprobada. Se verificó además el build de producción con la demo deshabilitada y sin errores JavaScript. Las entradas siguientes conservan la evidencia histórica del diagnóstico previo.

- Suite habitual de Vitest: **23 de 23 pruebas aprobadas**, ejecutada nuevamente el 13 de septiembre de 2026.
- Diagnóstico adicional: **2 de 2 pruebas fallidas**, confirmando F-01 y F-02. Están en `.local/security-audit/auth.probe.tsx` con configuración propia; no forman parte de la suite habitual.
- `pnpm audit --json`: **0 vulnerabilidades conocidas reportadas**, incluyendo dependencias de desarrollo; el registro informó 207 dependencias. Este resultado no descarta defectos de aplicación, paquetes maliciosos o vulnerabilidades desconocidas.
- Los 12 recorridos de navegador constan como aprobados en la validación anterior. Posteriormente se repitieron tras la reorganización: los 12 aprobaron. No sustituyen los escenarios adicionales de sesión.
- En la revisión del 13 de septiembre no se realizaron pruebas contra la API real, pruebas de penetración, verificación del alojamiento, análisis exhaustivo de secretos ni auditoría organizacional. El 15 de septiembre se comprobó adicionalmente la conexión funcional con la API y PostgreSQL locales, con los datos de ejemplo; el alcance y las limitaciones se detallan en [Validación](VALIDACION.md).

Para repetir las comprobaciones, con Node y pnpm disponibles:

```powershell
pnpm exec vitest run --config .local/security-audit/vitest.config.ts
pnpm test
pnpm audit --json
```

Los diagnósticos están bajo `.local`, ignorada por Git. Sus casos de regresión ya se incorporaron a `src/test`, con escenarios adicionales de logout inmediato y respuestas obsoletas tras cambiar de cuenta.

## Relación con ISO y OWASP

**ISO/IEC 27001:2022** establece requisitos para un sistema de gestión de seguridad de la información de una organización, incluyendo riesgos, personas, procesos y tecnología. Revisar el frontend aporta evidencia técnica limitada; no permite declarar conformidad de todo ese sistema. Fuente: [ISO/IEC 27001](https://www.iso.org/standard/27001).

**ISO/IEC 25010:2023** proporciona un modelo para especificar, medir y evaluar la calidad del producto. La estructura, el tipado y las pruebas aportan evidencia útil, pero falta definir criterios medibles, alcance y trazabilidad de una evaluación conforme al modelo. Fuente: [ISO/IEC 25010](https://www.iso.org/standard/78176.html).

**OWASP ASVS 5.0.0** ofrece requisitos verificables de seguridad de aplicaciones. Puede organizarse una matriz con requisito aplicable, responsable, implementación, prueba y resultado. Esta revisión no evaluó todos los requisitos ni acredita un nivel ASVS. Fuente: [OWASP ASVS](https://owasp.github.io/www-project-application-security-verification-standard/).

Para el trabajo académico puede describirse una implementación con controles de acceso en la interfaz, validación, manejo de errores y pruebas, acompañada de brechas documentadas. No corresponde describirla como certificada ISO ni como completamente validada en seguridad.

## Responsabilidades

El frontend ya corrigió F-01 y F-02, incorporó pruebas de regresión, hizo explícita la habilitación de demo para producción y separó la validación de datos de las pantallas. La organización se documenta en [Arquitectura](ARQUITECTURA.md).

La autorización de cada petición, validación de tokens, MFA efectivo, límites de intentos, almacenamiento de contraseñas, revocación, integridad de auditoría y protección de datos persistidos requieren verificación del equipo de backend e infraestructura. Las pantallas de auditoría o legales no demuestran por sí solas que esos controles estén implementados o que exista cumplimiento normativo.

# Organización del frontend

## Responsabilidades

```text
src/
  features/
    support/          Página, detalle, búsqueda, formularios y operaciones de tickets
    content/          Pantalla, validación y operaciones de contenido
    marketplace/      Perfiles, documentos, reseñas, ranking de fidelización y artículos
    games/            Catálogo de juegos y apps: alta, edición y activación
    billing/          Suscripciones y cobros: resumen, cancelación, extensión, reintento y reembolso
    staff/            Administración de equipo y actualización del perfil propio
    moderation/       Revisión y decisiones de moderación
    operations/       Estado de servicios y reglas de incidentes
    settings/         Parámetros y formularios construidos desde su esquema
    legal/            Documentos y reglas de creación de versiones
    audit/            Consulta de auditoría
    commercial/       Indicadores comerciales
    users-analytics/  Analítica de usuarios
    feature-usage/    Adopción de funcionalidades
  components/
    ui/               Componentes compartidos, cada uno en su archivo
    Collection.tsx    Listados con filtros y paginación
    Layout.tsx        Navegación y estructura de la consola
  api/
    client.ts         Transporte HTTP, renovación y descarte de respuestas obsoletas
    session.ts        Almacenamiento y versión de la sesión
    errors.ts         Errores del servicio
    config.ts         Configuración pública y habilitación de la demo
    types.ts          Contratos de respuesta compartidos
  auth/               Coordinación de autenticación y pantalla de acceso
  lib/                Permisos, consultas, lectura de formularios y formato
  mocks/              Datos y operaciones simuladas de demostración
  styles/             Estilos por responsabilidad, con orden de cascada explícito
  test/               Pruebas mantenidas del frontend
```

Cada funcionalidad tiene `Page.tsx`. Agrega `api.ts`, `forms.ts`, hooks o componentes propios cuando necesita separar esas responsabilidades. No es obligatorio crear todos esos archivos para una página que solo consulta información.

Los archivos `api.ts` dentro de las funcionalidades son **clientes HTTP del frontend**. No implementan ni modifican el servidor FastAPI.

## Reglas para mantener el código

1. Las páginas componen la interfaz. Las operaciones y transformaciones de datos se mantienen fuera del JSX, en el módulo correspondiente.
2. Los módulos de funcionalidades no importan implementaciones internas de otros módulos. Lo realmente compartido se ubica en `components`, `lib` o los contratos de `api`.
3. Los componentes compartidos y el cliente HTTP no dependen de pantallas concretas. Los mocks usan las primitivas de sesión y error, evitando un ciclo con el cliente HTTP.
4. Los formularios genéricos reciben valores sin asumir su tipo. Antes de enviarlos, las funciones del módulo construyen entradas con campos permitidos y tipos concretos. La configuración conserva valores dinámicos porque su esquema llega del servicio.
5. Los cambios invalidan las consultas del módulo afectado y la auditoría. La actualización general de la barra superior conserva la actualización global deliberada.
6. Los cambios de sesión invalidan operaciones anteriores. Renovar tokens o actualizar el perfil de la misma sesión no crea una identidad nueva. Las respuestas antiguas no deben restaurar una sesión cerrada ni reenviar operaciones con credenciales de otra cuenta.
7. Los estilos compartidos mantienen sus nombres de clase y orden de cascada para preservar la presentación. `styles.css` contiene únicamente los imports; `styles/responsive.css` centraliza las reglas que afectan varios módulos.

## Comprobaciones

```powershell
pnpm check
pnpm test:e2e
pnpm format:check
pnpm audit
```

`check` valida las dependencias entre módulos, ejecuta las pruebas unitarias y compila el proyecto con TypeScript estricto. `test:e2e` comprueba recorridos y accesibilidad en navegador. El verificador de arquitectura examina importaciones relativas literales; no sustituye una revisión de diseño ni un analizador completo de dependencias.

Las copias de trabajo y diagnósticos de `.local` están excluidos de Git y de la suite habitual, para no duplicar pruebas ni publicar código auxiliar.

## Límites que permanecen

La separación de archivos facilita mantenimiento y pruebas, pero no acredita cumplimiento ISO. La sesión sigue usando `sessionStorage`, conforme al contrato Bearer actual; una estrategia de cookies HttpOnly necesita coordinación con el backend. HTTPS, encabezados, expiración efectiva, MFA y autorización real requieren validación en el entorno de integración.

La demostración se habilita por defecto en desarrollo. En producción está deshabilitada salvo `VITE_ENABLE_DEMO=true` explícito durante el build; esa opción se reserva para presentaciones con datos ficticios.

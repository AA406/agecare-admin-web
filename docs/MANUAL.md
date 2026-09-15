# Uso de la consola AgeCare

## Acceso

Ingresa tu correo de trabajo y contraseña. Si la cuenta tiene segundo factor, la consola solicita el código de seis dígitos de tu aplicación de autenticación. Un error de credenciales se muestra junto al formulario. No hay recuperación de contraseña ni activación de MFA en esta versión porque la API no ofrece esos flujos.

Puedes explorar sin API mediante «Entrar a la demostración». El indicador superior distingue esa sesión y todos los cambios quedan en la pestaña. Al cerrar la pestaña se eliminan los datos locales. Para usar cuentas reales, cierra sesión y vuelve a ingresar con las credenciales de la API.

## Navegación

El menú se adapta a tu rol y resalta el módulo actual. En móviles se abre con el botón de menú. El botón superior de actualización vuelve a consultar los datos. El avatar abre tu perfil; el botón junto a tu cuenta en el menú cierra la sesión. La ayuda del menú describe los flujos principales.

| Rol           | Accesos principales                                 |
| ------------- | --------------------------------------------------- |
| Administrador | Todos los módulos y cambios habilitados             |
| Analista      | Indicadores, operación y soporte en modo consulta   |
| Soporte       | Indicadores; gestión de incidentes y tickets        |
| Editor        | Contenido y marketplace                             |
| Moderador     | Revisión del marketplace y decisiones de moderación |

## Indicadores

**Uso comercial:** selecciona un período para las altas, bajas y el resumen. Planes y embudo muestran sus propias fechas de fotografía. El botón de exportación descarga las cifras del resumen en CSV. La gráfica ofrece «Ver datos» para consultar la información sin depender de los colores.

**Estado operativo:** consulta el estado actual, la disponibilidad y latencias recibidas de la API. El estado se actualiza cada minuto mientras la página está abierta. El formulario de incidentes permite registrar una degradación/interrupción y luego documentar su resolución. Solo los mantenimientos admiten fecha futura; para resolver o completar se necesita una resolución.

**Usuarios y soporte:** compara perfiles, sesiones, retención, actividad semanal y atención a los usuarios. Las métricas de soporte muestran explícitamente las ventanas aplicables.

**Uso por funcionalidad:** cambia entre 7, 30 o 90 días. El mapa distingue «No aplica» de 0 %. El umbral permite revisar funciones con baja adopción; SOS se identifica como uso bajo esperado.

## Tickets

Busca por asunto, número o correo y filtra por estado/prioridad. Abre un ticket para ver la solicitud y su conversación. «Editar estado y asignación» permite cambiar prioridad, categoría, agente y los estados que admite la API. Las notas internas solo corresponden al equipo; desmarca la casilla para guardar una respuesta al usuario. Un ticket cerrado no admite más respuestas.

«Nuevo ticket» permite registrar una solicitud de consola. Si el servicio no encuentra el correo, verifica el dato y habilita la creación sin vincular si corresponde. Las confirmaciones indican que la información fue guardada; la entrega de notificaciones depende del backend.

## Contenido y marketplace

**Contenido:** crea un borrador, revisa su texto y etiquetas, configura opcionalmente una fecha de publicación y consulta la vista previa. Solo se puede publicar cuando el audio está listo. Un contenido publicado debe retirarse antes de poder eliminarse.

**Cuidadoras:** consulta zona, especialidades, idiomas, certificaciones y valoración. El backend decide si las certificaciones permiten aprobar el perfil. Para suspender debes indicar un motivo. Dejar vacía la nota interna conserva la nota que pueda existir en el servicio.

**Artículos:** registra o edita nombre, proveedor, categoría, precio referencial y enlace HTTPS. El catálogo es una vitrina: no procesa ventas ni pagos.

**Moderación:** abre un elemento para revisar contenido y contexto. Aprueba o rechaza, indicando el motivo. «Otros» exige una nota. Las decisiones se registran y el listado puede filtrarse por pendientes, aprobados o rechazados.

## Equipo y sistema

**Equipo:** consulta el detalle, modifica nombre, rol o estado, o crea integrantes pendientes de activación. No puedes desactivar tu propia cuenta y la API protege al último administrador activo. La activación de cuentas y la entrega de invitaciones deben resolverse con el equipo del backend.

**Configuración:** cada formulario sigue el tipo de los parámetros y envía su versión. Describe el motivo antes de guardar. Si aparece un conflicto de versión, cancela, actualiza la información y abre nuevamente el parámetro.

**Legales:** crea una nueva versión con texto, resumen de cambios y vigencia. Un cambio de versión mayor exige 15 días de aviso. Revisa el documento fuente completo antes de publicar. La API actual permite consultar metadatos, pero no descargar el texto de versiones existentes.

**Auditoría:** filtra el registro por acción o rango de hasta 90 días. «Ver cambios» compara los valores anteriores y posteriores disponibles. El módulo es de consulta.

## Errores y accesibilidad

Los errores de formularios mantienen lo ingresado y muestran el mensaje del servicio. Si hay una referencia de solicitud, puedes entregarla al equipo responsable de la API. Las consultas tienen una opción de reintento. Una sesión revocada devuelve a la pantalla de acceso.

Puedes navegar con Tab y Shift+Tab. El foco es visible, los campos tienen etiquetas y los modales retienen el foco mediante el diálogo nativo. Escape cierra un modal si no hay un guardado en curso. Los estados combinan iconos y texto; las gráficas tienen resumen y tabla. En pantallas pequeñas, las tablas se desplazan horizontalmente dentro de su contenedor.

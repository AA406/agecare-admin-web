import { ago } from './utils'
import { roles } from './constants'
import { caregiverFile, seedIntegrations } from './integrations'
// v2: agrega juegos, pagos y fidelización; un almacén v1 guardado no tiene esas colecciones.
export const STORE_KEY = 'agecare.demo.v2'
export type Row = Record<string, unknown>
export type Store = Record<string, Row[]>
export function seedStore(): Store {
  return {
    ...seedIntegrations(),
    '/users': [
      'María González',
      'Diego Fuentes',
      'Carolina Rojas',
      'Ana Martínez',
      'Pablo Soto',
    ].map((name, i) => ({
      id: `demo-staff-${i}`,
      full_name: name,
      email: ['admin', 'analista', 'soporte', 'editora', 'moderador'][i] + '@wellq.co.uk',
      role: ['admin', 'analyst', 'support', 'editor', 'moderator'][i],
      is_active: true,
      mfa_enabled: i === 0,
      last_login_at: ago(i),
      created_at: ago(80 + i),
    })),
    '/support/tickets': Array.from({ length: 32 }, (_, i) => ({
      id: `demo-ticket-${i}`,
      number: 1048 - i,
      subject: [
        'No puedo vincular el wearable',
        'Actualizar el correo de mi cuenta',
        'Consulta sobre el plan Dorado',
        'Las notificaciones llegan con retraso',
        'Ayuda para registrar medicamentos',
        'Recuperar acceso a la aplicación',
      ][i % 6],
      description:
        'Necesito ayuda con esta solicitud. Desde ayer no puedo completar la operación en la aplicación. Ya intenté cerrar sesión e ingresar nuevamente.',
      requester: {
        user_id: `demo-user-${i}`,
        name: [
          'Elena Vargas',
          'Carlos Muñoz',
          'Isabel Torres',
          'Jorge Silva',
          'Rosa Díaz',
          'Francisca León',
        ][i % 6],
        email: `usuario${i + 1}@example.com`,
        role: roles[i % 4],
      },
      category: [
        'wearable_sync',
        'account_access',
        'billing_plans',
        'alerts_push',
        'medications',
        'account_access',
      ][i % 6],
      priority: ['high', 'medium', 'low', 'critical'][i % 4],
      status: ['open', 'in_progress', 'waiting_user', 'resolved', 'closed'][i % 5],
      assigned_to: i % 3 ? { admin_id: 'demo-staff-2', name: 'Carolina Rojas' } : null,
      channel: ['app', 'email', 'console'][i % 3],
      created_at: ago(i / 2),
      updated_at: ago(i / 3),
      first_response_at: i % 5 ? ago(i / 3) : null,
      requester_context: { plan: 'gold', device: 'Android' },
      replies_count: 0,
      csat: null,
    })),
    '/ops/incidents': [
      {
        id: 'demo-incident-1',
        title: 'Latencia elevada en el Asistente IA',
        component_key: 'ai_assistant',
        severity: 'degraded',
        status: 'observing',
        description:
          'Tiempo de generación elevado. Se está evaluando la caché de respuestas frecuentes.',
        resolution: null,
        is_maintenance: false,
        started_at: ago(2),
        resolved_at: null,
        updated_at: ago(0.1),
      },
      {
        id: 'demo-incident-2',
        title: 'Retraso en notificaciones push',
        component_key: 'push',
        severity: 'degraded',
        status: 'resolved',
        description: 'La cola de notificaciones presentó una demora de 23 minutos.',
        resolution: 'Se amplió la capacidad y se normalizó la cola.',
        is_maintenance: false,
        started_at: ago(9),
        resolved_at: ago(8.9),
        updated_at: ago(8.9),
      },
      {
        id: 'demo-incident-3',
        title: 'Mantenimiento de base de datos',
        component_key: 'database',
        severity: 'degraded',
        status: 'completed',
        description: 'Actualización programada del servicio.',
        resolution: 'Actualización completada sin interrupción.',
        is_maintenance: true,
        started_at: ago(21),
        resolved_at: ago(20.9),
        updated_at: ago(20.9),
      },
    ],
    '/content/items': [
      'Una caminata para compartir',
      'El jardín de los recuerdos',
      'Reír también es cuidarse',
      'Actividades para una tarde en familia',
      'Música que nos conecta',
    ].map((title, i) => ({
      id: `demo-content-${i}`,
      type: i === 2 ? 'joke' : 'news',
      title,
      body: 'Compartir pequeños momentos ayuda a mantener el vínculo familiar. Una conversación, una canción conocida o una actividad tranquila pueden convertirse en un buen recuerdo para todos.',
      audio_available: i !== 4,
      tags: ['bienestar', 'familia'],
      status: i < 3 ? 'published' : 'draft',
      publish_at: null,
      published_at: i < 3 ? ago(i + 1) : null,
      created_by_name: 'Ana Martínez',
      updated_at: ago(i),
    })),
    '/marketplace/caregivers': [
      'Valentina Pérez',
      'Camila Araya',
      'Daniela López',
      'Josefina Reyes',
    ].map((name, i) => ({
      caregiver_id: `demo-caregiver-${i}`,
      name,
      zone: ['Providencia', 'Ñuñoa', 'Santiago', 'La Reina'][i],
      specialties: ['Acompañamiento', 'Cuidado de personas mayores'],
      languages: ['Español'],
      certifications_count: 3,
      // Coincide con las reseñas sembradas en `seedIntegrations`.
      rating_avg: [null, 4, 4.5, 4.3][i],
      reviews_count: i,
      status: i ? 'approved' : 'pending',
      submitted_at: ago(i + 1),
      reviewed_by_name: i ? 'Ana Martínez' : null,
      internal_note: null,
      ...caregiverFile(i, i > 0),
    })),
    '/marketplace/products': [
      'Bastón ergonómico',
      'Organizador semanal',
      'Lámpara de lectura',
      'Andador plegable',
    ].map((name, i) => ({
      id: `demo-product-${i}`,
      name,
      category: ['Movilidad', 'Organización', 'Hogar', 'Movilidad'][i],
      vendor: 'Proveedor de demostración',
      price_clp: [19990, 8990, 24990, 69990][i],
      external_url: 'https://example.com',
      image_url: null,
      status: i === 3 ? 'draft' : 'published',
      updated_at: ago(i),
    })),
    '/moderation/queue': ['Reseña de atención', 'Fotografía compartida', 'Perfil de cuidadora'].map(
      (title, i) => ({
        id: `demo-moderation-${i}`,
        type: ['review', 'photo', 'caregiver_profile'][i],
        content: { title, text: 'Contenido de ejemplo pendiente de revisión por el equipo.' },
        author: { name: ['Carlos Muñoz', 'Isabel Torres', 'Valentina Pérez'][i] },
        reported_by: { name: 'Usuario de demostración' },
        report_reason:
          i === 1
            ? 'Posible exposición de información personal.'
            : 'Revisión de contenido pendiente.',
        status: 'pending',
        decided_by_name: null,
        decided_at: null,
        created_at: ago(i + 1),
      }),
    ),
    '/settings': [
      {
        key: 'feature_flags',
        value: { marketplace_enabled: true, music_director_enabled: true },
        schema: {
          type: 'object',
          properties: {
            marketplace_enabled: { type: 'boolean' },
            music_director_enabled: { type: 'boolean' },
          },
          required: ['marketplace_enabled', 'music_director_enabled'],
        },
        description: 'Disponibilidad de funcionalidades de la aplicación.',
        updated_by: { name: 'María González' },
        updated_at: ago(2),
        version: 1,
      },
      {
        key: 'ops_thresholds.api_core',
        value: { p95_ms: 500, error_rate: 0.02 },
        schema: {
          type: 'object',
          properties: {
            p95_ms: { type: 'integer', minimum: 50 },
            error_rate: { type: 'number', minimum: 0, maximum: 1 },
          },
          required: ['p95_ms', 'error_rate'],
        },
        description: 'Umbrales de salud del componente API central.',
        updated_by: { name: 'María González' },
        updated_at: ago(5),
        version: 1,
      },
      {
        key: 'churn_definition',
        value: { explicit_cancellation: true, inactivity_days: 60 },
        schema: {
          type: 'object',
          properties: {
            explicit_cancellation: { type: 'boolean' },
            inactivity_days: { type: 'integer', minimum: 15, maximum: 180 },
          },
          required: ['explicit_cancellation', 'inactivity_days'],
        },
        description: 'Definición de bajas para las métricas comerciales.',
        updated_by: null,
        updated_at: ago(5),
        version: 1,
      },
    ],
    '/legal/documents': ['terms', 'privacy'].map((doc_type) => ({
      doc_type,
      current: {
        version_id: `demo-legal-${doc_type}`,
        semver: '1.0',
        published_at: ago(60),
        effective_date: '2026-06-01',
        requires_reacceptance: true,
      },
      drafts: [],
    })),
    '/audit-log': Array.from({ length: 12 }, (_, i) => ({
      id: `demo-audit-${i}`,
      actor: { name: ['María González', 'Carolina Rojas', 'Ana Martínez'][i % 3] },
      action: ['auth.login', 'ticket.update', 'content.publish'][i % 3],
      entity_type: ['admin_user', 'ticket', 'content_item'][i % 3],
      entity_id: `demo-${i}`,
      before: i % 3 ? { status: 'pending' } : null,
      after: i % 3 ? { status: 'published' } : null,
      ip: '127.0.0.1',
      user_agent: 'Demostración local',
      created_at: ago(i / 10),
    })),
    '/replies': [],
    '/legal-versions': [],
  }
}
export function loadStore(): Store {
  try {
    const stored = sessionStorage.getItem(STORE_KEY)
    if (stored) return JSON.parse(stored) as Store
  } catch {
    /* reconstruir datos demo */
  }
  const store = seedStore()
  saveStore(store)
  return store
}
export const saveStore = (store: Store) => sessionStorage.setItem(STORE_KEY, JSON.stringify(store))
export const resetDemo = () => sessionStorage.removeItem(STORE_KEY)

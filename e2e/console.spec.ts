import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import path from 'node:path'
async function demo(page: Page, role = 'admin') {
  await page.goto('/login')
  await page.getByLabel('Rol de demostración').selectOption(role)
  await page.getByRole('button', { name: 'Entrar a la demostración' }).click()
  await expect(page.locator('.app-shell')).toBeVisible()
}
const visit = async (page: Page, name: string, heading = name) => {
  await page.getByRole('navigation').getByRole('link', { name, exact: true }).click()
  await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible()
  await expect(page.getByText('Cargando información…')).toHaveCount(0)
}
test('navega por los catorce módulos sin errores de ejecución y exporta métricas', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await demo(page)
  for (const name of [
    'Uso comercial',
    'Estado operativo',
    'Usuarios y soporte',
    'Uso por funcionalidad',
    'Tickets de soporte',
    'Contenido',
    'Marketplace',
    'Moderación',
    'Juegos y apps',
    'Pagos y suscripciones',
    'Equipo y accesos',
    'Configuración',
    'Legales y privacidad',
    'Auditoría',
  ])
    await visit(page, name)
  await visit(page, 'Uso comercial')
  const before = await page.locator('.kpi-value').nth(1).textContent()
  await page.getByRole('button', { name: 'Hoy', exact: true }).click()
  await expect(page.locator('.kpi-value').nth(1)).not.toHaveText(before!)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar resumen' }).click()
  expect((await download).suggestedFilename()).toContain('comercial-today.csv')
  expect(errors).toEqual([])
})
test('crea y actualiza un ticket, persiste la nota y aplica búsqueda vacía', async ({ page }) => {
  await demo(page)
  await visit(page, 'Tickets de soporte')
  await page.getByRole('button', { name: 'Nuevo ticket' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Asunto').fill('Solicitud de prueba frontend')
  await dialog.getByLabel('Correo del usuario').fill('prueba@example.com')
  await dialog
    .getByLabel('Descripción')
    .fill('Comprobar el seguimiento desde la consola de administración.')
  await dialog.getByRole('button', { name: 'Crear ticket', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await page.getByRole('button', { name: 'Solicitud de prueba frontend', exact: true }).click()
  await page.getByLabel('Agregar una respuesta').fill('Nota interna de seguimiento')
  await page.getByRole('button', { name: 'Guardar respuesta' }).click()
  await expect(page.getByText('Nota interna de seguimiento', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Editar estado y asignación' }).click()
  const edit = page.getByRole('dialog', { name: /Editar ticket/ })
  await edit.getByLabel('Estado', { exact: true }).selectOption('in_progress')
  await edit.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(edit).toHaveCount(0)
  await expect(page.locator('.ticket-heading .badge')).toHaveText('En curso')
  await page.getByRole('button', { name: 'Cerrar ventana', exact: true }).click()
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Solicitud de prueba frontend', exact: true }),
  ).toBeVisible()
  await page.getByRole('searchbox').fill('resultado-inexistente-123')
  await expect(page.getByRole('heading', { name: 'No hay resultados' })).toBeVisible()
})
test('crea, edita y publica contenido; actualiza un artículo del catálogo', async ({ page }) => {
  await demo(page)
  await visit(page, 'Contenido')
  await page.getByRole('button', { name: 'Crear contenido', exact: true }).click()
  let dialog = page.getByRole('dialog')
  await dialog.getByLabel('Título', { exact: false }).fill('Una historia para compartir')
  await dialog
    .getByLabel('Contenido', { exact: false })
    .fill('Esta historia de demostración se prepara y publica desde el frontend.')
  await dialog.getByLabel('Etiquetas').fill('familia, bienestar')
  await dialog.getByRole('button', { name: 'Crear borrador' }).click()
  await expect(dialog).toHaveCount(0)
  await page.getByRole('button', { name: 'Una historia para compartir' }).click()
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(
    page.getByRole('row').filter({ hasText: 'Una historia para compartir' }),
  ).toContainText('Publicado')
  await visit(page, 'Marketplace')
  await page.getByRole('tab', { name: 'Artículos de apoyo' }).click()
  await page
    .getByRole('row')
    .filter({ hasText: 'Bastón ergonómico' })
    .getByRole('button', { name: 'Editar' })
    .click()
  dialog = page.getByRole('dialog')
  await dialog.getByLabel('Precio de referencia').fill('21990')
  await dialog.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Bastón ergonómico' })).toContainText(
    '21.990',
  )
})
test('actualiza staff y configuración; crea una versión legal', async ({ page }) => {
  await demo(page)
  await visit(page, 'Equipo y accesos')
  await page.getByRole('button', { name: 'Diego Fuentes', exact: true }).click()
  await page.getByRole('button', { name: 'Editar integrante' }).click()
  await page.getByLabel('Nombre completo').fill('Diego Fuentes Revisado')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('button', { name: 'Diego Fuentes Revisado' })).toBeVisible()
  await visit(page, 'Configuración')
  await page
    .locator('.card')
    .filter({ has: page.getByRole('heading', { name: 'Umbrales de la API central' }) })
    .getByRole('button', { name: 'Editar parámetro' })
    .click()
  await page.getByLabel('Latencia p95 máxima').fill('600')
  await page.getByLabel('Motivo del cambio').fill('Ajuste de prueba de la interfaz')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page
      .locator('.card')
      .filter({ has: page.getByRole('heading', { name: 'Umbrales de la API central' }) }),
  ).toContainText('600')
  await visit(page, 'Legales y privacidad')
  await page.getByRole('button', { name: 'Crear nueva versión' }).first().click()
  await page.getByRole('textbox', { name: 'Versión', exact: true }).fill('1.1')
  const future = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10)
  await page.getByLabel('Fecha de vigencia').fill(future)
  await page
    .getByLabel('Texto del documento')
    .fill(
      'Documento de demostración para validar el formulario de creación de versiones. '.repeat(3),
    )
  await page
    .getByLabel('Resumen de cambios')
    .fill('Corrección de redacción en la versión de prueba.')
  await page.getByRole('button', { name: 'Crear borrador' }).click()
  await expect(page.getByText('Versión 1.1', { exact: true })).toBeVisible()
})
test('analista: consultas permitidas, escrituras ocultas, rutas protegidas y cierre de sesión', async ({
  page,
}) => {
  await demo(page, 'analyst')
  await expect(page.getByRole('link', { name: 'Equipo y accesos' })).toHaveCount(0)
  await visit(page, 'Tickets de soporte')
  await expect(page.getByRole('button', { name: 'Nuevo ticket' })).toHaveCount(0)
  await page.goto('/equipo')
  await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Te damos la bienvenida' })).toBeVisible()
  await page.goto('/soporte')
  await expect(page).toHaveURL(/login/)
})
test('editor y moderador aterrizan en sus módulos permitidos', async ({ page }) => {
  await demo(page, 'editor')
  await expect(
    page.getByRole('heading', { name: 'Contenido', exact: true, level: 1 }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Uso comercial' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await page.getByLabel('Rol de demostración').selectOption('moderator')
  await page.getByRole('button', { name: 'Entrar a la demostración' }).click()
  await expect(
    page.getByRole('heading', { name: 'Marketplace', exact: true, level: 1 }),
  ).toBeVisible()
  await visit(page, 'Moderación')
  await page.getByRole('button', { name: 'Revisar', exact: true }).first().click()
  await page.getByRole('button', { name: 'Rechazar', exact: true }).click()
  await page.getByLabel('Motivo del rechazo').selectOption('privacy')
  await page.getByLabel('Nota de revisión').fill('Contiene información personal en la imagen.')
  await page.getByRole('button', { name: 'Confirmar rechazo' }).click()
  await page.getByLabel('Estado de moderación').selectOption('rejected')
  await expect(page.getByRole('cell', { name: 'Rechazado' })).toBeVisible()
})
test('revisión visual y accesibilidad en escritorio', async ({ page }) => {
  await page.goto('/login')
  await page.screenshot({ path: path.resolve('.local/review/login-desktop.png'), fullPage: true })
  await demo(page)
  await expect(page.locator('.kpi-value')).toHaveCount(6)
  await page.screenshot({
    path: path.resolve('.local/review/dashboard-desktop.png'),
    fullPage: true,
  })
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(audit.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
    [],
  )
  await visit(page, 'Tickets de soporte')
  await page.screenshot({ path: path.resolve('.local/review/support-desktop.png'), fullPage: true })
})
test('vista móvil sin desbordamiento y navegación con menú', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await demo(page)
  await expect(page.locator('.kpi-value')).toHaveCount(6)
  await page.screenshot({
    path: path.resolve('.local/review/dashboard-mobile.png'),
    fullPage: true,
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.getByRole('button', { name: 'Abrir navegación' }).click()
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Tickets de soporte', exact: true })
    .click()
  await expect(page.getByRole('heading', { name: 'Tickets de soporte', level: 1 })).toBeVisible()
  await page.getByRole('button', { name: 'Nuevo ticket' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

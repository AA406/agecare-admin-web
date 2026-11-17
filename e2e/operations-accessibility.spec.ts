import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('registra y resuelve un incidente; revisa un perfil de cuidadora', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Entrar a la demostración' }).click()
  await page.getByRole('link', { name: 'Estado operativo', exact: true }).click()
  await page.getByRole('button', { name: 'Registrar incidente', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Título del incidente').fill('Incidente de prueba frontend')
  await dialog.getByLabel('Componente', { exact: true }).selectOption('api_core')
  await dialog
    .getByRole('textbox', { name: 'Descripción', exact: true })
    .fill('Revisión funcional de la consola administrativa.')
  await dialog.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(dialog).toHaveCount(0)
  await page
    .getByRole('row')
    .filter({ hasText: 'Incidente de prueba frontend' })
    .getByRole('button', { name: 'Revisar' })
    .click()
  await page.getByLabel('Estado', { exact: true }).selectOption('resolved')
  await page
    .getByLabel('Resolución', { exact: true })
    .fill('Se verificó el servicio y se restableció la operación.')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(
    page.getByRole('row').filter({ hasText: 'Incidente de prueba frontend' }),
  ).toContainText('Resuelto')
  await page.getByRole('link', { name: 'Marketplace', exact: true }).click()
  await page.getByRole('button', { name: 'Valentina Pérez', exact: true }).click()
  await page.getByRole('button', { name: 'Actualizar revisión' }).click()
  await page.getByLabel('Estado', { exact: true }).selectOption('suspended')
  await page
    .getByLabel('Motivo de suspensión', { exact: true })
    .fill('Se requiere verificar los antecedentes del perfil.')
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Valentina Pérez' })).toContainText(
    'Suspendido',
  )
})

test('accesibilidad automatizada de los módulos y un formulario', async ({ page }) => {
  test.setTimeout(90000)
  await page.goto('/login')
  let result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
    [],
  )
  await page.getByRole('button', { name: 'Entrar a la demostración' }).click()
  for (const route of [
    'operacion',
    'usuarios',
    'funcionalidades',
    'soporte',
    'contenido',
    'marketplace',
    'moderacion',
    'juegos',
    'pagos',
    'equipo',
    'configuracion',
    'legales',
    'auditoria',
  ]) {
    await page.goto(`/${route}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Cargando información…')).toHaveCount(0)
    result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    expect(
      result.violations.map((v) => ({ route, id: v.id, nodes: v.nodes.map((n) => n.target) })),
    ).toEqual([])
  }
  await page.goto('/soporte')
  await page.getByRole('button', { name: 'Nuevo ticket' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
    [],
  )
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true)
})

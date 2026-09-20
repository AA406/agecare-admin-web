import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let step = 0; step < 60; step++) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}

async function openStaff(page: Page) {
  await page.goto('/login')
  await tabTo(page, page.getByRole('button', { name: 'Entrar a la demostración' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Uso comercial', level: 1 })).toBeVisible()
  await tabTo(page, page.getByRole('navigation').getByRole('link', { name: 'Equipo y accesos' }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Equipo y accesos', level: 1 })).toBeVisible()
}

async function openEdit(page: Page, trigger: Locator) {
  await tabTo(page, trigger)
  await page.keyboard.press('Enter')
  const detail = page.getByRole('dialog', { name: 'Detalle del integrante', exact: true })
  await tabTo(page, detail.getByRole('button', { name: 'Editar integrante', exact: true }))
  await page.keyboard.press('Enter')
  const edit = page.getByRole('dialog', { name: 'Editar integrante', exact: true })
  await expect(edit).toBeVisible()
  return edit
}

test('staff devuelve el foco a la fila al cancelar edición con botón o Escape · PB-06', async ({
  page,
}) => {
  await openStaff(page)
  const trigger = page.getByRole('button', { name: 'Diego Fuentes', exact: true })

  const edit = await openEdit(page, trigger)
  await tabTo(page, edit.getByRole('button', { name: 'Cancelar', exact: true }))
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await openEdit(page, trigger)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('staff devuelve el foco a Ver detalle después de guardar la fila actualizada · PB-06', async ({
  page,
}) => {
  await openStaff(page)
  const row = page.getByRole('row').filter({ hasText: 'Diego Fuentes' })
  const edit = await openEdit(page, row.getByRole('button', { name: 'Ver detalle', exact: true }))
  await tabTo(page, edit.getByLabel('Nombre completo'))
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText('Diego Fuentes Revisado')
  await tabTo(page, edit.getByRole('button', { name: 'Guardar cambios', exact: true }))
  await page.keyboard.press('Enter')

  await expect(page.getByRole('dialog')).toHaveCount(0)
  const updatedRow = page.getByRole('row').filter({ hasText: 'Diego Fuentes Revisado' })
  await expect(updatedRow.getByRole('button', { name: 'Diego Fuentes Revisado' })).toBeVisible()
  await expect(updatedRow.getByRole('button', { name: 'Ver detalle', exact: true })).toBeFocused()
})

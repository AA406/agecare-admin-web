import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

// OBS-06: al cerrar con Escape un diálogo abierto desde «Editar», el foco vuelve al botón que lo abrió.
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let step = 0; step < 80; step++) {
    if (await target.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}

async function demo(page: Page) {
  await page.goto('/login')
  await page.getByRole('button', { name: 'Entrar a la demostración' }).click()
  await expect(page.locator('.app-shell')).toBeVisible()
}

async function escapeReturnsFocus(page: Page, trigger: Locator, dialogName: RegExp) {
  await tabTo(page, trigger)
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: dialogName })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
}

for (const width of [1440, 961, 375]) {
  test(`Contenido y Marketplace devuelven el foco a «Editar» al cerrar con Escape · OBS-06 · ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await demo(page)
    await page.goto('/contenido')
    await expect(page.getByRole('heading', { name: 'Contenido', level: 1 })).toBeVisible()
    await escapeReturnsFocus(
      page,
      page.getByRole('row').nth(1).getByRole('button', { name: 'Editar' }),
      /Editar contenido/,
    )
    await page.goto('/marketplace')
    await page.getByRole('tab', { name: 'Artículos de apoyo' }).click()
    await escapeReturnsFocus(
      page,
      page.getByRole('row').nth(1).getByRole('button', { name: 'Editar' }),
      /Editar artículo/,
    )
  })
}

test('el foco también vuelve al cerrar con el botón «Cerrar ventana» · OBS-06', async ({
  page,
}) => {
  await demo(page)
  await page.goto('/contenido')
  const trigger = page.getByRole('row').nth(1).getByRole('button', { name: 'Editar' })
  await tabTo(page, trigger)
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: /Editar contenido/ })
  await dialog.getByRole('button', { name: 'Cerrar ventana' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

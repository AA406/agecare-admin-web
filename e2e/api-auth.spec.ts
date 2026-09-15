import { expect, test } from '@playwright/test'
test('login con TOTP, contratos de sesión, error API y logout sin datos demo', async ({ page }) => {
  const user = {
    id: '11111111-1111-4111-8111-111111111111',
    full_name: 'Analista API',
    email: 'analista@wellq.co.uk',
    role: 'analyst',
    mfa_enabled: true,
    permissions: ['metrics', 'ops', 'support'],
  }
  let loginCalls = 0
  let refreshCalls = 0
  let logoutBody: unknown
  let protectedCalls = 0
  await page.route('**/api/v1/admin/**', async (route) => {
    const url = new URL(route.request().url())
    const pathname = url.pathname.replace('/api/v1/admin', '')
    const body = route.request().postDataJSON()
    if (pathname === '/auth/login') {
      loginCalls++
      expect(body.email).toBe(user.email)
      if (!body.otp_code)
        return route.fulfill({
          status: 401,
          json: { error: { code: 'OTP_REQUIRED', message: 'Esta cuenta exige segundo factor.' } },
        })
      expect(body.otp_code).toBe('123456')
      return route.fulfill({
        json: { access_token: 'expired', refresh_token: 'refresh-1', admin: user },
      })
    }
    if (pathname === '/auth/me') return route.fulfill({ json: user })
    if (pathname === '/auth/refresh') {
      refreshCalls++
      expect(body.refresh_token).toBe('refresh-1')
      return route.fulfill({ json: { access_token: 'fresh', refresh_token: 'refresh-2' } })
    }
    if (pathname === '/auth/logout') {
      logoutBody = body
      return route.fulfill({ status: 204 })
    }
    protectedCalls++
    if (route.request().headers().authorization === 'Bearer expired')
      return route.fulfill({ status: 401, json: { error: { message: 'Sesión expirada' } } })
    expect(route.request().headers().authorization).toBe('Bearer fresh')
    return route.fulfill({
      status: 403,
      json: {
        error: {
          code: 'FORBIDDEN',
          message: 'El servicio rechazó esta consulta.',
          request_id: 'prueba-http-403',
        },
      },
    })
  })
  await page.goto('/login')
  await page.getByLabel('Correo de trabajo').fill(user.email)
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  await expect(page.getByLabel('Código de verificación')).toBeVisible()
  await page.getByLabel('Código de verificación').fill('123456')
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  await expect(page.getByText('El servicio rechazó esta consulta.').first()).toBeVisible()
  await expect(page.getByText('Referencia: prueba-http-403').first()).toBeVisible()
  await expect(page.getByText('Espacio de demostración.')).toHaveCount(0)
  expect(loginCalls).toBe(2)
  expect(refreshCalls).toBe(1)
  expect(protectedCalls).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Te damos la bienvenida' })).toBeVisible()
  expect(logoutBody).toEqual({ refresh_token: 'refresh-2' })
})
test('una caída de la API mantiene el formulario y no entra en demostración', async ({ page }) => {
  await page.route('**/api/v1/admin/auth/login', (route) => route.abort('failed'))
  await page.goto('/login')
  await page.getByLabel('Correo de trabajo').fill('admin@wellq.co.uk')
  await page.getByLabel('Contraseña', { exact: true }).fill('Prueba123!')
  await page.getByRole('button', { name: 'Iniciar sesión', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('No pudimos conectar')
  await expect(page.getByLabel('Correo de trabajo')).toHaveValue('admin@wellq.co.uk')
  await expect(page).toHaveURL(/login/)
})

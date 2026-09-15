import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { FormDialog } from '../components/ui'
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
})
describe('Formulario reutilizable · PB-05 y PB-06', () => {
  it('mantiene los datos y explica el rechazo de validación del servicio', async () => {
    const onClose = vi.fn()
    const onSubmit = vi.fn().mockRejectedValue(new ApiError('El correo ya está registrado.', 409))
    render(
      <FormDialog
        title="Agregar integrante"
        fields={[{ name: 'email', label: 'Correo', type: 'email', required: true }]}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    )
    fireEvent.change(screen.getByLabelText(/Correo/), { target: { value: 'test@example.com' } })
    fireEvent.submit(screen.getByRole('button', { name: /Guardar cambios/ }).closest('form')!)
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('El correo ya está registrado.'),
    )
    expect(screen.getByLabelText(/Correo/)).toHaveValue('test@example.com')
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Guardar cambios/ })).toBeEnabled()
  })
})

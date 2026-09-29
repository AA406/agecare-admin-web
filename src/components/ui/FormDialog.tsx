import { useEffect, useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Check, LoaderCircle } from 'lucide-react'

import { Modal } from './Modal'
import { ErrorNotice } from './ErrorNotice'
import { FieldError } from '../../lib/forms'
export interface Field {
  name: string
  label: string
  type?:
    | 'text'
    | 'email'
    | 'number'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'date'
    | 'datetime-local'
    | 'url'
    | 'password'
  required?: boolean
  minLength?: number
  maxLength?: number
  min?: number
  max?: number
  step?: string
  pattern?: string
  options?: { value: string; label: string }[]
  hint?: string
  disabled?: boolean
  placeholder?: string
}
export function FormDialog({
  title,
  description,
  fields,
  initial = {},
  onSubmit,
  onClose,
  submitLabel = 'Guardar cambios',
  extra,
}: {
  title: string
  description?: string
  fields: Field[]
  initial?: Record<string, unknown>
  onSubmit: (data: Record<string, unknown>) => Promise<unknown>
  onClose: () => void
  submitLabel?: string
  extra?: ReactNode
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [invalidField, setInvalidField] = useState<string | null>(null)
  const formId = useId()
  const labels = Object.fromEntries(fields.map((field) => [field.name, field.label]))
  // Tras un rechazo de validación, el foco va al campo que hay que corregir.
  useEffect(() => {
    if (invalidField && !pending) document.getElementById(`${formId}-${invalidField}`)?.focus()
  }, [invalidField, pending, formId])
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values: Record<string, unknown> = {}
    fields.forEach((field) => {
      // FormData omite los campos deshabilitados: se conserva su valor inicial.
      const v = field.disabled ? initial[field.name] : data.get(field.name)
      values[field.name] =
        field.type === 'checkbox'
          ? field.disabled
            ? Boolean(v)
            : v === 'on'
          : field.type === 'number'
            ? v === '' || v == null
              ? null
              : Number(v)
            : String(v ?? '').trim()
    })
    setPending(true)
    setError(null)
    setInvalidField(null)
    try {
      await onSubmit(values)
      onClose()
    } catch (e) {
      if (e instanceof FieldError && labels[e.field]) {
        setError(new Error(e.withLabel(labels[e.field])))
        setInvalidField(e.field)
      } else setError(e)
    } finally {
      setPending(false)
    }
  }
  return (
    <Modal title={title} subtitle={description} onClose={onClose} busy={pending}>
      <form
        onSubmit={(e) => {
          void submit(e)
        }}
      >
        <div className="modal-body">
          {extra}
          {error != null && <ErrorNotice error={error} labels={labels} />}
          <fieldset disabled={pending} className="form-fields">
            {fields.map((field) => {
              const fieldId = `${formId}-${field.name}`
              const props = {
                id: fieldId,
                name: field.name,
                required: field.required,
                disabled: field.disabled,
                'aria-describedby': field.hint ? `${fieldId}-hint` : undefined,
                'aria-invalid': invalidField === field.name || undefined,
              }
              return (
                <div
                  className={`field ${field.type === 'checkbox' ? 'check-field' : ''}`}
                  key={field.name}
                >
                  {field.type === 'checkbox' ? (
                    <label>
                      <input
                        {...props}
                        type="checkbox"
                        defaultChecked={Boolean(initial[field.name])}
                      />
                      {field.label}
                    </label>
                  ) : (
                    <>
                      <label htmlFor={fieldId}>
                        {field.label}
                        {field.required && <span aria-hidden="true"> *</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          {...props}
                          defaultValue={String(initial[field.name] ?? '')}
                          rows={5}
                          minLength={field.minLength}
                          maxLength={field.maxLength}
                          placeholder={field.placeholder}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          {...props}
                          defaultValue={String(
                            initial[field.name] ?? field.options?.[0]?.value ?? '',
                          )}
                        >
                          {field.options?.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          {...props}
                          type={field.type || 'text'}
                          defaultValue={String(initial[field.name] ?? '')}
                          minLength={field.minLength}
                          maxLength={field.maxLength}
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          pattern={field.pattern}
                          placeholder={field.placeholder}
                        />
                      )}
                    </>
                  )}
                  {field.hint && <small id={`${fieldId}-hint`}>{field.hint}</small>}
                </div>
              )
            })}
          </fieldset>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn" disabled={pending} onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? <LoaderCircle size={16} className="spin" /> : <Check size={16} />}
            {pending ? 'Guardando…' : submitLabel}
          </button>
        </footer>
      </form>
    </Modal>
  )
}

import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, Settings2, ShieldCheck } from 'lucide-react'
import { buildSettingForm, settingFieldNames } from './forms'
import { saveSetting, withSavedSetting } from './api'
import type { Setting } from '../../api/types'
import {
  Badge,
  Card,
  Empty,
  FormDialog,
  PageHeading,
  QueryState,
  useToast,
} from '../../components/ui'

import { dateTime } from '../../lib/format'
import { useApi, useRefresh } from '../../lib/queries'
const settingNames: Record<string, string> = {
  feature_flags: 'Funciones disponibles',
  plan_prices: 'Precios de planes',
  plan_prices_clp: 'Precios de planes',
  churn_definition: 'Definición de bajas',
  'ops_thresholds.api_core': 'Umbrales de la API central',
}
export default function Settings() {
  const query = useApi<{ settings: Setting[] }>('/settings')
  const [edit, setEdit] = useState<Setting | null>(null)
  const client = useQueryClient()
  const refreshAudit = useRefresh('/audit-log')
  const toast = useToast()
  const { initial, fields } = buildSettingForm(edit)
  return (
    <>
      <PageHeading
        eyebrow="CONTROL DEL SISTEMA"
        title="Configuración"
        description="Ajusta los parámetros operativos definidos para la plataforma."
      />
      <div className="info-strip">
        <ShieldCheck size={20} />
        <p>
          Los cambios se validan y se registran. Si otra persona modifica un parámetro, recárgalo
          antes de guardar.
        </p>
      </div>
      <QueryState query={query}>
        {(d) =>
          d.settings.length ? (
            <div className="settings-grid">
              {d.settings.map((s) => (
                <Card
                  key={s.key}
                  title={settingNames[s.key] || s.key}
                  subtitle={s.description}
                  action={
                    <span className="resource-icon">
                      <Settings2 size={20} />
                    </span>
                  }
                >
                  <div className="setting-values">
                    {s.value !== null && typeof s.value === 'object' && !Array.isArray(s.value) ? (
                      Object.entries(s.value as Record<string, unknown>).map(([name, value]) => (
                        <div key={name}>
                          <span>{settingFieldNames[name] || name.replace(/_/g, ' ')}</span>
                          {typeof value === 'boolean' ? (
                            <Badge
                              value={value ? 'active' : 'neutral'}
                              text={value ? 'Activado' : 'Desactivado'}
                            />
                          ) : (
                            <strong>
                              {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                            </strong>
                          )}
                        </div>
                      ))
                    ) : (
                      <strong>{JSON.stringify(s.value)}</strong>
                    )}
                  </div>
                  <div className="setting-footer">
                    <span>
                      Versión {s.version}
                      <small>{dateTime(s.updated_at, false)}</small>
                    </span>
                    <button className="text-btn" onClick={() => setEdit(s)}>
                      Editar parámetro
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Empty title="No hay parámetros configurados" />
          )
        }
      </QueryState>
      {edit && (
        <FormDialog
          key={`${edit.key}-${edit.version}`}
          title={settingNames[edit.key] || edit.key}
          description={`Editando la versión ${edit.version}. ${edit.description}`}
          fields={fields}
          initial={initial}
          onClose={() => setEdit(null)}
          onSubmit={async (values) => {
            const saved = await saveSetting(edit, values)
            client.setQueryData<{ settings: Setting[] }>(['/settings'], (d) =>
              withSavedSetting(d, saved),
            )
            await refreshAudit()
            toast('Parámetro actualizado correctamente.')
          }}
        />
      )}
    </>
  )
}

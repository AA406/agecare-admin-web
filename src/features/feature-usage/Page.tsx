import { useState } from 'react'

import type { Adoption, FeatureAlerts, FeatureTop } from '../../api/types'

import { Badge, Card, Empty, Filter, PageHeading, QueryState } from '../../components/ui'

import { useApi } from '../../lib/queries'
import { dateTime, label, percent, roleColors } from '../../lib/format'

export default function Features() {
  const [days, setDays] = useState('30')
  const [threshold, setThreshold] = useState('0.15')
  const matrix = useApi<Adoption>(`/metrics/features/adoption?days=${days}`)
  const top = useApi<FeatureTop>(`/metrics/features/top?days=${days}&limit=1`)
  const alerts = useApi<FeatureAlerts>(
    `/metrics/features/alerts?days=${days}&threshold=${threshold}`,
  )
  return (
    <>
      <PageHeading
        eyebrow="PRODUCTO EN USO"
        title="Uso por funcionalidad"
        description="Descubre qué aporta valor y dónde podemos mejorar la experiencia."
        action={
          <Filter
            label="Período de adopción"
            value={days}
            onChange={setDays}
            options={['7', '30', '90'].map((value) => ({ value, label: `Últimos ${value} días` }))}
          />
        }
      />
      <QueryState query={top}>
        {(d) => (
          <div className="feature-top-grid">
            {d.top_by_role.map((r) => (
              <Card key={r.role} className="feature-top">
                <span
                  className="role-tag"
                  style={{
                    color:
                      r.role === 'elder'
                        ? '#8A6300'
                        : r.role === 'caregiver'
                          ? '#B8482E'
                          : roleColors[r.role],
                  }}
                >
                  {label(r.role)}
                </span>
                <h3>{r.features[0]?.name || 'Sin datos'}</h3>
                <strong>{percent(r.features[0]?.adoption)}</strong>
                <small>Funcionalidad con mayor adopción</small>
              </Card>
            ))}
          </div>
        )}
      </QueryState>
      <Card
        title="Mapa de adopción"
        subtitle={`Porcentaje de usuarios activos que usó cada funcionalidad en ${days} días`}
        action={
          <div className="heat-legend">
            <span>Menor</span>
            {['#EEF6F5', '#D9ECEB', '#B2D6D4', '#6DB3AF', '#0E7C7B', '#0A5453'].map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
            <span>Mayor</span>
          </div>
        }
      >
        <QueryState query={matrix}>
          {(d) => (
            <>
              <div className="table-scroll">
                <table className="heatmap">
                  <caption className="sr-only">Adopción de funcionalidades por rol</caption>
                  <thead>
                    <tr>
                      <th scope="col">Funcionalidad</th>
                      {d.roles.map((r) => (
                        <th key={r} scope="col">
                          {label(r)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {d.features.map((f) => (
                      <tr key={f.feature_key}>
                        <th scope="row">{f.name}</th>
                        {f.adoption.map((v, i) => {
                          const index = v === null ? 0 : Math.min(5, Math.floor(v * 6))
                          return (
                            <td key={d.roles[i]}>
                              <span
                                className={v === null ? 'heat-na' : 'heat-cell'}
                                style={
                                  v === null
                                    ? {}
                                    : {
                                        background: [
                                          '#EEF6F5',
                                          '#D9ECEB',
                                          '#B2D6D4',
                                          '#6DB3AF',
                                          '#0E7C7B',
                                          '#0A5453',
                                        ][index],
                                        color: index >= 4 ? '#fff' : '#12283F',
                                      }
                                }
                              >
                                {v === null ? 'No aplica' : percent(v, 0)}
                              </span>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="card-bottom-note">
                <span>
                  «No aplica» indica que la función no está disponible para ese perfil. 0 %
                  significa disponible, sin uso.
                </span>
                <span>Calculado: {dateTime(d.computed_at)}</span>
              </div>
            </>
          )}
        </QueryState>
      </Card>
      <Card
        title="Oportunidades de adopción"
        subtitle="Funciones con uso por debajo del umbral seleccionado"
        action={
          <Filter
            label="Umbral de adopción"
            value={threshold}
            onChange={setThreshold}
            options={['0.05', '0.10', '0.15', '0.25', '0.50'].map((value) => ({
              value,
              label: `Menos del ${percent(Number(value), 0)}`,
            }))}
          />
        }
      >
        <QueryState query={alerts}>
          {(d) =>
            d.alerts.length ? (
              <div className="adoption-alerts">
                {d.alerts.map((a) => (
                  <div key={a.feature_key}>
                    <div>
                      <h3>{a.name}</h3>
                      <p>
                        {a.roles
                          .map((r, i) => `${label(r)}: ${percent(a.adoption[i])}`)
                          .join(' · ')}
                      </p>
                      {a.note && <p>{a.note}</p>}
                    </div>
                    <Badge
                      value={a.expected_low ? 'neutral' : 'pending'}
                      text={a.expected_low ? 'Uso bajo esperado' : 'Revisar adopción'}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="Sin alertas de adopción"
                description="No hay funcionalidades por debajo del umbral seleccionado."
              />
            )
          }
        </QueryState>
      </Card>
    </>
  )
}

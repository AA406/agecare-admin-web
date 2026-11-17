import { api } from '../../api/client'
import type { GameApp } from '../../api/types'
import type { GameInput, NewGameInput } from './forms'

// El listado del servicio vive en la raíz del router y no está paginado: conserva la barra final.
export const GAMES_URL = '/games-apps/'

const item = (id: string) => '/games-apps/' + encodeURIComponent(id)

export const gamesApi = {
  create: (input: NewGameInput) => api.post<GameApp>(GAMES_URL, input),
  update: (id: string, input: GameInput) => api.put<GameApp>(item(id), input),
  // Activar o desactivar es una acción propia: el servicio la rechaza dentro de la edición.
  toggle: (id: string) => api.post<GameApp>(item(id) + '/toggle'),
}

import { fetchCsrfToken } from './auth'

export type HormoneMoodSectionContent = {
  heading?: string
  paragraphs: string[]
}

export type HormoneMoodContent = {
  id: string
  name: string
  shortDescription: string
  sections: HormoneMoodSectionContent[]
}

export type HormoneContentResponse = {
  moods: HormoneMoodContent[]
}

const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function ensureSuccess(response: Response): Promise<Response> {
  if (response.status === 401) throw new Error('Sesja wygasła. Zaloguj się ponownie.')
  if (response.status === 403) throw new Error('Brak uprawnień do wykonania tej operacji.')
  if (!response.ok) throw new Error(`Nie udało się pobrać ani zapisać treści hormonów (${response.status}).`)
  return response
}

export async function fetchHormoneContent(): Promise<HormoneContentResponse> {
  const response = await fetch(`${API_URL}/hormones`)
  await ensureSuccess(response)
  return response.json() as Promise<HormoneContentResponse>
}

export async function fetchAdminHormoneContent(): Promise<HormoneContentResponse> {
  const response = await fetch(`${API_URL}/admin/hormones`, { credentials: 'include' })
  await ensureSuccess(response)
  return response.json() as Promise<HormoneContentResponse>
}

export async function saveAdminHormoneContent(moods: HormoneMoodContent[]): Promise<HormoneContentResponse> {
  const csrf = await fetchCsrfToken()
  const response = await fetch(`${API_URL}/admin/hormones`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ moods }),
  })
  await ensureSuccess(response)
  return response.json() as Promise<HormoneContentResponse>
}

import { fetchCsrfToken } from './auth'

export type AboutContent = {
  content: string
}

const API_URL = import.meta.env.VITE_API_URL ?? '/api'

async function ensureSuccess(response: Response): Promise<Response> {
  if (response.status === 401) throw new Error('Sesja wygasła. Zaloguj się ponownie.')
  if (response.status === 403) throw new Error('Brak uprawnień do wykonania tej operacji.')
  if (!response.ok) throw new Error(`Nie udało się pobrać ani zapisać treści strony O mnie (${response.status}).`)
  return response
}

export async function fetchAboutContent(): Promise<AboutContent> {
  const response = await fetch(`${API_URL}/about`)
  await ensureSuccess(response)
  return response.json() as Promise<AboutContent>
}

export async function fetchAdminAboutContent(): Promise<AboutContent> {
  const response = await fetch(`${API_URL}/admin/about`, { credentials: 'include' })
  await ensureSuccess(response)
  return response.json() as Promise<AboutContent>
}

export async function saveAdminAboutContent(content: string): Promise<AboutContent> {
  const csrf = await fetchCsrfToken()
  const response = await fetch(`${API_URL}/admin/about`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ content }),
  })
  await ensureSuccess(response)
  return response.json() as Promise<AboutContent>
}

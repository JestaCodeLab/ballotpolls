import { api } from './api'

// Fetches a file through the API (so an expired access token is renewed as for any call) and saves it.
export async function downloadCsv(path: string, params: Record<string, string | undefined>, filename: string) {
  const { data } = await api.get<Blob>(path, { params, responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

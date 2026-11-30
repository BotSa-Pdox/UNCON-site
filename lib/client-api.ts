/** Small fetch wrapper for the admin screens: returns JSON or throws an Error with a readable message. */
export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: 'no-store', ...init, headers: init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers })
  let payload: unknown = null
  try { payload = await response.json() } catch { /* empty body */ }
  if (!response.ok) throw new Error((payload as { error?: string } | null)?.error || (response.status === 401 ? 'Your session has expired. Please sign in again.' : 'Something went wrong. Please try again.'))
  return payload as T
}

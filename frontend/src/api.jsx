import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api' })
api.interceptors.request.use(c => {
  const t = localStorage.getItem('token')
  if (t) c.headers.Authorization = `Bearer ${t}`
  return c
})
api.interceptors.response.use(r => r, e => {
  if (e.response?.status === 401 && localStorage.getItem('token')) {
    localStorage.removeItem('token'); location.href = '/login'
  }
  return Promise.reject(e)
})
export const errorText = e => e.response?.data
  ? Object.values(e.response.data).flat().join(' ') : 'Cannot reach the server.'

export function useFetch(url) {
  const [state, set] = useState({ loading: true })
  const reload = useCallback(() => api.get(url)
    .then(r => set({ data: r.data }))
    .catch(e => set({ error: errorText(e) })), [url])
  useEffect(() => { set({ loading: true }); reload() }, [reload])
  return { ...state, reload }
}
export function Status({ loading, error }) {
  if (loading) return <div className="spinner-border d-block mx-auto my-5" role="status" />
  return error ? <div className="alert alert-danger">{error}</div> : null
}
export const run = (promise, then) => promise.then(then).catch(e => alert(errorText(e)))

export function Table({ head, rows }) {
  if (!rows.length) return <p className="text-muted">Nothing here yet.</p>
  return <div className="table-responsive"><table className="table align-middle">
    <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map(([key, ...cells]) => <tr key={key}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
  </table></div>
}

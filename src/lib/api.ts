import axios from 'axios'

const PRODUCTION_API_URL = 'https://www.socialsync.developersphere.dev/api'
const LOCAL_API_URL = 'http://localhost:8000/api'

const resolveApiBaseUrl = (): string => {
  const configured = (import.meta.env.VITE_API_URL as string | undefined)?.trim()
  if (configured) return configured
  if (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    return LOCAL_API_URL
  }
  return PRODUCTION_API_URL
}

const API_BASE_URL = resolveApiBaseUrl()
export const API_URL = API_BASE_URL.replace(/\/+$/, '')

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const code = error.response?.data?.code
      const isSocialReauth = code === 'LINKEDIN_REAUTH_REQUIRED' || error.response?.data?.requiresReconnect === true
      if (!isSocialReauth && !window.location.pathname.startsWith('/login')) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api

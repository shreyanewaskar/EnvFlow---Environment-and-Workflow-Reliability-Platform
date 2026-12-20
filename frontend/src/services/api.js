import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('envflow.accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use((response) => response, (error) => {
  if (error.response?.status === 401 && sessionStorage.getItem('envflow.accessToken')) {
    sessionStorage.removeItem('envflow.accessToken')
    for (const key of ['envflow.accessToken', 'envflow.user', 'envflow.ownerId', 'envflow.displayName', 'envflow.projectId']) {
      localStorage.removeItem(key)
    }
    if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
      window.location.assign('/login')
    }
  }
  return Promise.reject(error)
})

export default api
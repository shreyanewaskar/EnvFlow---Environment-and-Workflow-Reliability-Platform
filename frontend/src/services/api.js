import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
})

API.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('envflow.accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

API.interceptors.response.use((response) => response, (error) => {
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

export default API
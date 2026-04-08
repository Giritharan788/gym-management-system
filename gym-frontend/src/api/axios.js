import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
})

let isRefreshing = false
let failedQueue = []
let sessionExpired = false  // Nuclear flag — once true, all requests stop

const processQueue = (error, token = null) => {
  failedQueue.forEach(p => {
    if (error) p.reject(error)
    else p.resolve(token)
  })
  failedQueue = []
}

const destroySession = () => {
  sessionExpired = true
  isRefreshing = false
  failedQueue = []
  localStorage.removeItem('accessToken')
  localStorage.removeItem('user')
  window.location.href = '/login'
}

api.interceptors.request.use((config) => {
  // If session is destroyed, reject ALL future requests immediately
  if (sessionExpired && !config.url.includes('/auth/login')) {
    return Promise.reject(new Error('Session expired'))
  }
  const token = localStorage.getItem('accessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    // Reset flag on any successful response
    sessionExpired = false
    return response
  },
  async (error) => {
    if (!error.response || !error.config) {
      return Promise.reject(error)
    }

    const originalRequest = error.config

    // If session already destroyed, stop everything
    if (sessionExpired) {
      return Promise.reject(error)
    }

    // No token = not logged in = stop
    if (!localStorage.getItem('accessToken')) {
      return Promise.reject(error)
    }

    // Skip auth routes completely
    if (originalRequest.url.includes('/auth/')) {
      return Promise.reject(error)
    }

    if (error.response.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          originalRequest._retry = true
          return api(originalRequest)
        }).catch(err => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        )
        const newToken = res.data.data.accessToken
        localStorage.setItem('accessToken', newToken)
        api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
        processQueue(null, newToken)
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        isRefreshing = false
        return api(originalRequest)
      } catch (refreshError) {
        destroySession()
        return Promise.reject(refreshError)
      }
    }

    return Promise.reject(error)
  }
)

export default api
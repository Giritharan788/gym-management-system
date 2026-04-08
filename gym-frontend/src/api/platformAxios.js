// Isolated Axios instance for Super Admin /api/platform routes
// Uses separate localStorage keys so it NEVER collides with normal gym auth.

import axios from 'axios'

const PLATFORM_API_URL = import.meta.env.VITE_PLATFORM_API_URL || 'http://localhost:5000/api/platform';

const platformApi = axios.create({
  baseURL: PLATFORM_API_URL,
  withCredentials: true,
})

let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach(p => (error ? p.reject(error) : p.resolve(token)))
  failedQueue = []
}

const destroyPlatformSession = () => {
  isRefreshing = false
  failedQueue = []
  localStorage.removeItem('platformAccessToken')
  localStorage.removeItem('platformAdmin')
  window.location.href = '/platform/login'
}

platformApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('platformAccessToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

platformApi.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (!error.response || !error.config) return Promise.reject(error)

    const originalRequest = error.config

    // Skip platform auth routes
    if (originalRequest.url.includes('/login') || originalRequest.url.includes('/refresh')) {
      return Promise.reject(error)
    }

    if (error.response.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          originalRequest._retry = true
          return platformApi(originalRequest)
        }).catch(err => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const res = await axios.post(
          `${PLATFORM_API_URL}/refresh`,
          {},
          { withCredentials: true }
        )
        const newToken = res.data.data.accessToken
        localStorage.setItem('platformAccessToken', newToken)
        platformApi.defaults.headers.common['Authorization'] = `Bearer ${newToken}`
        processQueue(null, newToken)
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        isRefreshing = false
        return platformApi(originalRequest)
      } catch {
        destroyPlatformSession()
        return Promise.reject(error)
      }
    }

    return Promise.reject(error)
  }
)

export default platformApi

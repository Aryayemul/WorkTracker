import axios from 'axios'

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Redirect to login if token expired
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const authErrors = [
      'Invalid or expired token',
      'Account is deactivated',
      'Account no longer exists',
    ]
    const shouldLogOut =
      error.response?.status === 401 ||
      (error.response?.status === 403 && authErrors.includes(error.response?.data?.error))

    if (shouldLogOut) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api
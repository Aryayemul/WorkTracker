import api from './axios'

export const loginUser = (data) => api.post('/auth/login', data)
export const getMe = () => api.get('/auth/me')
export const updateProfile = (data) => api.patch('/auth/profile', data)
export const changePassword = (data) => api.patch('/auth/password', data)
export const requestPasswordReset = (email) => api.post('/auth/forgot-password', { email })
export const resetPassword = (data) => api.post('/auth/reset-password', data)

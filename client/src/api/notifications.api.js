import api from './axios'

export const getNotifications = (unreadOnly = false) =>
  api.get('/notifications', { params: { unread_only: unreadOnly } })

export const markAsRead = (id) => api.patch(`/notifications/${id}/read`)
export const markAllAsRead = () => api.patch('/notifications/read-all')
export const deleteNotification = (id) => api.delete(`/notifications/${id}`)
export const clearAllNotifications = () => api.delete('/notifications')
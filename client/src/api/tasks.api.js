import api from './axios'

export const getAllTasks = (params) => api.get('/tasks', { params })
export const getMyTasks = () => api.get('/tasks/my')
export const getTaskById = (id) => api.get(`/tasks/${id}`)
export const assignTask = (data) => api.post('/tasks', data)
export const updateTaskStatus = (id, status) => api.patch(`/tasks/${id}/status`, { status })
export const getWorkload = () => api.get('/tasks/workload')
export const getRequirementFile = (id) => api.get(`/tasks/${id}/requirement`)
export const reassignTask = (id, new_member_id) => api.patch(`/tasks/${id}/reassign`, { new_member_id })
export const updateTaskPriority = (id, priority) =>  api.patch(`/tasks/${id}/priority`, { priority })
export const updateTaskETA = (id, eta) => api.patch(`/tasks/${id}/eta`, { eta })

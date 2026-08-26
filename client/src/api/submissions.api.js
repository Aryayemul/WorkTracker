import api from './axios'

export const submitTask = (taskId, formData) =>
  api.post(`/submissions/${taskId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })

export const getTaskSubmissions = (taskId) => api.get(`/submissions/task/${taskId}`)
export const downloadSubmission = (id) => api.get(`/submissions/${id}/download`)
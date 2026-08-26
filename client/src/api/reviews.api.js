import api from './axios'

export const reviewSubmission = (submissionId, data) =>
  api.post(`/reviews/${submissionId}`, data)

export const getTaskReviews = (taskId) => api.get(`/reviews/task/${taskId}`)
export const getPendingReviews = () => api.get('/reviews/pending')
import api from './axios'

export const getOverview = () => api.get('/reports/overview')
export const getMembersReport = () => api.get('/reports/members')
export const getSLAReport = () => api.get('/reports/sla')
export const getTasksReport = (params) => api.get('/reports/tasks', { params })
export const getMemberDetail = (id) => api.get(`/reports/member/${id}`)
export const getActivityReport = (params) => api.get('/reports/activity', { params })
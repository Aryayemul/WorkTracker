import { differenceInDays, isPast } from 'date-fns'

export const getDaysRemaining = (eta) => {
  return differenceInDays(new Date(eta), new Date())
}

export const isOverdue = (eta, status) => {
  return isPast(new Date(eta)) && status !== 'approved'
}

export const getPriorityFromSLA = (eta) => {
  const days = getDaysRemaining(eta)
  if (days <= 2) return 'high'
  if (days <= 5) return 'medium'
  return 'low'
}

export const getSLAColor = (eta, status) => {
  if (status === 'approved') return 'text-orange-600'
  const days = getDaysRemaining(eta)
  if (days < 0) return 'text-red-600'
  if (days <= 2) return 'text-red-500'
  if (days <= 5) return 'text-yellow-500'
  return 'text-orange-600'
}

export const getSLALabel = (eta, status) => {
  if (status === 'approved') return 'Completed'
  const days = getDaysRemaining(eta)
  if (days < 0) return `${Math.abs(days)}d overdue`
  if (days === 0) return 'Due today'
  return `${days}d left`
}
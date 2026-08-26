import { Clock, AlertCircle, CheckCircle } from 'lucide-react'

const submittedStatuses = ['submitted', 'under_review', 'approved']

const parseDate = (value) => {
  if (!value) return null

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const SLABadge = ({ eta, dueDate, status, submittedAt }) => {
  const deadline = parseDate(eta || dueDate)
  const submitted = parseDate(submittedAt)

  if (!deadline) return null

  const hasSubmitted = submitted && submittedStatuses.includes(status)
  const submittedLate = hasSubmitted && submitted > deadline

  if (submittedLate) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
        <AlertCircle size={12} />
        Late submitted
      </span>
    )
  }

  if (hasSubmitted) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600">
        <CheckCircle size={12} />
        {status === 'approved' ? 'Delivered on time' : 'Submitted on time'}
      </span>
    )
  }

  const now = new Date()
  const overdue = now > deadline && status !== 'approved'
  const days = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24))

  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-600">
        <CheckCircle size={12} />
        Delivered on time
      </span>
    )
  }

  if (overdue) {
    const daysOver = Math.abs(days)
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
        <AlertCircle size={12} />
        {daysOver === 0 ? 'Due today - overdue' : `${daysOver}d past deadline`}
      </span>
    )
  }

  if (days === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-red-500">
        <AlertCircle size={12} />
        Due today
      </span>
    )
  }

  if (days <= 2) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-orange-500">
        <AlertCircle size={12} />
        Due in {days}d - urgent
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
      <Clock size={12} />
      {days}d remaining
    </span>
  )
}

export default SLABadge

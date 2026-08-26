const statusConfig = {
  pending: { label: 'Not Started', class: 'bg-yellow-100 text-yellow-800' },
  inprogress: { label: 'Working On It', class: 'bg-blue-100 text-blue-800' },
  submitted: { label: 'Submitted', class: 'bg-purple-100 text-purple-800' },
  under_review: { label: 'Waiting for Feedback', class: 'bg-indigo-100 text-indigo-800' },
  approved: { label: 'Completed', class: 'bg-orange-100 text-orange-800' },
  changes_needed: { label: 'Needs Correction', class: 'bg-red-100 text-red-800' },
  high: { label: 'Urgent', class: 'bg-red-100 text-red-700' },
  medium: { label: 'Normal', class: 'bg-yellow-100 text-yellow-700' },
  low: { label: 'Low', class: 'bg-orange-100 text-orange-700' },
}

const Badge = ({ type }) => {
  const config = statusConfig[type]
  if (!config) return null
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.class}`}>
      {config.label}
    </span>
  )
}

export default Badge
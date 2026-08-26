import Badge from '../ui/Badge'
import SLABadge from './SLABadge'
import { formatDate } from '../../utils/formatDate'

export default function TaskCard({ task, onSelect }) {
  if (!task) {
    return null
  }

  const handleSelect = () => {
    onSelect?.(task)
  }

  return (
    <article className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-slate-900">{task.title}</h3>
          <p className="mt-1 text-sm text-slate-600">{task.description}</p>
        </div>
        <Badge variant="info">{task.status ?? 'New'}</Badge>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span className="text-slate-600">Due {formatDate(task.dueDate)}</span>
        <SLABadge
          dueDate={task.dueDate}
          status={task.status}
          submittedAt={task.submittedAt || task.latest_submission_at}
        />
      </div>
      {onSelect && (
        <button
          type="button"
          className="mt-4 rounded bg-slate-900 px-3 py-2 text-sm text-white"
          onClick={handleSelect}
        >
          View task
        </button>
      )}
    </article>
  )
}

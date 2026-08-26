import EmptyState from '../ui/EmptyState'
import SLABadge from './SLABadge'
import { formatDate } from '../../utils/formatDate'

export default function TaskTable({ tasks = [], onOpen }) {
  if (tasks.length === 0) {
    return <EmptyState title="No tasks found" description="Tasks will appear here." />
  }

  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-slate-600">
          <tr>
            <th className="px-4 py-3 font-medium">Task</th>
            <th className="px-4 py-3 font-medium">Assignee</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Due date</th>
            <th className="px-4 py-3 font-medium">SLA</th>
            <th className="px-4 py-3 font-medium">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tasks.map((task) => (
            <tr key={task.id ?? task._id}>
              <td className="px-4 py-3 font-medium text-slate-900">{task.title}</td>
              <td className="px-4 py-3 text-slate-600">
                {task.assignee?.name ?? 'Unassigned'}
              </td>
              <td className="px-4 py-3 text-slate-600">{task.status ?? 'New'}</td>
              <td className="px-4 py-3 text-slate-600">
                {formatDate(task.dueDate)}
              </td>
              <td className="px-4 py-3">
                <SLABadge
                  dueDate={task.dueDate}
                  status={task.status}
                  submittedAt={task.submittedAt || task.latest_submission_at}
                />
              </td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  className="text-sm font-medium text-slate-900"
                  onClick={() => onOpen?.(task)}
                >
                  Open
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

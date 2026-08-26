import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getMyTasks } from '../../api/tasks.api'
import SLABadge from '../../components/tasks/SLABadge'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'inprogress' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Changes Needed', value: 'changes_needed' },
  { label: 'Approved', value: 'approved' },
]

const MyTasks = () => {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getMyTasks()
        setTasks(res.data.tasks || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [])

  const filtered = tasks.filter(t => {
    const matchSearch =
      t.task_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.client_name?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = !statusFilter || t.status === statusFilter
    return matchSearch && matchStatus
  })

  return (
    <Layout title="My Tasks">

      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">My Tasks</h2>
          <p className="text-sm text-gray-500 mt-0.5">{tasks.length} total tasks</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex gap-1">
            {STATUS_FILTERS.map(f => (
              <button
                key={f.value}
                onClick={() => setStatusFilter(f.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  statusFilter === f.value
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Task list */}
      <div className="space-y-3">
        {loading ? <Spinner /> : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100">
            <EmptyState title="No tasks found" />
          </div>
        ) : filtered.map(task => (
          <div
            key={task.id}
            onClick={() => navigate(`/member/tasks/${task.id}`)}
            className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-sm cursor-pointer transition"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-sm font-semibold text-gray-900">{task.task_name}</h3>
                  <Badge type={task.priority} />
                </div>
                <p className="text-xs text-gray-500">
                  {task.client_name} · {task.question_count} {Array.isArray(task.question_type) ? task.question_type.join(', ') : task.question_type} questions
                </p>
                {task.description && (
                  <p className="text-xs text-gray-400 mt-1 truncate">{task.description}</p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2 ml-4">
                <Badge type={task.status} />
                <SLABadge
                  eta={task.eta}
                  status={task.status}
                  submittedAt={task.latest_submission_at}
                />
              </div>
            </div>

            <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span>Assigned by {task.assigned_by_name}</span>
                <span>{task.submission_rounds} submission(s)</span>
              </div>
              {(task.status === 'pending' ||
                task.status === 'inprogress' ||
                task.status === 'changes_needed') && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/member/tasks/${task.id}`)
                  }}
                  className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg hover:bg-orange-600 transition font-medium"
                >
                  Submit Work
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Layout>
  )
}

export default MyTasks

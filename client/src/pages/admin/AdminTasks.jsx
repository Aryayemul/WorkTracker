import { useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getAllTasks } from '../../api/tasks.api'
import SLABadge from '../../components/tasks/SLABadge'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Filter, Plus } from 'lucide-react'

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'inprogress' },
  { label: 'Under Review', value: 'under_review' },
  { label: 'Changes Needed', value: 'changes_needed' },
  { label: 'Approved', value: 'approved' },
  { label: 'Overdue', value: 'overdue' },
]

const AdminTasks = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(
    searchParams.get('overdue') === 'true' ? 'overdue' : searchParams.get('status') || ''
  )

  useEffect(() => {
    const fetchTasks = async () => {
      setLoading(true)
      try {
        const params = {}
        if (statusFilter === 'overdue') {
          params.overdue = true
        } else if (statusFilter) {
          params.status = statusFilter
        }
        const res = await getAllTasks(params)
        setTasks(res.data.tasks || [])
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchTasks()
  }, [statusFilter])

  const handleStatusFilter = (value) => {
    setStatusFilter(value)

    if (value === 'overdue') {
      setSearchParams({ overdue: 'true' })
    } else if (value) {
      setSearchParams({ status: value })
    } else {
      setSearchParams({})
    }
  }

  const filtered = tasks.filter(t =>
    t.task_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.client_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.assigned_to_name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <Layout title="All Tasks">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">All Tasks</h2>
          <p className="text-sm text-gray-500 mt-0.5">{tasks.length} total tasks</p>
        </div>
        <button
          onClick={() => navigate('/admin/assign')}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-orange-600 transition font-medium"
        >
          <Plus size={16} />
          Assign Task
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by task, client or member..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          {/* Status filter */}
          <div className="flex items-center gap-2">
            <Filter size={15} className="text-gray-400" />
            <div className="flex gap-1">
              {STATUS_FILTERS.map(f => (
                <button
                  key={f.value}
                  onClick={() => handleStatusFilter(f.value)}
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
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {loading ? <Spinner /> : filtered.length === 0 ? (
          <EmptyState
            title="No tasks found"
            description="Try changing the filters or assign a new task"
          />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Task</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Member</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Client</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Questions</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Priority</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">SLA</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(task => (
                <tr
                  key={task.id}
                  className="hover:bg-gray-50 cursor-pointer transition"
                  onClick={() => navigate(`/admin/tasks/${task.id}`)}
                >
                  <td className="px-5 py-3.5">
                    <p className="text-sm font-medium text-gray-900">{task.task_name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{Array.isArray(task.question_type) ? task.question_type.join(', ') : task.question_type}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                        {task.assigned_to_name?.charAt(0)}
                      </div>
                      <span className="text-sm text-gray-700">{task.assigned_to_name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-sm text-gray-700">{task.client_name}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="text-sm text-gray-700">{task.question_count}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge type={task.priority} />
                  </td>
                  <td className="px-5 py-3.5">
                    <SLABadge
                      eta={task.eta}
                      status={task.status}
                      submittedAt={task.latest_submission_at}
                    />
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge type={task.status} />
                  </td>
                  <td className="px-5 py-3.5">
                    {task.status === 'under_review' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/admin/tasks/${task.id}`)
                        }}
                        className="text-xs bg-indigo-50 text-indigo-600 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition font-medium"
                      >
                        Review
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  )
}

export default AdminTasks

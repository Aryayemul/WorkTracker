import { Fragment, useCallback, useEffect, useState } from 'react'
import Layout from '../../components/layout/Layout'
import { getTasksReport } from '../../api/reports.api'
import { getWorkload } from '../../api/tasks.api'
import { reassignTask, updateTaskPriority, updateTaskETA } from '../../api/tasks.api'
import Badge from '../../components/ui/Badge'
import SLABadge from '../../components/tasks/SLABadge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { Search, Plus, MoreVertical, UserCheck, Flag, Calendar, X } from 'lucide-react'
import { formatDate } from '../../utils/formatDate'
import { useNavigate, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'

const STATUS_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Not Started', value: 'pending' },
  { label: 'Working On It', value: 'inprogress' },
  { label: 'Waiting for Review', value: 'under_review' },
  { label: 'Completed', value: 'approved' },
  { label: 'Needs Correction', value: 'changes_needed' },
  { label: 'Past Deadline', value: 'overdue' },
]

const SuperAdminTasks = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedStatus = searchParams.get('status')
  const statusFilter = searchParams.get('overdue') === 'true'
    ? 'overdue'
    : STATUS_FILTERS.some(filter => filter.value === requestedStatus)
      ? requestedStatus
      : ''
  const [tasks, setTasks] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeAction, setActiveAction] = useState(null) // { taskId, type: 'reassign'|'priority'|'eta' }
  const [actionValue, setActionValue] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [openMenu, setOpenMenu] = useState(null)

  const fetchAll = useCallback(async () => {
    try {
      const params = {}
      if (statusFilter === 'overdue') params.overdue = true
      else if (statusFilter) params.status = statusFilter
      const [taskRes, workloadRes] = await Promise.all([
        getTasksReport(params),
        getWorkload()
      ])
      setTasks(taskRes.data.tasks || [])
      setMembers(workloadRes.data.members || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [statusFilter])

  useEffect(() => { fetchAll() }, [fetchAll])

  const handleStatusFilter = (value) => {
    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('status')
    nextParams.delete('overdue')
    if (value === 'overdue') nextParams.set('overdue', 'true')
    else if (value) nextParams.set('status', value)
    setSearchParams(nextParams)
  }

  const filtered = tasks.filter(t =>
    t.task_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.client_name?.toLowerCase().includes(search.toLowerCase()) ||
    t.member_name?.toLowerCase().includes(search.toLowerCase())
  )

  const openAction = (taskId, type) => {
    setActiveAction({ taskId, type })
    setActionValue('')
    setOpenMenu(null)
  }

  const closeAction = () => {
    setActiveAction(null)
    setActionValue('')
  }

  const handleAction = async () => {
    if (!activeAction) return
    const { taskId, type } = activeAction

    if (!actionValue) {
      toast.error('Please select a value')
      return
    }

    setSubmitting(true)
    try {
      if (type === 'reassign') {
        await reassignTask(taskId, actionValue)
        toast.success('Task reassigned — all parties notified')
      } else if (type === 'priority') {
        const response = await updateTaskPriority(taskId, actionValue)
        toast.success(`${response.data.message} — assigned member notified`)
      } else if (type === 'eta') {
        await updateTaskETA(taskId, actionValue)
        toast.success('Deadline updated — SLA recalculated')
      }
      closeAction()
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Action failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Layout title="All Tasks">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">All Tasks</h2>
          <p className="text-sm text-gray-500 mt-0.5">{tasks.length} total</p>
        </div>
        <button
          onClick={() => navigate('/superadmin/assign')}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-green-700 transition font-medium"
        >
          <Plus size={16} />
          Assign Task
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 mb-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search tasks, clients, members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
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

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        {loading ? <Spinner /> : filtered.length === 0 ? (
          <EmptyState title="No tasks found" />
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Task</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Member</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Admin</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Client</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Questions</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Deadline</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500">Status</th>
                <th className="px-5 py-3 text-xs font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(task => (
                <Fragment key={task.id}>
                  <tr
                    className={`border-b border-gray-50 hover:bg-gray-50 transition ${
                      activeAction?.taskId === task.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <td
                      className="px-5 py-3.5 cursor-pointer"
                      onClick={() => navigate(`/superadmin/tasks/${task.id}`)}
                    >
                      <p className="text-sm font-medium text-gray-900">{task.task_name}</p>
                      <p className="text-xs text-gray-400">{formatDate(task.created_at)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-gray-700">{task.member_name}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-700">{task.assigned_by_name}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-700">{task.client_name}</td>
                    <td className="px-5 py-3.5 text-sm text-gray-700">{task.question_count}</td>
                    <td className="px-5 py-3.5">
                      <SLABadge eta={task.eta} status={task.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge type={task.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      {task.status !== 'approved' && (
                        <div className="relative">
                          <button
                            onClick={() => setOpenMenu(openMenu === task.id ? null : task.id)}
                            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                          >
                            <MoreVertical size={16} />
                          </button>

                          {/* Dropdown menu */}
                          {openMenu === task.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setOpenMenu(null)} />
                              <div className="absolute right-0 top-8 bg-white border border-gray-100 rounded-xl shadow-lg z-20 w-44 overflow-hidden">
                                <button
                                  onClick={() => openAction(task.id, 'reassign')}
                                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition text-left"
                                >
                                  <UserCheck size={14} className="text-indigo-500" />
                                  Reassign member
                                </button>
                                <button
                                  onClick={() => openAction(task.id, 'priority')}
                                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition text-left"
                                >
                                  <Flag size={14} className="text-orange-500" />
                                  Change priority
                                </button>
                                <button
                                  onClick={() => openAction(task.id, 'eta')}
                                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition text-left"
                                >
                                  <Calendar size={14} className="text-blue-500" />
                                  Change deadline
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>

                  {/* Inline action panel */}
                  {activeAction?.taskId === task.id && (
                    <tr key={`action-${task.id}`}>
                      <td colSpan={8} className="px-5 py-0">
                        <div className="my-2 p-4 bg-blue-50 border border-blue-100 rounded-xl">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-sm font-semibold text-gray-900">
                              {activeAction.type === 'reassign' && '👤 Reassign task'}
                              {activeAction.type === 'priority' && '🚩 Change priority'}
                              {activeAction.type === 'eta' && '📅 Change deadline'}
                              <span className="ml-2 text-xs text-gray-400 font-normal">— {task.task_name}</span>
                            </p>
                            <button onClick={closeAction} className="text-gray-400 hover:text-gray-600">
                              <X size={16} />
                            </button>
                          </div>

                          {/* Reassign */}
                          {activeAction.type === 'reassign' && (
                            <div>
                              <p className="text-xs text-gray-500 mb-2">
                                Currently assigned to <strong>{task.member_name}</strong>. Select new member:
                              </p>
                              <div className="grid grid-cols-3 gap-2 mb-3">
                                {members
                                  .filter(m => m.name !== task.member_name)
                                  .map(m => (
                                    <div
                                      key={m.id}
                                      onClick={() => setActionValue(String(m.id))}
                                      className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
                                        actionValue === String(m.id)
                                          ? 'bg-indigo-600 border-indigo-600 text-white'
                                          : 'bg-white border-gray-200 hover:border-indigo-300'
                                      }`}
                                    >
                                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 ${
                                        actionValue === String(m.id) ? 'bg-white text-indigo-600' : 'bg-indigo-100 text-indigo-600'
                                      }`}>
                                        {m.name.charAt(0)}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium truncate">{m.name}</p>
                                        <p className={`text-xs ${actionValue === String(m.id) ? 'text-indigo-200' : 'text-gray-400'}`}>
                                          {m.pending_questions} Qs pending
                                        </p>
                                      </div>
                                    </div>
                                  ))
                                }
                              </div>
                              <p className="text-xs text-indigo-600 mb-3">
                                Old member, new member and admin will all be notified
                              </p>
                            </div>
                          )}

                          {/* Priority */}
                          {activeAction.type === 'priority' && (
                            <div className="mb-3">
                              <p className="text-xs text-gray-500 mb-2">
                                Current priority: <strong className="capitalize">{task.priority}</strong>. Select new:
                              </p>
                              <div className="flex gap-2">
                                {[
                                  { value: 'high', label: '🔴 Urgent', color: 'border-red-200 text-red-700 bg-red-50 hover:bg-red-100' },
                                  { value: 'medium', label: '🟡 Normal', color: 'border-yellow-200 text-yellow-700 bg-yellow-50 hover:bg-yellow-100' },
                                  { value: 'low', label: '🟢 Low', color: 'border-green-200 text-green-700 bg-green-50 hover:bg-green-100' },
                                ].map(p => (
                                  <button
                                    key={p.value}
                                    type="button"
                                    onClick={() => setActionValue(p.value)}
                                    className={`flex-1 py-2 text-sm rounded-lg border-2 font-medium transition ${
                                      actionValue === p.value
                                        ? p.color + ' ring-2 ring-offset-1 ring-blue-400'
                                        : p.color
                                    }`}
                                  >
                                    {p.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* ETA */}
                          {activeAction.type === 'eta' && (
                            <div className="mb-3">
                              <p className="text-xs text-gray-500 mb-2">
                                Current deadline: <strong>{formatDate(task.eta)}</strong>. Set new deadline:
                              </p>
                              <input
                                type="datetime-local"
                                value={actionValue}
                                onChange={(e) => setActionValue(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                              />
                              {actionValue && (
                                <p className="text-xs text-blue-600 mt-1">
                                  New SLA: {Math.ceil((new Date(actionValue) - new Date()) / (1000 * 60 * 60 * 24))} days · Member and admin will be notified
                                </p>
                              )}
                            </div>
                          )}

                          {/* Confirm / Cancel */}
                          <div className="flex gap-2">
                            <button
                              onClick={closeAction}
                              className="px-4 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={handleAction}
                              disabled={submitting || !actionValue}
                              className="px-4 py-2 text-sm text-white bg-primary rounded-lg hover:bg-green-700 transition font-medium disabled:opacity-60"
                            >
                              {submitting ? 'Saving...' : 'Confirm'}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Layout>
  )
}

export default SuperAdminTasks

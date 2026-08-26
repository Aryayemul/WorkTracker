import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import { getTaskById, reassignTask, updateTaskPriority } from '../../api/tasks.api'
import { getWorkload } from '../../api/tasks.api'
import { getTaskSubmissions } from '../../api/submissions.api'
import { getTaskReviews } from '../../api/reviews.api'
import Badge from '../../components/ui/Badge'
import SLABadge from '../../components/tasks/SLABadge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { formatDateTime } from '../../utils/formatDate'
import {
  ArrowLeft, Download, FileSpreadsheet,
  CheckCircle, XCircle, Clock,
  MessageSquare, UserCheck, Flag
} from 'lucide-react'
import toast from 'react-hot-toast'

const PRIORITIES = [
  { value: 'high', label: '🔴 Urgent', color: 'text-red-600 bg-red-50 border-red-200' },
  { value: 'medium', label: '🟡 Normal', color: 'text-yellow-600 bg-yellow-50 border-yellow-200' },
  { value: 'low', label: '🟢 Low', color: 'text-green-600 bg-green-50 border-green-200' },
]

const SuperAdminTaskDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [reviews, setReviews] = useState([])
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [reassigning, setReassigning] = useState(false)
  const [updatingPriority, setUpdatingPriority] = useState(false)
  const [selectedMember, setSelectedMember] = useState('')
  const [selectedPriority, setSelectedPriority] = useState('')
  const [showReassign, setShowReassign] = useState(false)
  const [showPriority, setShowPriority] = useState(false)

  const fetchAll = async () => {
    try {
      const [taskRes, subRes, revRes, workloadRes] = await Promise.all([
        getTaskById(id),
        getTaskSubmissions(id),
        getTaskReviews(id),
        getWorkload()
      ])
      setTask(taskRes.data)
      setSubmissions(subRes.data.submissions || [])
      setReviews(revRes.data.reviews || [])
      setMembers(workloadRes.data.members || [])
      setSelectedPriority(taskRes.data.priority || 'medium')
    } catch (err) {
      toast.error('Failed to load task')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [id])

  const handleReassign = async () => {
    if (!selectedMember) {
      toast.error('Please select a member')
      return
    }
    if (selectedMember === String(task.assigned_to)) {
      toast.error('Task is already assigned to this member')
      return
    }

    setReassigning(true)
    try {
      await reassignTask(id, selectedMember)
      toast.success('Task reassigned successfully — all parties notified')
      setShowReassign(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reassign')
    } finally {
      setReassigning(false)
    }
  }

  const handlePriorityUpdate = async (priority) => {
    setUpdatingPriority(true)
    try {
      const response = await updateTaskPriority(id, priority)
      setTask(currentTask => ({ ...currentTask, ...response.data.task }))
      setSelectedPriority(priority)
      toast.success(`${response.data.message} — assigned member notified`)
      setShowPriority(false)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update priority')
    } finally {
      setUpdatingPriority(false)
    }
  }

  if (loading) return <Layout title="Task Detail"><Spinner /></Layout>
  if (!task) return <Layout title="Task Detail"><EmptyState title="Task not found" /></Layout>

  const otherMembers = members.filter(m => String(m.id) !== String(task.assigned_to))

  return (
    <Layout title="Task Detail">
      <div className="max-w-4xl mx-auto">

        {/* Back */}
        <button
          onClick={() => navigate('/superadmin/tasks')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5 transition"
        >
          <ArrowLeft size={16} />
          Back to all tasks
        </button>

        {/* Task header */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{task.task_name}</h2>
              <p className="text-sm text-gray-500 mt-1">
                Client: {task.client_name} · Assigned by: {task.assigned_by_name}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge type={task.priority} />
              <Badge type={task.status} />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 mb-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Assigned to</p>
              <p className="text-sm font-medium text-gray-900">{task.assigned_to_name}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Questions</p>
              <p className="text-sm font-medium text-gray-900">{task.question_count} ({task.question_type})</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Deadline</p>
              <p className="text-sm font-medium text-gray-900">{formatDateTime(task.eta)}</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">SLA</p>
              <SLABadge eta={task.eta} status={task.status} />
            </div>
          </div>

          {task.description && (
            <div className="p-3 bg-blue-50 rounded-lg mb-4">
              <p className="text-xs text-gray-500 mb-1">Description</p>
              <p className="text-sm text-gray-700">{task.description}</p>
            </div>
          )}

          {task.requirement_file && (
            <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-100 mb-4">
              <FileSpreadsheet size={18} className="text-green-600" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">Requirement File</p>
              </div>
              <a
                href={task.requirement_file}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-green-700 bg-green-100 px-3 py-1.5 rounded-lg hover:bg-green-200 transition font-medium"
              >
                <Download size={13} />
                Download
              </a>
            </div>
          )}

          {/* ── Super Admin Controls ── */}
          <div className="border-t border-gray-100 pt-4 mt-2">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-3">Super Admin Controls</p>
            <div className="flex gap-3">

              {/* Reassign button */}
              <button
                onClick={() => { setShowReassign(!showReassign); setShowPriority(false) }}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 text-sm rounded-lg hover:bg-indigo-100 transition font-medium"
              >
                <UserCheck size={15} />
                Reassign Task
              </button>

              {/* Priority override button */}
              <button
                onClick={() => { setShowPriority(!showPriority); setShowReassign(false) }}
                className="flex items-center gap-2 px-4 py-2 bg-orange-50 text-orange-700 border border-orange-200 text-sm rounded-lg hover:bg-orange-100 transition font-medium"
              >
                <Flag size={15} />
                Override Priority
              </button>
            </div>

            {/* Reassign panel */}
            {showReassign && (
              <div className="mt-4 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                <p className="text-sm font-medium text-gray-900 mb-3">
                  Reassign from <strong>{task.assigned_to_name}</strong> to:
                </p>
                <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
                  {otherMembers.map(m => (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMember(String(m.id))}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition ${
                        selectedMember === String(m.id)
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-white border-gray-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${
                          selectedMember === String(m.id) ? 'bg-white text-indigo-600' : 'bg-indigo-100 text-indigo-600'
                        }`}>
                          {m.name.charAt(0)}
                        </div>
                        <span className="text-sm font-medium">{m.name}</span>
                      </div>
                      <span className={`text-xs ${selectedMember === String(m.id) ? 'text-indigo-200' : 'text-gray-400'}`}>
                        {m.pending_questions} Qs pending
                      </span>
                    </div>
                  ))}
                  {otherMembers.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">No other members available</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowReassign(false)}
                    className="flex-1 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleReassign}
                    disabled={reassigning || !selectedMember}
                    className="flex-1 py-2 text-sm text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition font-medium disabled:opacity-60"
                  >
                    {reassigning ? 'Reassigning...' : 'Confirm Reassign'}
                  </button>
                </div>
                <p className="text-xs text-indigo-600 mt-2 text-center">
                  Old member, new member and admin will all be notified
                </p>
              </div>
            )}

            {/* Priority override panel */}
            {showPriority && (
              <div className="mt-4 p-4 bg-orange-50 border border-orange-100 rounded-xl">
                <p className="text-sm font-medium text-gray-900 mb-3">
                  Override priority (currently: <strong className="capitalize">{task.priority}</strong>)
                </p>
                <div className="flex gap-2 mb-3">
                  {PRIORITIES.map(p => (
                    <button
                      key={p.value}
                      onClick={() => handlePriorityUpdate(p.value)}
                      disabled={updatingPriority || selectedPriority === p.value}
                      className={`flex-1 py-2.5 text-sm rounded-lg border font-medium transition ${
                        selectedPriority === p.value
                          ? p.color + ' opacity-60 cursor-not-allowed'
                          : p.color + ' hover:opacity-80'
                      }`}
                    >
                      {p.label}
                      {selectedPriority === p.value && ' ✓'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-orange-600 text-center">
                  This overrides the auto-calculated priority based on deadline
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Submission history */}
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Submission History
            <span className="ml-2 text-xs text-gray-400 font-normal">{submissions.length} round(s)</span>
          </h3>

          {submissions.length === 0
            ? <EmptyState title="No submissions yet" description="Member hasn't submitted yet" />
            : (
              <div className="space-y-3">
                {submissions.map((sub) => {
                  const review = reviews.find(r => r.submission_id === sub.id)
                  return (
                    <div key={sub.id} className="border border-gray-100 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 text-xs font-semibold">
                            R{sub.round_number}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">Round {sub.round_number}</p>
                            <p className="text-xs text-gray-400">{formatDateTime(sub.submitted_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {review ? (
                            review.result === 'approved'
                              ? <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-1 rounded-lg"><CheckCircle size={12} /> Approved</span>
                              : <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-lg"><XCircle size={12} /> Changes Needed</span>
                          ) : (
                            <span className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg"><Clock size={12} /> Pending Review</span>
                          )}
                          <a
                            href={sub.file_path}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition"
                          >
                            <Download size={13} />
                            Download
                          </a>
                        </div>
                      </div>

                      {sub.note && (
                        <div className="mt-2 p-2.5 bg-gray-50 rounded-lg">
                          <p className="text-xs text-gray-500 mb-0.5">Member note:</p>
                          <p className="text-sm text-gray-700">{sub.note}</p>
                        </div>
                      )}

                      {review?.feedback && (
                        <div className="mt-2 p-2.5 bg-red-50 rounded-lg border border-red-100">
                          <p className="text-xs text-red-500 mb-0.5 flex items-center gap-1">
                            <MessageSquare size={11} /> Reviewer feedback:
                          </p>
                          <p className="text-sm text-gray-700">{review.feedback}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          }
        </div>
      </div>
    </Layout>
  )
}

export default SuperAdminTaskDetail

import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import { getTaskById, updateTaskStatus } from '../../api/tasks.api'
import { submitTask, getTaskSubmissions } from '../../api/submissions.api'
import { getTaskReviews } from '../../api/reviews.api'
import Badge from '../../components/ui/Badge'
import SLABadge from '../../components/tasks/SLABadge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { formatDateTime } from '../../utils/formatDate'
import {
  ArrowLeft,
  Upload,
  X,
  Download,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Play
} from 'lucide-react'
import toast from 'react-hot-toast'

const MemberTaskDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [task, setTask] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [file, setFile] = useState(null)
  const [note, setNote] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [showSubmitForm, setShowSubmitForm] = useState(false)

  const fetchAll = async () => {
    try {
      setLoading(true)

      const [taskRes, subRes, revRes] = await Promise.all([
        getTaskById(id),
        getTaskSubmissions(id),
        getTaskReviews(id)
      ])

      setTask(taskRes.data)
      setSubmissions(subRes.data.submissions || [])
      setReviews(revRes.data.reviews || [])
    } catch (err) {
      toast.error('Failed to load task')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAll()
  }, [id])

  const isExcelFile = (selectedFile) => {
    const fileName = selectedFile.name.toLowerCase()
    return fileName.endsWith('.xlsx') || fileName.endsWith('.xls')
  }

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0]

    if (!selected) return

    if (!isExcelFile(selected)) {
      toast.error('Only Excel files allowed')
      return
    }

    setFile(selected)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)

    const dropped = e.dataTransfer.files?.[0]

    if (!dropped) return

    if (!isExcelFile(dropped)) {
      toast.error('Only Excel files allowed')
      return
    }

    setFile(dropped)
  }

  const handleStartTask = async () => {
    try {
      await updateTaskStatus(id, 'inprogress')
      toast.success('Task marked as in progress')
      fetchAll()
    } catch (err) {
      toast.error('Failed to update status')
    }
  }

  const handleSubmit = async () => {
    if (!file) {
      toast.error('Please select an Excel file')
      return
    }

    setSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('file', file)

      if (note.trim()) {
        formData.append('note', note.trim())
      }

      await submitTask(id, formData)

      toast.success('Submitted successfully! Awaiting review.')
      setFile(null)
      setNote('')
      setShowSubmitForm(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <Layout title="Task Detail">
        <Spinner />
      </Layout>
    )
  }

  if (!task) {
    return (
      <Layout title="Task Detail">
        <EmptyState title="Task not found" />
      </Layout>
    )
  }

  const canSubmit = ['pending', 'inprogress', 'changes_needed'].includes(task.status)
  const latestReview = reviews[reviews.length - 1]
  const latestSubmission = submissions[submissions.length - 1]

  return (
    <Layout title="Task Detail">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/member/tasks')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5 transition"
        >
          <ArrowLeft size={16} />
          Back to my tasks
        </button>

        <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                {task.task_name}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Client: {task.client_name}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge type={task.priority} />
              <Badge type={task.status} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Questions</p>
              <p className="text-sm font-medium">
                {task.question_count} ({Array.isArray(task.question_type) ? task.question_type.join(', ') : task.question_type})
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Deadline</p>
              <p className="text-sm font-medium">
                {formatDateTime(task.eta)}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">SLA</p>
              <SLABadge
                eta={task.eta}
                status={task.status}
                submittedAt={latestSubmission?.submitted_at || task.latest_submission_at}
              />
            </div>
          </div>

          {task.description && (
            <div className="p-3 bg-blue-50 rounded-lg mb-4">
              <p className="text-xs text-gray-500 mb-1">Description</p>
              <p className="text-sm text-gray-700">{task.description}</p>
            </div>
          )}

          {task.requirement_file && (
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg border border-orange-100">
              <FileSpreadsheet size={18} className="text-orange-600" />

              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">
                  Requirement File
                </p>
                <p className="text-xs text-gray-500">
                  Download to see topics and guidelines
                </p>
              </div>

              <a
                href={task.requirement_file}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-orange-700 bg-orange-100 px-3 py-1.5 rounded-lg hover:bg-orange-200 transition font-medium"
              >
                <Download size={13} />
                Download
              </a>
            </div>
          )}

          {task.status === 'changes_needed' && latestReview?.feedback && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-xs font-semibold text-red-600 mb-1 flex items-center gap-1">
                <MessageSquare size={12} />
                Reviewer Feedback — Changes Required
              </p>
              <p className="text-sm text-gray-700">{latestReview.feedback}</p>
            </div>
          )}

          <div className="mt-4 flex gap-3">
            {task.status === 'pending' && (
              <button
                onClick={handleStartTask}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition font-medium"
              >
                <Play size={15} />
                Start Task
              </button>
            )}

            {canSubmit && (
              <button
                onClick={() => setShowSubmitForm((prev) => !prev)}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-orange-600 transition font-medium"
              >
                <Upload size={15} />
                {task.status === 'changes_needed' ? 'Resubmit' : 'Submit Work'}
              </button>
            )}
          </div>
        </div>

        {showSubmitForm && canSubmit && (
          <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">
              {task.status === 'changes_needed'
                ? 'Resubmit Revised File'
                : 'Submit Your Work'}
            </h3>

            {file ? (
              <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-lg mb-4">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet size={20} className="text-orange-600" />

                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setFile(null)}
                  className="text-gray-400 hover:text-red-500"
                >
                  <X size={18} />
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById('submit-file')?.click()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition mb-4 ${
                  dragOver
                    ? 'border-primary bg-primary/5'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Upload size={24} className="text-gray-300 mx-auto mb-2" />

                <p className="text-sm text-gray-500">
                  Drag & drop or{' '}
                  <span className="text-primary font-medium">browse</span>
                </p>

                <p className="text-xs text-gray-400 mt-1">
                  .xlsx or .xls only
                </p>

                <input
                  id="submit-file"
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Note to reviewer (optional)
              </label>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any notes or comments for the reviewer..."
                rows={3}
                className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowSubmitForm(false)
                  setFile(null)
                  setNote('')
                }}
                className="px-4 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                Cancel
              </button>

              <button
                onClick={handleSubmit}
                disabled={submitting || !file}
                className="flex-1 py-2 text-sm text-white bg-primary rounded-lg hover:bg-orange-600 transition font-medium disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit for Review'}
              </button>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Submission History
            <span className="ml-2 text-xs text-gray-400 font-normal">
              {submissions.length} round(s)
            </span>
          </h3>

          {submissions.length === 0 ? (
            <EmptyState
              title="No submissions yet"
              description="Submit your work above"
            />
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => {
                const review = reviews.find((r) => r.submission_id === sub.id)

                return (
                  <div
                    key={sub.id}
                    className="border border-gray-100 rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 text-xs font-semibold">
                          R{sub.round_number}
                        </div>

                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            Round {sub.round_number}
                          </p>
                          <p className="text-xs text-gray-400">
                            {formatDateTime(sub.submitted_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {review ? (
                          review.result === 'approved' ? (
                            <span className="flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded-lg font-medium">
                              <CheckCircle size={12} />
                              Approved
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-lg font-medium">
                              <XCircle size={12} />
                              Changes Needed
                            </span>
                          )
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg font-medium">
                            <Clock size={12} />
                            Awaiting Review
                          </span>
                        )}

                        <a
                          href={sub.file_path}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-2 py-1.5 rounded-lg hover:bg-gray-200 transition"
                        >
                          <Download size={12} />
                          Download
                        </a>
                      </div>
                    </div>

                    {sub.note && (
                      <div className="mt-2 p-2.5 bg-gray-50 rounded-lg">
                        <p className="text-xs text-gray-500 mb-0.5">
                          Your note:
                        </p>
                        <p className="text-sm text-gray-700">{sub.note}</p>
                      </div>
                    )}

                    {review?.feedback && (
                      <div className="mt-2 p-2.5 bg-red-50 rounded-lg border border-red-100">
                        <p className="text-xs text-red-500 mb-0.5 flex items-center gap-1">
                          <MessageSquare size={11} />
                          Reviewer feedback:
                        </p>
                        <p className="text-sm text-gray-700">
                          {review.feedback}
                        </p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}

export default MemberTaskDetail

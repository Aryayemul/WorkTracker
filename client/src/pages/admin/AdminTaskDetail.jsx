import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Layout from '../../components/layout/Layout'
import { getTaskById } from '../../api/tasks.api'
import { getTaskSubmissions } from '../../api/submissions.api'
import { getTaskReviews } from '../../api/reviews.api'
import Badge from '../../components/ui/Badge'
import SLABadge from '../../components/tasks/SLABadge'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { formatDateTime } from '../../utils/formatDate'
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  MessageSquare,
  CheckCircle,
  XCircle,
  Clock
} from 'lucide-react'
import toast from 'react-hot-toast'

const AdminTaskDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const [task, setTask] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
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

    fetchAll()
  }, [id])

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

  const latestSubmission = submissions[submissions.length - 1]

  return (
    <Layout title="Task Detail">
      <div className="max-w-4xl mx-auto">
        {/* Back */}
        <button
          type="button"
          onClick={() => navigate('/admin/tasks')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-5 transition"
        >
          <ArrowLeft size={16} />
          Back to tasks
        </button>

        {/* Task header */}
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

          <div className="grid grid-cols-4 gap-4">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Assigned To</p>
              <p className="text-sm font-medium text-gray-900">
                {task.assigned_to_name}
              </p>
            </div>

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Questions</p>
              <p className="text-sm font-medium text-gray-900">
                {task.question_count} ({Array.isArray(task.question_type) ? task.question_type.join(', ') : task.question_type})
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

            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">Deadline</p>
              <p className="text-sm font-medium text-gray-900">
                {formatDateTime(task.eta)}
              </p>
            </div>
          </div>

          {task.description && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">Description</p>
              <p className="text-sm text-gray-700">{task.description}</p>
            </div>
          )}

          {task.requirement_file && (
            <div className="mt-4 flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
              <FileSpreadsheet size={18} className="text-orange-600" />

              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">
                  Requirement File
                </p>
                <p className="text-xs text-gray-500">
                  Admin uploaded requirement document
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

          {/* Review button */}
          {task.status === 'under_review' && submissions.length > 0 && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() =>
                  navigate(`/admin/review/${submissions[submissions.length - 1].id}`)
                }
                className="w-full py-2.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition font-medium"
              >
                Review Latest Submission
              </button>
            </div>
          )}
        </div>

        {/* Submission history */}
        <div className="bg-white rounded-xl border border-gray-100 p-6 mb-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Submission History
            <span className="ml-2 text-xs text-gray-400 font-normal">
              {submissions.length} round(s)
            </span>
          </h3>

          {submissions.length === 0 ? (
            <EmptyState
              title="No submissions yet"
              description="Member hasn't submitted yet"
            />
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => {
                const review = reviews.find(
                  (r) => String(r.submission_id) === String(sub.id)
                )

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
                            <span className="flex items-center gap-1 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded-lg">
                              <CheckCircle size={12} />
                              Approved
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 px-2 py-1 rounded-lg">
                              <XCircle size={12} />
                              Changes Needed
                            </span>
                          )
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg">
                            <Clock size={12} />
                            Pending Review
                          </span>
                        )}

                        <a
                          href={sub.file_path}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1 text-xs text-gray-600 bg-gray-100 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Download size={13} />
                          Download
                        </a>
                      </div>
                    </div>

                    {sub.note && (
                      <div className="mt-2 p-2.5 bg-gray-50 rounded-lg">
                        <p className="text-xs text-gray-500 mb-0.5">
                          Member note:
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

export default AdminTaskDetail

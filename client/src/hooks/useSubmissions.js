import { useCallback, useEffect, useState } from 'react'
import { getTaskSubmissions } from '../api/submissions.api'

export default function useSubmissions(taskId) {
  const [submissions, setSubmissions] = useState([])
  const [isLoading, setIsLoading] = useState(Boolean(taskId))
  const [error, setError] = useState(null)

  const fetchSubmissions = useCallback(async () => {
    if (!taskId) {
      setSubmissions([])
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const { data } = await getTaskSubmissions(taskId)
      setSubmissions(data?.submissions ?? data ?? [])
    } catch (requestError) {
      setError(requestError)
    } finally {
      setIsLoading(false)
    }
  }, [taskId])

  useEffect(() => {
    fetchSubmissions()
  }, [fetchSubmissions])

  return { submissions, isLoading, error, refetch: fetchSubmissions }
}

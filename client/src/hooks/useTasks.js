import { useCallback, useEffect, useState } from 'react'
import { getTasks } from '../api/tasks.api'

export default function useTasks(params) {
  const [tasks, setTasks] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchTasks = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const { data } = await getTasks(params)
      setTasks(data?.tasks ?? data ?? [])
    } catch (requestError) {
      setError(requestError)
    } finally {
      setIsLoading(false)
    }
  }, [params])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  return { tasks, isLoading, error, refetch: fetchTasks }
}

import { useCallback, useEffect, useState } from 'react'
import { getNotifications } from '../api/notifications.api'

export default function useNotifications(params) {
  const [notifications, setNotifications] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const { data } = await getNotifications(params)
      setNotifications(data?.notifications ?? data ?? [])
    } catch (requestError) {
      setError(requestError)
    } finally {
      setIsLoading(false)
    }
  }, [params])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  return { notifications, isLoading, error, refetch: fetchNotifications }
}

import { useQuery } from '@tanstack/react-query'
import { contentApi } from '@/api'

export function usePendingCount() {
  const { data } = useQuery({
    queryKey: ['pending-count'],
    queryFn: contentApi.pendingCount,
    refetchInterval: 30_000,
    staleTime: 25_000,
  })
  return data ?? 0
}

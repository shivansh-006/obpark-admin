import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

interface CustomerStats {
  totalCustomers: number
  newCustomers: number
}

export function useCustomerStats() {
  return useQuery({
    queryKey: ['admin', 'customers', 'stats'],
    queryFn: async (): Promise<CustomerStats> => {
      const count = await api.get<number>('/admin/customers/count')
      return {
        totalCustomers: typeof count === 'number' ? count : 0,
        newCustomers: 0,
      }
    },
  })
}
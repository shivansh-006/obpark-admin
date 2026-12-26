import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface TransactionSummary {
  totalRevenue: number
  completed: number
  pending: number
  failed: number
  cancelled?: number
  refunded?: number
}

export function useTransactionSummary() {
  return useQuery({
    queryKey: ['admin', 'transactions', 'summary'],
    queryFn: () => api.get<TransactionSummary>('/admin/transactions/summary'),
  })
}

export function useTransactions() {
  return useQuery({
    queryKey: ['admin', 'transactions'],
    queryFn: () => api.get<{ transactions: any[]; total: number }>('/admin/transactions'),
  })
}

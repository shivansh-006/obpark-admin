'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import {
  Layers,
  RefreshCw,
  AlertOctagon,
  CheckCircle,
  Clock,
  Activity,
  Trash2,
  RotateCcw,
  Eye,
  X,
} from 'lucide-react'

interface OutboxJob {
  id: string
  eventType: string
  entityId: string
  correlationId?: string
  payload: Record<string, any>
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  attempts: number
  maxAttempts: number
  lastError?: string
  scheduledFor: string
  processedAt?: string
  createdAt: string
  updatedAt: string
}

interface QueueStats {
  pending: number
  processing: number
  completed: number
  failed: number
  total: number
}

export default function QueuesPage() {
  const queryClient = useQueryClient()
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [eventTypeFilter, setEventTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selectedJob, setSelectedJob] = useState<OutboxJob | null>(null)
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Fetch Queue Stats
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<QueueStats>({
    queryKey: ['admin', 'queues', 'stats'],
    queryFn: () => api.get('/admin/queues/stats'),
    refetchInterval: 5000,
  })

  // Fetch Jobs List
  const { data: jobsData, isLoading, refetch: refetchJobs } = useQuery<{
    jobs: OutboxJob[]
    total: number
    page: number
    limit: number
    totalPages: number
  }>({
    queryKey: ['admin', 'queues', 'jobs', statusFilter, eventTypeFilter, page],
    queryFn: () => {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (eventTypeFilter.trim()) params.set('eventType', eventTypeFilter.trim())
      params.set('page', page.toString())
      params.set('limit', '20')
      return api.get(`/admin/queues/jobs?${params.toString()}`)
    },
    refetchInterval: 5000,
  })

  // Mutation: Retry Single Job
  const retryMutation = useMutation({
    mutationFn: (id: string) => api.post(`/admin/queues/retry/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'queues'] })
      setFeedbackMsg({ type: 'success', text: 'Job rescheduled for immediate execution.' })
      setTimeout(() => setFeedbackMsg(null), 3000)
    },
    onError: (err: any) => {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Failed to retry job.' })
    },
  })

  // Mutation: Retry All Failed Jobs
  const retryAllMutation = useMutation({
    mutationFn: () => api.post('/admin/queues/retry-all'),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'queues'] })
      setFeedbackMsg({
        type: 'success',
        text: `Rescheduled ${data?.rescheduled ?? 'all'} dead-letter jobs for processing.`,
      })
      setTimeout(() => setFeedbackMsg(null), 3000)
    },
    onError: (err: any) => {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Failed to retry dead-letter jobs.' })
    },
  })

  // Mutation: Purge Job
  const purgeMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/queues/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'queues'] })
      setFeedbackMsg({ type: 'success', text: 'Job successfully purged from queue.' })
      setTimeout(() => setFeedbackMsg(null), 3000)
    },
    onError: (err: any) => {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Failed to purge job.' })
    },
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-[#E99A35]/15 text-[#E99A35] border-[#E99A35]/30'
      case 'PROCESSING':
        return 'bg-[#D5E24A]/35 text-[#2A2720] border-[#A3B197]'
      case 'COMPLETED':
        return 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
      case 'FAILED':
        return 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30 font-bold'
      default:
        return 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/50'
    }
  }

  const jobs = jobsData?.jobs || []

  return (
    <div className="min-h-screen bg-[#D0DDD4]">
      <Header title="Event Queues" />

      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl border border-[#A3B197]/60 shadow-xs">
          <div>
            <h1 className={`${microgrammaBold.className} text-2xl font-bold text-[#2A2720] tracking-tight flex items-center gap-3`}>
              <Layers className="w-7 h-7 text-[#2A2720]" />
              Transactional Outbox & Event Queues
            </h1>
            <p className="text-xs text-[#78857F] mt-1">
              Section 9.1: Background outbox publisher, exponential backoff retries, and dead-letter queue (DLQ) controls.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                refetchStats()
                refetchJobs()
              }}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#2A2720] bg-[#EAF2EF] border border-[#A3B197] rounded-xl hover:bg-[#D0DDD4]/50 shadow-xs transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>

            <button
              onClick={() => {
                if (confirm('Retry all failed dead-letter jobs now?')) {
                  retryAllMutation.mutate()
                }
              }}
              disabled={retryAllMutation.isPending || !stats?.failed}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#D94B45] rounded-xl hover:bg-[#C03D37] shadow-xs transition-all disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retry All Dead-Letter ({stats?.failed ?? 0})
            </button>
          </div>
        </div>

        {feedbackMsg && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between ${
              feedbackMsg.type === 'success'
                ? 'bg-[#23865A]/12 border-[#23865A]/30 text-[#23865A]'
                : 'bg-[#D94B45]/12 border-[#D94B45]/30 text-[#D94B45]'
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button onClick={() => setFeedbackMsg(null)} className="text-xs hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* KPI Stats Cards — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <KpiCard
            title="Pending Outbox"
            value={stats?.pending ?? 0}
            icon={Clock}
            variant="amber"
            isLoading={statsLoading}
            subtitle="Awaiting dispatch"
          />

          <KpiCard
            title="Processing"
            value={stats?.processing ?? 0}
            icon={Activity}
            isLoading={statsLoading}
            subtitle="Active worker runs"
          />

          <KpiCard
            title="Completed"
            value={stats?.completed ?? 0}
            icon={CheckCircle}
            variant="emerald"
            isLoading={statsLoading}
            subtitle="Successfully delivered"
          />

          <KpiCard
            title="Dead-Letter Queue"
            value={stats?.failed ?? 0}
            icon={AlertOctagon}
            variant="rose"
            isLoading={statsLoading}
            subtitle="Exhausted retries"
          />
        </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-[#A3B197]/60 shadow-xs overflow-hidden">
        {/* Filter Bar */}
        <div className="p-4 border-b border-[#A3B197]/40 bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex gap-1.5 overflow-x-auto text-xs w-full md:w-auto bg-[#EAF2EF] p-1.5 rounded-2xl border border-[#A3B197]/60">
            {['ALL', 'FAILED', 'PENDING', 'PROCESSING', 'COMPLETED'].map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status)
                  setPage(1)
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  statusFilter === status
                    ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                    : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
                }`}
              >
                {status === 'ALL' ? 'All Events' : status === 'FAILED' ? 'Dead-Letter (Failed)' : status}
              </button>
            ))}
          </div>

          <div className="w-full md:w-72">
            <input
              type="text"
              placeholder="Filter by event type (e.g. ORDER_CONFIRMED)..."
              value={eventTypeFilter}
              onChange={(e) => {
                setEventTypeFilter(e.target.value)
                setPage(1)
              }}
              className="w-full px-3.5 py-2 text-xs text-[#263431] placeholder:text-[#78857F] bg-white border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
            />
          </div>
        </div>

        {/* Events Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#A3B197]/60 bg-[#EAF2EF] text-[#2A2720] font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 font-semibold">Event Type</th>
                <th className="py-3 px-4 font-semibold">Entity ID</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Attempts</th>
                <th className="py-3 px-4 font-semibold">Last Error / Message</th>
                <th className="py-3 px-4 font-semibold">Created / Scheduled</th>
                <th className="py-3 px-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#A3B197]/30 font-normal">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#78857F]">
                    Loading background queue jobs...
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[#78857F]">
                    No events found in this view.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-[#EAF2EF]/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-[#263431]">
                      <span className="px-2.5 py-1 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 text-[#2A2720] font-mono font-semibold text-[11px]">
                        {job.eventType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#263431] font-mono">
                      {job.entityId}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded text-[10px] uppercase border ${getStatusBadge(
                          job.status,
                        )}`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      <span className={job.attempts >= job.maxAttempts ? 'text-[#D94B45] font-bold' : 'text-[#263431]'}>
                        {job.attempts}
                      </span>
                      <span className="text-[#78857F]"> / {job.maxAttempts}</span>
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      {job.lastError ? (
                        <p className="text-[#D94B45] font-mono text-[11px] truncate" title={job.lastError}>
                          {job.lastError}
                        </p>
                      ) : (
                        <span className="text-[#78857F] italic">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#78857F]">
                      <div>{new Date(job.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</div>
                      {job.status === 'PENDING' && (
                        <div className="text-[10px] text-[#E99A35]">
                          Next: {new Date(job.scheduledFor).toLocaleTimeString()}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedJob(job)}
                          title="View Payload JSON"
                          className="p-1.5 text-[#78857F] hover:text-[#2A2720] rounded hover:bg-[#EAF2EF] transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(job.status === 'FAILED' || job.status === 'PENDING') && (
                          <button
                            onClick={() => retryMutation.mutate(job.id)}
                            disabled={retryMutation.isPending}
                            title="Retry Event Now"
                            className="p-1.5 text-[#E99A35] hover:text-[#2A2720] rounded hover:bg-[#E99A35]/15 transition-colors"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`Purge job ${job.eventType} (${job.id}) from queue?`)) {
                              purgeMutation.mutate(job.id)
                            }
                          }}
                          disabled={purgeMutation.isPending}
                          title="Purge / Delete Job"
                          className="p-1.5 text-[#78857F] hover:text-[#D94B45] rounded hover:bg-[#D94B45]/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {jobsData && jobsData.totalPages > 1 && (
          <div className="p-4 border-t border-[#A3B197]/40 flex justify-between items-center text-xs text-[#78857F] bg-[#EAF2EF]/40">
            <span>
              Showing page {jobsData.page} of {jobsData.totalPages} ({jobsData.total} total jobs)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="px-3 py-1 bg-white border border-[#A3B197] text-[#263431] rounded disabled:opacity-50"
              >
                Previous
              </button>
              <button
                disabled={page >= jobsData.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 bg-white border border-[#A3B197] text-[#263431] rounded disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Payload Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-[#A3B197] max-w-2xl w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#A3B197]/40 pb-3">
              <div>
                <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>{selectedJob.eventType}</h3>
                <p className="text-xs text-[#78857F] font-mono">Job ID: {selectedJob.id}</p>
              </div>
              <button
                onClick={() => setSelectedJob(null)}
                className="text-[#78857F] hover:text-[#2A2720] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs font-semibold text-[#263431]">Target Entity ID:</span>
                <p className="text-xs font-mono text-[#263431]">
                  {selectedJob.entityId}
                </p>
              </div>

              {selectedJob.lastError && (
                <div>
                  <span className="text-xs font-semibold text-[#D94B45]">Failure Reason:</span>
                  <p className="text-xs font-mono text-[#D94B45] bg-[#D94B45]/10 border border-[#D94B45]/30 rounded p-2 mt-1">
                    {selectedJob.lastError}
                  </p>
                </div>
              )}

              <div>
                <span className="text-xs font-semibold text-[#263431]">Payload Data:</span>
                <pre className="text-xs font-mono bg-[#101817] text-[#EAF2EF] p-3 rounded-lg overflow-x-auto max-h-64 mt-1 border border-[#2A2720]">
                  {JSON.stringify(selectedJob.payload, null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[#A3B197]/40">
              <button
                onClick={() => setSelectedJob(null)}
                className="px-4 py-2 text-xs font-semibold bg-[#EAF2EF] text-[#2A2720] rounded-lg hover:bg-[#D0DDD4]/50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}

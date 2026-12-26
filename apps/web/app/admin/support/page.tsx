'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import {
  LifeBuoy,
  Search,
  MessageSquare,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Lock,
  Send,
  User,
  ShoppingBag,
  Check,
  HelpCircle,
  Inbox,
  Plus,
} from 'lucide-react'

interface TicketMessage {
  id: string
  ticketId: string
  senderType: 'CUSTOMER' | 'ADMIN' | 'SUPPORT_AGENT' | 'SYSTEM'
  senderName?: string
  senderId?: string
  message: string
  attachments: string[]
  isInternalNote: boolean
  createdAt: string
}

interface SupportTicket {
  id: string
  ticketNumber: string
  subject: string
  category:
    | 'ORDER_INQUIRY'
    | 'DEFECTIVE_PRODUCT'
    | 'RETURN_REFUND'
    | 'PAYMENT_ISSUE'
    | 'FITMENT_COMPATIBILITY'
    | 'GENERAL'
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  status:
    | 'OPEN'
    | 'IN_PROGRESS'
    | 'WAITING_ON_CUSTOMER'
    | 'RESOLVED'
    | 'CLOSED'
  customerId: string
  customer: {
    id: string
    firstName: string
    lastName: string
    email: string
    phoneNumber?: string
  }
  orderId?: string
  order?: {
    id: string
    orderNumber: string
    totalAmount: number
    status: string
  }
  vendorId?: string
  vendor?: {
    id: string
    businessName: string
    email: string
  }
  assignedTo?: string
  assignedUser?: {
    id: string
    name: string
    email: string
  }
  resolutionNote?: string
  resolvedAt?: string
  messages: TicketMessage[]
  createdAt: string
  updatedAt: string
}

interface TicketStats {
  open: number
  inProgress: number
  waitingOnCustomer: number
  urgent: number
  resolved: number
  total: number
}

export default function SupportDeskPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL')
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null)

  // Reply composer state
  const [replyMessage, setReplyMessage] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTicketForm, setNewTicketForm] = useState({
    customerId: '',
    orderId: '',
    subject: '',
    category: 'ORDER_ISSUE',
    priority: 'MEDIUM',
    initialMessage: '',
  })

  const createTicketMutation = useMutation({
    mutationFn: (payload: {
      customerId: string
      orderId?: string
      subject: string
      category: string
      priority: string
      initialMessage: string
    }) => api.post<SupportTicket>('/admin/tickets', payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'tickets'] })
      setShowCreateModal(false)
      setNewTicketForm({
        customerId: '',
        orderId: '',
        subject: '',
        category: 'ORDER_ISSUE',
        priority: 'MEDIUM',
        initialMessage: '',
      })
      if (created?.id) setSelectedTicketId(created.id)
      setFeedbackMsg({ type: 'success', text: 'Support ticket created successfully.' })
      setTimeout(() => setFeedbackMsg(null), 3000)
    },
    onError: (err: any) => {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Failed to create ticket.' })
    },
  })

  // Fetch KPI Stats
  const { data: stats, isLoading: statsLoading } = useQuery<TicketStats>({
    queryKey: ['admin', 'tickets', 'stats'],
    queryFn: () => api.get('/admin/tickets/stats'),
    refetchInterval: 15000,
  })

  // Fetch Tickets List
  const { data: ticketsData, isLoading } = useQuery<{ tickets: SupportTicket[]; total: number }>({
    queryKey: ['admin', 'tickets', 'list', statusFilter, priorityFilter, search],
    queryFn: () => {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (priorityFilter !== 'ALL') params.set('priority', priorityFilter)
      if (search.trim()) params.set('search', search.trim())
      params.set('limit', '50')
      return api.get(`/admin/tickets?${params.toString()}`)
    },
    refetchInterval: 10000,
  })

  // Fetch Selected Ticket Details
  const { data: selectedTicket } = useQuery<SupportTicket>({
    queryKey: ['admin', 'tickets', 'detail', selectedTicketId],
    queryFn: () => api.get(`/admin/tickets/${selectedTicketId}`),
    enabled: !!selectedTicketId,
  })

  // Mutation: Send Message / Note
  const sendMessageMutation = useMutation({
    mutationFn: ({
      ticketId,
      message,
      isInternal,
    }: {
      ticketId: string
      message: string
      isInternal: boolean
    }) =>
      api.post(`/admin/tickets/${ticketId}/messages`, {
        message,
        isInternalNote: isInternal,
        senderType: isInternal ? 'ADMIN' : 'SUPPORT_AGENT',
        senderName: 'Support Team',
      }),
    onSuccess: (_data, variables) => {
      setReplyMessage('')
      queryClient.invalidateQueries({ queryKey: ['admin', 'tickets'] })
      setFeedbackMsg({
        type: 'success',
        text: variables.isInternal ? 'Internal note recorded.' : 'Reply sent to customer.',
      })
      setTimeout(() => setFeedbackMsg(null), 3000)
    },
    onError: (err: any) => {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Failed to send message.' })
    },
  })

  // Mutation: Update Ticket (Status, Priority, Assignment)
  const updateTicketMutation = useMutation({
    mutationFn: ({
      ticketId,
      data,
    }: {
      ticketId: string
      data: { status?: string; priority?: string; resolutionNote?: string }
    }) => api.patch(`/admin/tickets/${ticketId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'tickets'] })
      setFeedbackMsg({ type: 'success', text: 'Ticket updated successfully.' })
      setTimeout(() => setFeedbackMsg(null), 3000)
    },
    onError: (err: any) => {
      setFeedbackMsg({ type: 'error', text: err?.message || 'Failed to update ticket.' })
    },
  })

  const tickets = ticketsData?.tickets || []
  const activeTicket = selectedTicket || tickets.find((t) => t.id === selectedTicketId) || null

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTicket || !replyMessage.trim()) return
    sendMessageMutation.mutate({
      ticketId: activeTicket.id,
      message: replyMessage.trim(),
      isInternal: isInternalNote,
    })
  }

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'
      case 'HIGH':
        return 'bg-[#E99A35]/15 text-[#8F5306] border-[#E99A35]/30'
      case 'MEDIUM':
        return 'bg-[#D5E24A]/35 text-[#2A2720] border-[#A3B197]'
      default:
        return 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/50'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'
      case 'IN_PROGRESS':
        return 'bg-[#D5E24A]/35 text-[#2A2720] border-[#A3B197]'
      case 'WAITING_ON_CUSTOMER':
        return 'bg-[#E99A35]/15 text-[#8F5306] border-[#E99A35]/30'
      case 'RESOLVED':
        return 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
      case 'CLOSED':
        return 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/50'
      default:
        return 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/50'
    }
  }

  return (
    <div className="min-h-screen">
      <Header title="Support Desk" />

      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-6 rounded-2xl border border-[#A3B197]/60 shadow-xs">
          <div>
            <h1 className={`${microgrammaBold.className} text-2xl font-bold text-[#2A2720] tracking-tight flex items-center gap-3`}>
              <LifeBuoy className="w-7 h-7 text-[#2A2720]" />
              Support Desk & Customer Ticketing
            </h1>
            <p className="text-sm text-[#52615B] mt-1">
              Resolve customer inquiries, order disputes, vendor fitment questions, and team notes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-xl hover:bg-[#2A2720] transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Ticket
          </button>
        </div>

        {feedbackMsg && (
          <div
            className={`p-4 rounded-xl border ${
              feedbackMsg.type === 'success'
                ? 'bg-[#23865A]/12 border-[#23865A]/30 text-[#23865A]'
                : 'bg-[#D94B45]/12 border-[#D94B45]/30 text-[#D94B45]'
            }`}
          >
            {feedbackMsg.text}
          </div>
        )}

        {/* KPI Cards — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <KpiCard
            title="Open Tickets"
            value={stats?.open ?? 0}
            icon={Inbox}
            isLoading={statsLoading}
            subtitle="Awaiting initial response"
          />

          <KpiCard
            title="Urgent Priority"
            value={stats?.urgent ?? 0}
            icon={AlertTriangle}
            variant="rose"
            isLoading={statsLoading}
            subtitle="Escalated disputes"
          />

          <KpiCard
            title="In Progress"
            value={stats?.inProgress ?? 0}
            icon={Clock}
            isLoading={statsLoading}
            subtitle="Active investigation"
          />

          <KpiCard
            title="Waiting Customer"
            value={stats?.waitingOnCustomer ?? 0}
            icon={HelpCircle}
            variant="amber"
            isLoading={statsLoading}
            subtitle="Client reply needed"
          />

          <KpiCard
            title="Resolved"
            value={stats?.resolved ?? 0}
            icon={CheckCircle2}
            variant="emerald"
            isLoading={statsLoading}
            subtitle="Successfully closed"
          />
        </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Tickets Queue */}
        <div className="lg:col-span-5 bg-white/62 backdrop-blur-xl backdrop-saturate-150 rounded-2xl border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-xs overflow-hidden flex flex-col h-[750px]">
          {/* Filters & Search */}
          <div className="p-4 border-b border-[#A3B197]/40 space-y-3 bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52615B]" />
              <input
                type="text"
                placeholder="Search ticket #, subject, customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs text-[#263431] placeholder:text-[#52615B] bg-white border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-1 focus:ring-[#D5E24A]"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 text-xs custom-scrollbar">
              {['ALL', 'OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                    statusFilter === status
                      ? 'bg-[#101817] text-[#D5E24A] shadow-2xs'
                      : 'bg-white border border-[#A3B197]/60 text-[#263431] hover:bg-[#EAF2EF]'
                  }`}
                >
                  {status === 'ALL' ? 'All' : status.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Items List */}
          <div className="flex-1 overflow-y-auto divide-y divide-[#A3B197]/30 custom-scrollbar">
            {isLoading ? (
              <div className="p-8 text-center text-sm text-[#52615B]">Loading tickets...</div>
            ) : tickets.length === 0 ? (
              <div className="p-12 text-center text-[#52615B]">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 text-[#839D92]" />
                <p className="text-sm font-medium">No tickets match your filters</p>
              </div>
            ) : (
              tickets.map((ticket) => {
                const isSelected = ticket.id === activeTicket?.id
                return (
                  <div
                    key={ticket.id}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`p-4 cursor-pointer transition-colors hover:bg-[#EAF2EF]/60 ${
                      isSelected ? 'bg-[#EAF2EF] border-l-4 border-l-[#2A2720]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-xs font-semibold text-[#52615B]">
                        {ticket.ticketNumber}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold uppercase border ${getPriorityBadge(
                            ticket.priority,
                          )}`}
                        >
                          {ticket.priority}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold uppercase border ${getStatusBadge(
                            ticket.status,
                          )}`}
                        >
                          {ticket.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>

                    <h4 className={`${microgrammaBold.className} text-sm font-semibold text-[#263431] line-clamp-1 mb-1`}>
                      {ticket.subject}
                    </h4>

                    <div className="flex items-center justify-between text-xs text-[#52615B]">
                      <span className="flex items-center gap-1 truncate max-w-[180px]">
                        <User className="w-3.5 h-3.5 shrink-0" />
                        {ticket.customer?.firstName} {ticket.customer?.lastName}
                      </span>
                      <span>
                        {new Date(ticket.updatedAt || ticket.createdAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>

                    {ticket.messages && ticket.messages.length > 0 && (
                      <p className="text-xs text-[#52615B] line-clamp-1 mt-1 italic">
                        &quot;{ticket.messages[ticket.messages.length - 1].message}&quot;
                      </p>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Conversation & Resolution */}
        <div className="lg:col-span-7 bg-white/62 backdrop-blur-xl backdrop-saturate-150 rounded-2xl border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-xs flex flex-col h-[750px] overflow-hidden">
          {activeTicket ? (
            <>
              {/* Active Ticket Header */}
              <div className="p-5 border-b border-[#A3B197]/40 bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-[#2A2720] bg-[#EAF2EF] border border-[#A3B197] px-2 py-0.5 rounded">
                      {activeTicket.ticketNumber}
                    </span>
                    <span className="text-xs font-semibold text-[#52615B] uppercase tracking-wider">
                      {activeTicket.category.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h2 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>{activeTicket.subject}</h2>
                  <div className="flex items-center gap-4 text-xs text-[#52615B] mt-1">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {activeTicket.customer?.firstName} {activeTicket.customer?.lastName} (
                      {activeTicket.customer?.email})
                    </span>
                    {activeTicket.order && (
                      <span className="flex items-center gap-1 font-mono text-[#2A2720] font-bold">
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Order #{activeTicket.order.orderNumber}
                      </span>
                    )}
                  </div>
                </div>

                {/* Status & Priority Controls */}
                <div className="flex items-center gap-2">
                  <select
                    value={activeTicket.priority}
                    onChange={(e) =>
                      updateTicketMutation.mutate({
                        ticketId: activeTicket.id,
                        data: { priority: e.target.value },
                      })
                    }
                    className="text-xs font-semibold text-[#263431] border border-[#A3B197] rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-[#2A2720] focus:ring-1 focus:ring-[#D5E24A]"
                  >
                    <option value="LOW">Low Priority</option>
                    <option value="MEDIUM">Medium Priority</option>
                    <option value="HIGH">High Priority</option>
                    <option value="URGENT">Urgent</option>
                  </select>

                  <select
                    value={activeTicket.status}
                    onChange={(e) =>
                      updateTicketMutation.mutate({
                        ticketId: activeTicket.id,
                        data: { status: e.target.value },
                      })
                    }
                    className="text-xs font-semibold text-[#263431] border border-[#A3B197] rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-[#2A2720] focus:ring-1 focus:ring-[#D5E24A]"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_ON_CUSTOMER">Waiting on Customer</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>
              </div>

              {/* Message Thread */}
              <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-[#EAF2EF]/40 custom-scrollbar">
                {activeTicket.messages?.length === 0 ? (
                  <div className="text-center py-12 text-sm text-[#52615B]">
                    No messages in this ticket yet.
                  </div>
                ) : (
                  activeTicket.messages?.map((msg) => {
                    if (msg.isInternalNote) {
                      return (
                        <div
                          key={msg.id}
                          className="bg-[#E99A35]/10 border border-[#E99A35]/35 rounded-xl p-4 shadow-sm"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-[#2A2720]">
                              <Lock className="w-3.5 h-3.5 text-[#8F5306]" />
                              Internal Staff Note &bull; {msg.senderName || 'Staff'}
                            </span>
                            <span className="text-[11px] text-[#8F5306] font-medium">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-[#263431] whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      )
                    }

                    const isOutbound = msg.senderType === 'ADMIN' || msg.senderType === 'SUPPORT_AGENT'
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isOutbound ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl p-4 shadow-sm ${
                            isOutbound
                              ? 'bg-[#101817] text-white rounded-br-xs border border-[#2A2720]'
                              : 'bg-white border border-[#A3B197]/60 text-[#263431] rounded-bl-xs'
                          }`}
                        >
                          <div
                            className={`flex items-center justify-between gap-4 mb-1 text-[11px] ${
                              isOutbound ? 'text-[#D5E24A]' : 'text-[#52615B]'
                            }`}
                          >
                            <span className="font-semibold">{msg.senderName || msg.senderType}</span>
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              {/* Reply Box Composer */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-[#A3B197]/40 bg-white">
                {/* Note vs Public Toggle */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(false)}
                      className={`text-xs font-semibold px-3 py-1 rounded-md transition-colors ${
                        !isInternalNote
                          ? 'bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]/60'
                          : 'text-[#52615B] hover:text-[#263431]'
                      }`}
                    >
                      Reply to Customer
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsInternalNote(true)}
                      className={`text-xs font-semibold px-3 py-1 rounded-md flex items-center gap-1 transition-colors ${
                        isInternalNote
                          ? 'bg-[#E99A35]/15 text-[#8F5306] border border-[#E99A35]/30'
                          : 'text-[#52615B] hover:text-[#263431]'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      Internal Staff Note
                    </button>
                  </div>

                  {activeTicket.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateTicketMutation.mutate({
                          ticketId: activeTicket.id,
                          data: { status: 'RESOLVED', resolutionNote: 'Resolved by support team.' },
                        })
                      }
                      className="text-xs text-[#23865A] hover:underline font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5 text-[#23865A]" />
                      Mark as Resolved
                    </button>
                  )}
                </div>

                <div className="relative">
                  <textarea
                    rows={3}
                    placeholder={
                      isInternalNote
                        ? 'Write a private note for staff members only...'
                        : 'Type your message to the customer...'
                    }
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    className={`w-full p-3 text-xs text-[#263431] border rounded-xl focus:outline-none transition-colors resize-none ${
                      isInternalNote
                        ? 'bg-[#E99A35]/5 border-[#E99A35]/50 focus:ring-1 focus:ring-[#E99A35]'
                        : 'bg-white border-[#A3B197] focus:border-[#2A2720] focus:ring-1 focus:ring-[#D5E24A]'
                    }`}
                  />
                  <div className="flex justify-end mt-2">
                    <button
                      type="submit"
                      disabled={!replyMessage.trim() || sendMessageMutation.isPending}
                      className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-colors shadow-sm disabled:opacity-50 ${
                        isInternalNote
                          ? 'bg-[#E99A35] hover:bg-[#D48828] text-white'
                          : 'bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720]'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isInternalNote ? 'Save Internal Note' : 'Send Customer Reply'}
                    </button>
                  </div>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-[#52615B]">
              <LifeBuoy className="w-12 h-12 text-[#839D92] mb-3" />
              <h3 className={`${microgrammaBold.className} text-base font-semibold text-[#2A2720]`}>No ticket selected</h3>
              <p className="text-xs text-[#52615B] mt-1 max-w-sm">
                Select a ticket from the left panel to inspect customer context, exchange messages, or record internal team notes.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl border border-white/90 ring-1 ring-[#101817]/[0.08] shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Create Support Ticket
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createTicketMutation.mutate({
                  customerId: newTicketForm.customerId.trim(),
                  orderId: newTicketForm.orderId.trim() || undefined,
                  subject: newTicketForm.subject.trim(),
                  category: newTicketForm.category,
                  priority: newTicketForm.priority,
                  initialMessage: newTicketForm.initialMessage.trim(),
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Customer ID *</label>
                <input
                  required
                  value={newTicketForm.customerId}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, customerId: e.target.value }))}
                  placeholder="Customer UUID"
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Order ID (Optional)</label>
                <input
                  value={newTicketForm.orderId}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, orderId: e.target.value }))}
                  placeholder="Order UUID"
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Subject *</label>
                <input
                  required
                  value={newTicketForm.subject}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, subject: e.target.value }))}
                  placeholder="Short issue summary"
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#263431] mb-1">Category</label>
                  <select
                    value={newTicketForm.category}
                    onChange={(e) => setNewTicketForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                  >
                    <option value="ORDER_ISSUE">Order Issue</option>
                    <option value="PAYMENT_ISSUE">Payment Issue</option>
                    <option value="DELIVERY_DELAY">Delivery Delay</option>
                    <option value="PRODUCT_INQUIRY">Product Inquiry</option>
                    <option value="RETURN_WARRANTY">Return / Warranty</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263431] mb-1">Priority</label>
                  <select
                    value={newTicketForm.priority}
                    onChange={(e) => setNewTicketForm((p) => ({ ...p, priority: e.target.value }))}
                    className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Initial Message *</label>
                <textarea
                  required
                  rows={3}
                  value={newTicketForm.initialMessage}
                  onChange={(e) => setNewTicketForm((p) => ({ ...p, initialMessage: e.target.value }))}
                  placeholder="Describe the customer issue..."
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createTicketMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-lg hover:bg-[#2A2720]"
                >
                  {createTicketMutation.isPending ? 'Creating...' : 'Create Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  </div>
)
}

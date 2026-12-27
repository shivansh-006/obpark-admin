'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Header } from '@/components/admin/layout/Header'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { Handshake, Mail, TrendingUp, Newspaper } from 'lucide-react'

interface MessageRow {
  id: string
  name: string
  email: string
  message: string
  createdAt: string
}

interface InvestorRow {
  id: string
  name: string
  email: string
  phoneNumber: string
  createdAt: string
}

interface NewsletterRow {
  id: string
  firstName: string
  lastName: string
  email: string
  isNewsletterSub: boolean
  createdAt: string
}

interface InquiriesResponse {
  partnerRequests: MessageRow[]
  contactMessages: MessageRow[]
  investorRequests: InvestorRow[]
  newsletterSubscriptions: NewsletterRow[]
}

type TabKey = 'partners' | 'contact' | 'investors' | 'newsletter'

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function InquiriesPage() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [tab, setTab] = useState<TabKey>('partners')

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'inquiries'],
    queryFn: () => api.get<InquiriesResponse>('/admin/inquiries'),
  })

  const partnerRequests = data?.partnerRequests ?? []
  const contactMessages = data?.contactMessages ?? []
  const investorRequests = data?.investorRequests ?? []
  const newsletter = data?.newsletterSubscriptions ?? []

  const tabs: { key: TabKey; label: string; count: number; icon: typeof Handshake }[] = [
    { key: 'partners', label: 'Partner Requests', count: partnerRequests.length, icon: Handshake },
    { key: 'contact', label: 'Contact Messages', count: contactMessages.length, icon: Mail },
    { key: 'investors', label: 'Investor Requests', count: investorRequests.length, icon: TrendingUp },
    { key: 'newsletter', label: 'Newsletter', count: newsletter.length, icon: Newspaper },
  ]

  return (
    <div className="min-h-screen">
      <Header title="Inquiries & Partners" onMenuClick={() => setDrawerOpen(true)} />
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon
            const active = tab === t.key
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#074139] text-white border-[#074139]'
                    : 'bg-white/75 text-[#2A2720] border-[#A3B197]/60 hover:bg-[#EAF2EF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
                <span className="font-mono opacity-80">({t.count})</span>
              </button>
            )
          })}
        </div>

        <Card padding="lg">
          <CardHeader className="pb-4 mb-2 border-b border-[#A3B197]/35">
            <div>
              <CardTitle display>{tabs.find((t) => t.key === tab)?.label}</CardTitle>
              <CardDescription>Submissions received from obpark.in forms</CardDescription>
            </div>
            <Badge variant="neutral">{tabs.find((t) => t.key === tab)?.count ?? 0} total</Badge>
          </CardHeader>

          {isLoading ? (
            <div className="space-y-3 pt-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-[#EAF2EF] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : tab === 'partners' || tab === 'contact' ? (
            (() => {
              const rows = tab === 'partners' ? partnerRequests : contactMessages
              if (!rows.length) {
                return (
                  <EmptyState
                    icon={tab === 'partners' ? <Handshake className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                    title={tab === 'partners' ? 'No partner requests yet' : 'No contact messages yet'}
                    description="Submissions from the website will appear here automatically."
                  />
                )
              }
              return (
                <div className="divide-y divide-[#A3B197]/35">
                  {rows.map((m) => (
                    <div key={m.id} className="py-4 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#1E2B28]">{m.name}</span>
                          <a href={`mailto:${m.email}`} className="text-xs text-[#1C8182] underline">
                            {m.email}
                          </a>
                        </div>
                        <span className="text-xs text-[#52615B] tabular-nums">{formatDate(m.createdAt)}</span>
                      </div>
                      <pre className="text-xs text-[#44534D] whitespace-pre-wrap font-sans leading-relaxed bg-[#F4F8F6] rounded-xl p-3 border border-[#A3B197]/35">
                        {m.message.replace(/^\[PARTNER REQUEST\]\n?/, '')}
                      </pre>
                    </div>
                  ))}
                </div>
              )
            })()
          ) : tab === 'investors' ? (
            !investorRequests.length ? (
              <EmptyState
                icon={<TrendingUp className="h-5 w-5" />}
                title="No investor requests yet"
                description="Deck requests from /invest will appear here."
              />
            ) : (
              <div className="divide-y divide-[#A3B197]/35">
                {investorRequests.map((r) => (
                  <div key={r.id} className="py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#1E2B28]">{r.name}</p>
                      <p className="text-xs text-[#52615B]">
                        {r.email} · {r.phoneNumber}
                      </p>
                    </div>
                    <span className="text-xs text-[#52615B] tabular-nums">{formatDate(r.createdAt)}</span>
                  </div>
                ))}
              </div>
            )
          ) : !newsletter.length ? (
            <EmptyState
              icon={<Newspaper className="h-5 w-5" />}
              title="No subscribers yet"
              description="Newsletter signups from the website will appear here."
            />
          ) : (
            <div className="divide-y divide-[#A3B197]/35">
              {newsletter.map((s) => (
                <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#1E2B28]">
                      {[s.firstName, s.lastName].filter(Boolean).join(' ') || 'Subscriber'}
                    </p>
                    <p className="text-xs text-[#52615B]">{s.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={s.isNewsletterSub ? 'success' : 'neutral'}>
                      {s.isNewsletterSub ? 'Subscribed' : 'Unsubscribed'}
                    </Badge>
                    <span className="text-xs text-[#52615B] tabular-nums">{formatDate(s.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

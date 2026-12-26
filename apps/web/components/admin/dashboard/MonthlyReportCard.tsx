'use client'

import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { microgrammaBold } from '@/lib/fonts'
import { api } from '@/lib/api'
import { CHART_THEME } from '@/lib/theme'

interface MonthlyTrendItem {
  day: string
  dateLabel?: string
  value: number
  ordersCount?: number
}

interface MonthlyReportCardProps {
  stats?: {
    totalUsers: number
    totalProducts: number
    stockProducts: number
    outOfStockProducts: number
    totalRevenue: number
  }
  statsLoading?: boolean
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

export function MonthlyReportCard({ stats, statsLoading }: MonthlyReportCardProps) {
  const now = new Date()
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth())

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11)
      setSelectedYear((y) => y - 1)
    } else {
      setSelectedMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0)
      setSelectedYear((y) => y + 1)
    } else {
      setSelectedMonth((m) => m + 1)
    }
  }

  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.value) return
    const [yearStr, monthStr] = e.target.value.split('-')
    const parsedYear = parseInt(yearStr, 10)
    const parsedMonth = parseInt(monthStr, 10) - 1
    if (!isNaN(parsedYear) && !isNaN(parsedMonth)) {
      setSelectedYear(parsedYear)
      setSelectedMonth(parsedMonth)
    }
  }

  const handleResetToCurrentMonth = () => {
    setSelectedYear(now.getFullYear())
    setSelectedMonth(now.getMonth())
  }

  const monthInputFormatted = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`
  const selectedMonthLabel = `${MONTH_NAMES[selectedMonth]} ${selectedYear}`
  const isSelectedCurrent = selectedYear === now.getFullYear() && selectedMonth === now.getMonth()

  const { data: trendData = [], isLoading: trendLoading } = useQuery({
    queryKey: ['admin', 'analytics', 'revenue-trend', selectedYear, selectedMonth + 1],
    queryFn: () =>
      api.get<MonthlyTrendItem[]>(
        `/admin/analytics/revenue-trend?year=${selectedYear}&month=${selectedMonth + 1}`
      ),
  })

  const { totalMonthRevenue, totalMonthOrders } = useMemo(() => {
    let rev = 0
    let orders = 0
    trendData.forEach((item) => {
      rev += item.value || 0
      orders += item.ordersCount || 0
    })
    return { totalMonthRevenue: rev, totalMonthOrders: orders }
  }, [trendData])

  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth + 1, 0).getDate()
  }, [selectedYear, selectedMonth])

  const hasAnyRevenue = trendData.some((d) => d.value > 0)

  return (
    <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,24,23,0.04),0_8px_24px_-16px_rgba(16,24,23,0.14)] space-y-5">
      {/* Header with Month Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#A3B197]/30">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className={`${microgrammaBold.className} font-bold text-base sm:text-[17px] text-[#1E2B28]`}>
              {selectedMonthLabel} Report
            </h2>
            {isSelectedCurrent && (
              <span className="text-[11px] px-2.5 py-0.5 rounded-full font-semibold bg-[#D5E24A]/40 text-[#1E2B28] border border-[#A3B197]/60">
                Current Month
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#52615B] mt-0.5">
            Daily paid revenue and order volume across the month
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[#EAF2EF] border border-[#A3B197]/60 rounded-xl p-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-[#1E2B28] hover:bg-white transition-colors cursor-pointer"
              title="Previous Month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="relative mx-1">
              <input
                type="month"
                value={monthInputFormatted}
                onChange={handleDateInputChange}
                aria-label="Select month"
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
              />
              <div className="px-3 py-1 bg-white border border-[#A3B197]/60 rounded-lg text-xs font-semibold text-[#1E2B28] flex items-center gap-1.5 hover:border-[#2A2720] transition-colors">
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>Pick Month</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-[#1E2B28] hover:bg-white transition-colors cursor-pointer"
              title="Next Month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isSelectedCurrent && (
            <button
              type="button"
              onClick={handleResetToCurrentMonth}
              className="px-3 py-2 text-xs font-bold text-[#1E2B28] bg-[#D5E24A] hover:bg-[#C6D43B] border border-[#A3B197]/70 rounded-xl transition-colors cursor-pointer"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-xl bg-[#F4F8F6] border border-[#D5E24A] border-l-4 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#52615B]">Month Revenue</p>
          <p className="text-base font-bold text-[#1E2B28] tabular-nums mt-0.5">
            {trendLoading ? '—' : `₹${totalMonthRevenue.toLocaleString('en-IN')}`}
          </p>
        </div>
        <div className="rounded-xl bg-[#F4F8F6] border border-[#A3B197]/40 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#52615B]">Month Orders</p>
          <p className="text-base font-bold text-[#1E2B28] tabular-nums mt-0.5">
            {trendLoading ? '—' : totalMonthOrders.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl bg-[#F4F8F6] border border-[#A3B197]/40 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#52615B]">Customers</p>
          <p className="text-base font-bold text-[#1E2B28] tabular-nums mt-0.5">
            {statsLoading ? '—' : (stats?.totalUsers ?? 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl bg-[#F4F8F6] border border-[#A3B197]/40 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#52615B]">Products</p>
          <p className="text-base font-bold text-[#1E2B28] tabular-nums mt-0.5">
            {statsLoading ? '—' : (stats?.totalProducts ?? 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-xl bg-[#23865A]/8 border border-[#23865A]/25 px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#1B6A47]">In Stock</p>
          <p className="text-base font-bold text-[#1B6A47] tabular-nums mt-0.5">
            {statsLoading ? '—' : (stats?.stockProducts ?? 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Area Chart */}
      <div>
        {trendLoading ? (
          <div className="h-64 rounded-xl bg-[#F4F8F6] animate-pulse flex items-center justify-center text-sm text-[#52615B] font-medium">
            Loading {selectedMonthLabel} curve...
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashboardMonthRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D5E24A" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#EAF2EF" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_THEME.gridStroke} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  fontSize={CHART_THEME.axisFontSize}
                  tick={{ fill: CHART_THEME.axisStroke }}
                  interval={Math.max(1, Math.floor(daysInMonth / 10))}
                  tickFormatter={(val) => `${val}`}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  fontSize={CHART_THEME.axisFontSize}
                  tick={{ fill: CHART_THEME.axisStroke }}
                  tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const d = payload[0].payload as MonthlyTrendItem
                      return (
                        <div style={CHART_THEME.tooltipStyle}>
                          <p className="font-bold text-[#1E2B28]">
                            {d.dateLabel || `Day ${d.day}`}, {selectedYear}
                          </p>
                          <div className="mt-1.5 space-y-1">
                            <p className="text-[#1B6A47] font-semibold flex items-center justify-between gap-5 tabular-nums">
                              <span>Revenue</span>
                              <span>₹{Number(d.value).toLocaleString('en-IN')}</span>
                            </p>
                            {d.ordersCount !== undefined && (
                              <p className="text-[#52615B] flex items-center justify-between gap-5 tabular-nums">
                                <span>Paid Orders</span>
                                <span>{d.ordersCount}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      )
                    }
                    return null
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#101817"
                  strokeWidth={2.25}
                  fillOpacity={1}
                  fill="url(#dashboardMonthRev)"
                  activeDot={{ r: 5, fill: '#D5E24A', stroke: '#101817', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {!trendLoading && !hasAnyRevenue && (
          <p className="text-[13px] text-[#52615B] text-center mt-2">
            No paid orders recorded in {selectedMonthLabel} yet.
          </p>
        )}
      </div>
    </div>
  )
}

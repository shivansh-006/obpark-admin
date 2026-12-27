'use client'

import React, { useState, useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  ShoppingBag,
  IndianRupee,
  CheckCircle2,
  Clock,
  AlertCircle,
  Truck,
  RotateCcw,
  CreditCard,
  ArrowRight,
  Package,
} from 'lucide-react'
import { microgrammaBold } from '@/lib/fonts'
import { KpiCard } from '@/components/ui/KpiCard'
import type { AdminOrder } from './types'

interface OrderOverviewProps {
  orders: AdminOrder[]
  isLoading?: boolean
  onSwitchToTable?: (filterStatus?: string) => void
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

// Status visual mapping (Board-approved OBPARK INC tokens)
const STATUS_COLORS: Record<string, string> = {
  DELIVERED: '#23865A', // Success
  CONFIRMED: '#D5E24A', // Main Brand Identity
  PARTIALLY_SHIPPED: '#3B6D8C', // Distinct slate-teal for partial fulfillment
  SHIPPED: '#839D92',   // Muted Sage
  PROCESSING: '#2A2720',// Brand Contrast
  PENDING: '#E99A35',   // Warning
  CANCELLED: '#D94B45', // Error
  REFUNDED: '#78857F',  // Secondary Text
}

const STATUS_DISPLAY_NAMES: Record<string, string> = {
  DELIVERED: 'Delivered',
  CONFIRMED: 'Confirmed',
  PARTIALLY_SHIPPED: 'Partially Shipped',
  SHIPPED: 'Shipped',
  PROCESSING: 'Processing',
  PENDING: 'Pending',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
}

export function OrderOverview({ orders, isLoading, onSwitchToTable }: OrderOverviewProps) {
  const now = new Date()
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear())
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth()) // 0-indexed
  const [trendMetric, setTrendMetric] = useState<'both' | 'orders' | 'revenue'>('both')

  // Month navigation handlers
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

  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth + 1, 0).getDate()
  }, [selectedYear, selectedMonth])

  // Filter and aggregate orders for the selected month
  const {
    monthlyOrders,
    chartData,
    statusBreakdown,
    paymentBreakdown,
    totalOrdersCount,
    totalRevenue,
    deliveredCount,
    fulfillmentRate,
    averageOrderValue,
    pendingActionCount,
    recentActionableOrders,
  } = useMemo(() => {
    const inMonth: AdminOrder[] = []

    orders.forEach((o) => {
      if (!o.createdAt) {
        const isCurrent = selectedYear === now.getFullYear() && selectedMonth === now.getMonth()
        if (isCurrent) inMonth.push(o)
        return
      }
      const d = new Date(o.createdAt)
      if (d.getFullYear() === selectedYear && d.getMonth() === selectedMonth) {
        inMonth.push(o)
      }
    })

    // Day bucket mapping
    const dayBuckets: Record<number, { orders: number; revenue: number }> = {}
    for (let day = 1; day <= daysInMonth; day++) {
      dayBuckets[day] = { orders: 0, revenue: 0 }
    }

    inMonth.forEach((o) => {
      const orderAmount = Number(o.total || o.totalAmount || 0)
      const isNonRevenue = o.status === 'CANCELLED' || o.status === 'REFUNDED' || o.status === 'PENDING'

      if (o.createdAt) {
        const day = new Date(o.createdAt).getDate()
        if (dayBuckets[day]) {
          dayBuckets[day].orders += 1
          if (!isNonRevenue) {
            dayBuckets[day].revenue += orderAmount
          }
        }
      } else {
        dayBuckets[1].orders += 1
        if (!isNonRevenue) {
          dayBuckets[1].revenue += orderAmount
        }
      }
    })

    let runningOrders = 0
    let runningRevenue = 0
    const chart = Object.keys(dayBuckets).map((dStr) => {
      const d = parseInt(dStr, 10)
      const count = dayBuckets[d].orders
      const rev = dayBuckets[d].revenue
      runningOrders += count
      runningRevenue += rev
      return {
        day: `${d}`,
        dateLabel: `${MONTH_NAMES[selectedMonth].slice(0, 3)} ${d}`,
        orders: count,
        revenue: rev,
        cumulativeOrders: runningOrders,
        cumulativeRevenue: runningRevenue,
      }
    })

    // Status breakdown
    const statusCounts: Record<string, number> = {}
    inMonth.forEach((o) => {
      const s = (o.status || 'PENDING').toUpperCase()
      statusCounts[s] = (statusCounts[s] || 0) + 1
    })

    const statusChartData = Object.entries(statusCounts).map(([statusKey, count]) => ({
      name: STATUS_DISPLAY_NAMES[statusKey] || statusKey,
      rawStatus: statusKey,
      value: count,
      color: STATUS_COLORS[statusKey] || '#94a3b8',
    }))

    // Payment breakdown
    let paidCount = 0
    let unpaidCount = 0
    let codCount = 0
    inMonth.forEach((o) => {
      const pStatus = (o.payment?.status || o.paymentStatus || '').toUpperCase()
      const pGateway = (o.payment?.gateway || '').toUpperCase()
      if (pStatus === 'PAID' || pStatus === 'COMPLETED' || pStatus === 'SUCCESS') {
        paidCount++
      } else {
        unpaidCount++
        if (pGateway === 'COD') codCount++
      }
    })

    // Totals & KPIs (exclude unpaid PENDING, CANCELLED, and REFUNDED orders from Net Revenue)
    const validOrders = inMonth.filter(
      o => o.status !== 'CANCELLED' && o.status !== 'REFUNDED' && o.status !== 'PENDING'
    )
    const rev = validOrders.reduce((acc, o) => acc + Number(o.total || o.totalAmount || 0), 0)
    const delivered = inMonth.filter(o => o.status === 'DELIVERED').length
    const confirmed = inMonth.filter(
      o => o.status === 'CONFIRMED' || o.status === 'PARTIALLY_SHIPPED' || o.status === 'SHIPPED'
    ).length
    const fulfilledTotal = delivered + confirmed
    const rate = inMonth.length > 0 ? Math.round((fulfilledTotal / inMonth.length) * 100) : 0
    const aov = validOrders.length > 0 ? Math.round(rev / validOrders.length) : 0
    const pendingAction = inMonth.filter(o => o.status === 'PENDING' || o.status === 'PROCESSING')

    // Recent 5 actionable orders
    const actionable = [...pendingAction]
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 5)

    return {
      monthlyOrders: inMonth,
      chartData: chart,
      statusBreakdown: statusChartData,
      paymentBreakdown: { paid: paidCount, unpaid: unpaidCount, cod: codCount },
      totalOrdersCount: inMonth.length,
      totalRevenue: rev,
      deliveredCount: delivered,
      fulfillmentRate: rate,
      averageOrderValue: aov,
      pendingActionCount: pendingAction.length,
      recentActionableOrders: actionable,
    }
  }, [orders, selectedYear, selectedMonth, daysInMonth, now])

  const isCurrentMonth = selectedYear === now.getFullYear() && selectedMonth === now.getMonth()

  return (
    <div className="space-y-6">
      {/* Month Selection Bar */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]/40">
            <CalendarIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`${microgrammaBold.className} text-[1.125rem] font-bold text-[#2A2720]`}>
                {MONTH_NAMES[selectedMonth]} {selectedYear}
              </h3>
              {isCurrentMonth && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]/50">
                  Current Month
                </span>
              )}
            </div>
          <p className="text-[13px] text-[#52615B] mt-0.5">
            Select any past or active month to analyze order performance and trends
          </p>
          </div>
        </div>

        {/* Controls: Prev / DatePicker / Next / Today */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center bg-[#EAF2EF] border border-[#A3B197]/50 rounded-lg p-0.5">
            <button
              onClick={handlePrevMonth}
              title="Previous Month"
              className="p-1.5 rounded-md hover:bg-white hover:shadow-xs text-[#263431] transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <label className="relative cursor-pointer px-2 py-1 flex items-center gap-1.5 text-xs font-semibold text-[#263431] hover:text-[#2A2720]">
              <input
                type="month"
                value={monthInputFormatted}
                onChange={handleDateInputChange}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <span>Calendar</span>
            </label>

            <button
              onClick={handleNextMonth}
              title="Next Month"
              className="p-1.5 rounded-md hover:bg-white hover:shadow-xs text-[#263431] transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isCurrentMonth && (
            <button
              onClick={handleResetToCurrentMonth}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#D5E24A] text-[#2A2720] hover:bg-[#C6D43B] transition-colors border border-[#A3B197]/60"
            >
              This Month
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards for the Month */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Orders Placed"
          value={totalOrdersCount}
          icon={ShoppingBag}
          subtitle={`In ${MONTH_NAMES[selectedMonth].slice(0, 3)}`}
          isLoading={isLoading}
        />

        <KpiCard
          title="Net Revenue"
          value={`₹${totalRevenue.toLocaleString('en-IN')}`}
          icon={IndianRupee}
          variant="dark"
          subtitle="Excludes unpaid & cancelled"
          isLoading={isLoading}
        />

        <KpiCard
          title="Fulfillment Rate"
          value={`${fulfillmentRate}%`}
          icon={CheckCircle2}
          variant="emerald"
          subtitle={<span className="text-[0.6875rem] text-[#23865A] font-medium">{deliveredCount} delivered</span>}
          isLoading={isLoading}
        />

        <KpiCard
          title="Avg Order Value"
          value={`₹${averageOrderValue.toLocaleString()}`}
          icon={TrendingUp}
          subtitle="Per active order"
          isLoading={isLoading}
        />

        <KpiCard
          title="Pending Action"
          value={pendingActionCount}
          icon={Clock}
          variant="amber"
          className="col-span-2 lg:col-span-1"
          subtitle="Processing / pending"
          action={
            onSwitchToTable && pendingActionCount > 0 ? (
              <button
                onClick={() => onSwitchToTable('Pending')}
                className="text-[0.6875rem] text-[#2A2720] font-semibold hover:underline flex items-center gap-0.5"
              >
                Inspect <ArrowRight className="h-3 w-3" />
              </button>
            ) : undefined
          }
          isLoading={isLoading}
        />
      </div>

      {/* Main Charts Row: Trend Graph + Status Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Daily Order Trends Area Chart */}
        <div className="lg:col-span-2 bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className={`${microgrammaBold.className} text-[1rem] font-bold text-[#2A2720]`}>
                Order Volume & Revenue Velocity
              </h4>
              <p className="text-xs text-[#52615B]">
                Daily order generation curve for {MONTH_NAMES[selectedMonth]} {selectedYear}
              </p>
            </div>

            {/* Metric toggles */}
            <div className="flex items-center bg-[#EAF2EF] border border-[#A3B197]/50 rounded-xl p-1 text-xs font-semibold gap-1">
              <button
                onClick={() => setTrendMetric('both')}
                className={`px-3 py-1 rounded-lg transition-colors ${trendMetric === 'both' ? 'bg-[#2A2720] text-[#D5E24A] shadow-xs' : 'text-[#263431]/80 hover:text-[#2A2720]'
                  }`}
              >
                Combined
              </button>
              <button
                onClick={() => setTrendMetric('orders')}
                className={`px-3 py-1 rounded-lg transition-colors ${trendMetric === 'orders' ? 'bg-[#2A2720] text-[#D5E24A] shadow-xs' : 'text-[#263431]/80 hover:text-[#2A2720]'
                  }`}
              >
                Orders
              </button>
              <button
                onClick={() => setTrendMetric('revenue')}
                className={`px-3 py-1 rounded-lg transition-colors ${trendMetric === 'revenue' ? 'bg-[#2A2720] text-[#D5E24A] shadow-xs' : 'text-[#263431]/80 hover:text-[#2A2720]'
                  }`}
              >
                Revenue (₹)
              </button>
            </div>
          </div>

          <div className="h-[280px] w-full pt-2">
            {isLoading ? (
              <div className="h-full flex items-center justify-center text-[#52615B] text-xs">
                Loading order trends...
              </div>
            ) : totalOrdersCount === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#52615B] text-xs">
                <Package className="h-8 w-8 text-[#A3B197] mb-2" />
                <p>No orders recorded in {MONTH_NAMES[selectedMonth]} {selectedYear}</p>
                <p className="text-[0.6875rem] text-[#52615B] mt-1">Use the calendar navigation above to check other months</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="orderGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#23865A" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#23865A" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D5E24A" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#D5E24A" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE8E3" vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke="#52615B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: '#A3B197' }}
                  />
                  <YAxis
                    yAxisId="orders"
                    stroke="#52615B"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  {(trendMetric === 'revenue' || trendMetric === 'both') && (
                    <YAxis
                      yAxisId="revenue"
                      orientation="right"
                      stroke="#52615B"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    />
                  )}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null
                      const row = payload[0].payload
                      return (
                        <div className="bg-white border border-[#A3B197]/60 rounded-lg p-3 shadow-md text-xs space-y-1">
                          <p className="font-semibold text-[#263431]">{row.dateLabel}, {selectedYear}</p>
                          <div className="flex items-center gap-2 text-[#23865A] font-medium">
                            <span className="w-2 h-2 rounded-full bg-[#23865A]" />
                            <span>Orders: {row.orders}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[#2A2720] font-medium">
                            <span className="w-2 h-2 rounded-full bg-[#D5E24A]" />
                            <span>Revenue: ₹{row.revenue.toLocaleString()}</span>
                          </div>
                          <div className="text-[0.6875rem] text-[#52615B] pt-1 border-t border-[#A3B197]/25">
                            Cumulative: {row.cumulativeOrders} orders (₹{row.cumulativeRevenue.toLocaleString()})
                          </div>
                        </div>
                      )
                    }}
                  />
                  {(trendMetric === 'orders' || trendMetric === 'both') && (
                    <Area
                      yAxisId="orders"
                      type="monotone"
                      dataKey="orders"
                      stroke="#23865A"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#orderGrad)"
                      name="Orders"
                    />
                  )}
                  {(trendMetric === 'revenue' || trendMetric === 'both') && (
                    <Area
                      yAxisId={trendMetric === 'both' ? 'revenue' : 'orders'}
                      type="monotone"
                      dataKey="revenue"
                      stroke="#2A2720"
                      strokeWidth={2}
                      strokeDasharray={trendMetric === 'both' ? '4 2' : undefined}
                      fillOpacity={1}
                      fill="url(#revGrad)"
                      name="Revenue"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Right (1 col): Order Statuses Pie / Donut Chart */}
        <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-xl p-5 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h4 className={`${microgrammaBold.className} text-[1rem] font-bold text-[#2A2720]`}>
                Order Status Distribution
              </h4>
              <span className="text-[0.6875rem] text-[#52615B] font-medium">
                {totalOrdersCount} total
              </span>
            </div>
            <p className="text-xs text-[#52615B] mt-0.5">
              Live lifecycle breakdown for this month
            </p>
          </div>

          <div className="h-[210px] w-full relative flex items-center justify-center">
            {isLoading ? (
              <div className="text-[#52615B] text-xs">Loading statuses...</div>
            ) : statusBreakdown.length === 0 ? (
              <div className="text-center text-[#52615B] text-xs">
                No orders in this period
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null
                        const item = payload[0].payload
                        const pct = totalOrdersCount > 0 ? Math.round((item.value / totalOrdersCount) * 100) : 0
                        return (
                          <div className="bg-white border border-[#A3B197]/60 rounded-lg p-2.5 shadow-md text-xs">
                            <p className="font-semibold text-[#263431] flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                              {item.name}
                            </p>
                            <p className="text-[#52615B] mt-1">
                              {item.value} order{item.value === 1 ? '' : 's'} ({pct}%)
                            </p>
                          </div>
                        )
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Center text in donut */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-bold text-[#263431]">{totalOrdersCount}</span>
                  <span className="text-xs text-[#52615B] uppercase tracking-wider">Orders</span>
                </div>
              </>
            )}
          </div>

          {/* Status Breakdown Legend & Quick Action */}
          <div className="space-y-1.5 pt-2 border-t border-[#A3B197]/25 max-h-[140px] overflow-y-auto">
            {statusBreakdown.map((item) => {
              const pct = totalOrdersCount > 0 ? Math.round((item.value / totalOrdersCount) * 100) : 0
              return (
                <div
                  key={item.name}
                  onClick={() => onSwitchToTable && onSwitchToTable(item.rawStatus)}
                  className={`flex items-center justify-between text-xs py-1 px-1.5 rounded-md hover:bg-[#EAF2EF]/70 transition-colors ${onSwitchToTable ? 'cursor-pointer' : ''
                    }`}
                  title={onSwitchToTable ? `Click to filter table by ${item.name}` : undefined}
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="font-medium text-[#263431]">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#263431] font-semibold">{item.value}</span>
                    <span className="text-[0.6875rem] text-[#52615B] w-8 text-right">{pct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Payment Breakdown & Action Items List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Payment Summary */}
        <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h4 className={`${microgrammaBold.className} text-[0.9375rem] font-bold text-[#2A2720]`}>
              Payment Reconciliation
            </h4>
            <div className="p-1.5 rounded-lg bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]/40">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <p className="text-xs text-[#52615B]">
            Payment confirmation ratio for orders initiated in this month
          </p>

          <div className="pt-2 grid grid-cols-2 gap-3">
            <div className="bg-[#23865A]/10 border border-[#23865A]/25 rounded-lg p-3">
              <p className="text-[0.6875rem] font-semibold text-[#23865A] uppercase tracking-wider">
                Paid / Settled
              </p>
              <p className="text-xl font-bold text-[#263431] mt-1">
                {paymentBreakdown.paid}
              </p>
              <p className="text-xs text-[#23865A] mt-0.5">
                {totalOrdersCount > 0
                  ? `${Math.round((paymentBreakdown.paid / totalOrdersCount) * 100)}% of month`
                  : '—'}
              </p>
            </div>

            <div className="bg-[#E99A35]/10 border border-[#E99A35]/30 rounded-lg p-3">
              <p className="text-[0.6875rem] font-semibold text-[#B57018] uppercase tracking-wider">
                Unpaid / COD
              </p>
              <p className="text-xl font-bold text-[#263431] mt-1">
                {paymentBreakdown.unpaid}
              </p>
              <p className="text-xs text-[#B57018] mt-0.5">
                {totalOrdersCount > 0
                  ? `${Math.round((paymentBreakdown.unpaid / totalOrdersCount) * 100)}% of month${paymentBreakdown.cod > 0 ? ` · ${paymentBreakdown.cod} COD` : ''}`
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Action Items: Orders Needing Attention */}
        <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className={`${microgrammaBold.className} text-[0.9375rem] font-bold text-[#2A2720]`}>
                Action Items ({pendingActionCount})
              </h4>
              <p className="text-xs text-[#52615B]">
                Orders in Pending or Processing state awaiting fulfillment
              </p>
            </div>
            {onSwitchToTable && (
              <button
                onClick={() => onSwitchToTable('Pending')}
                className="text-xs text-[#2A2720] hover:underline font-semibold flex items-center gap-1"
              >
                View all <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="space-y-2 pt-1">
            {recentActionableOrders.length === 0 ? (
              <div className="text-center py-6 text-[#52615B] text-xs">
                <CheckCircle2 className="h-6 w-6 text-[#23865A] mx-auto mb-1.5" />
                All orders in this month are fulfilled or closed!
              </div>
            ) : (
              recentActionableOrders.map((order) => {
                const customerName = order.customerName ||
                  (order.user ? `${order.user.firstName || ''} ${order.user.lastName || ''}`.trim() : '') ||
                  order.email ||
                  'Guest Buyer'
                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-[#A3B197]/35 hover:border-[#2A2720]/40 hover:bg-[#EAF2EF]/50 transition-colors text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#263431]">
                          {order.orderNumber || `#${order.id.slice(0, 8)}`}
                        </span>
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded font-bold uppercase ${order.status === 'PROCESSING'
                            ? 'bg-[#EAF2EF] text-[#2A2720]'
                            : 'bg-[#E99A35]/15 text-[#B57018]'
                            }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <p className="text-[#52615B] text-[0.6875rem] mt-0.5 truncate max-w-[200px]">
                        {customerName}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-bold text-[#263431]">
                        ₹{Number(order.total || order.totalAmount || 0).toLocaleString()}
                      </p>
                      <p className="text-[#52615B] text-xs">
                        {order.items?.length || 1} item{(order.items?.length || 1) === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

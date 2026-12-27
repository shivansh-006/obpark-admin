'use client'

import { Star, Check, X, Trash2, MessageSquareText } from 'lucide-react'
import { useProductReviews, useApproveReview, useRejectReview, useDeleteReview } from '@/hooks/useProductReviews'
import { dialog } from '@/lib/dialog'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { toast } from '@/lib/toast'

const STATUS_BADGE: Record<string, { variant: 'success' | 'warning' | 'danger' | 'neutral'; label: string }> = {
  Published: { variant: 'success', label: 'Published' },
  Pending: { variant: 'warning', label: 'Pending' },
  Rejected: { variant: 'danger', label: 'Rejected' },
}

export function ProductReviewsList() {
  const { data: reviews = [], isLoading } = useProductReviews()
  const approveReview = useApproveReview()
  const rejectReview = useRejectReview()
  const deleteReview = useDeleteReview()

  return (
    <Card padding="lg">
      <CardHeader className="pb-4 mb-2 border-b border-[#A3B197]/35">
        <div>
          <CardTitle display>Customer Reviews</CardTitle>
          <CardDescription>Moderate feedback submitted across the product catalog</CardDescription>
        </div>
        <Badge variant="neutral">{reviews.length} total</Badge>
      </CardHeader>

      {isLoading ? (
        <div className="space-y-3 pt-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-[#EAF2EF] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : !reviews.length ? (
        <EmptyState
          icon={<MessageSquareText className="h-5 w-5" />}
          title="No reviews yet"
          description="Customer product reviews will appear here for moderation."
        />
      ) : (
        <div className="divide-y divide-[#A3B197]/35">
          {reviews.map((r) => {
            const st = STATUS_BADGE[r.status] ?? { variant: 'neutral', label: r.status }
            return (
              <div
                key={r.id}
                className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-[#1E2B28] text-sm">{r.customerName}</p>
                    {r.verifiedBuyer && <Badge variant="success">Verified buyer</Badge>}
                    <span className="text-xs text-[#52615B]">on</span>
                    <span className="text-xs font-semibold text-[#2A2720] bg-[#EAF2EF] px-2 py-0.5 rounded-md border border-[#A3B197]/45">
                      {r.productName}
                    </span>
                  </div>

                  <div className="flex items-center gap-1" aria-label={`Rated ${r.rating} out of 5`}>
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < r.rating ? 'fill-[#E99A35] text-[#8F5306]' : 'text-[#DCE8E3]'
                        }`}
                      />
                    ))}
                    <span className="text-xs font-mono font-semibold text-[#52615B] ml-1 tabular-nums">
                      {r.rating}.0
                    </span>
                  </div>

                  <p className="text-sm text-[#44534D] leading-relaxed">{r.comment}</p>
                  <p className="text-xs text-[#52615B] tabular-nums">{r.date}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Badge variant={st.variant}>{st.label}</Badge>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4F8F6] border border-[#A3B197]/45">
                    <button
                      type="button"
                      aria-label="Approve review"
                      title="Approve review"
                      onClick={() =>
                        approveReview.mutate(r.id, {
                          onSuccess: () => toast.success('Review approved and published'),
                          onError: () => toast.error('Failed to approve review'),
                        })
                      }
                      disabled={approveReview.isPending || r.status === 'Published'}
                      className="p-1.5 rounded-lg text-[#52615B] hover:text-[#1B6A47] hover:bg-[#23865A]/12 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Reject review"
                      title="Reject review"
                      onClick={() =>
                        rejectReview.mutate(r.id, {
                          onSuccess: () => toast.info('Review rejected'),
                          onError: () => toast.error('Failed to reject review'),
                        })
                      }
                      disabled={rejectReview.isPending || r.status === 'Rejected'}
                      className="p-1.5 rounded-lg text-[#52615B] hover:text-[#8F5306] hover:bg-[#E99A35]/15 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete review"
                      title="Delete review"
                      onClick={async () => {
                        const confirmed = await dialog.confirm({
                          title: 'Delete Review',
                          message: 'Are you sure you want to delete this customer review?',
                          confirmText: 'Delete Review',
                          cancelText: 'Cancel',
                          variant: 'danger',
                        })
                        if (confirmed) {
                          deleteReview.mutate(r.id, {
                            onSuccess: () => toast.success('Review deleted'),
                            onError: () => toast.error('Failed to delete review'),
                          })
                        }
                      }}
                      disabled={deleteReview.isPending}
                      className="p-1.5 rounded-lg text-[#52615B] hover:text-[#B02E29] hover:bg-[#D94B45]/12 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

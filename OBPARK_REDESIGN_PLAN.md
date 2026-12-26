# OBPARK INC Admin — Redesign Implementation Plan

**Repository:** `/home/yash/Obrive/obpark-admin`  
**Target Directory:** `apps/web/` (frontend only; `apps/api/` strictly untouched)

---

## Implementation Phases & Checklist

### Phase 1 — Audit & Documentation
- [x] Full inventory of routes, components, stores, hooks, theme, fonts, and public assets
- [x] Create `OBPARK_UI_UX_AUDIT.md`
- [x] Create `OBPARK_DESIGN_SYSTEM.md`
- [x] Create `OBPARK_REDESIGN_PLAN.md`

### Phase 2 — Tokens, Global CSS, Theme & Reusable UI Primitives
- [ ] `apps/web/app/globals.css` — restore `html { font-size: 100% }`, remove duplicate font `@import` & `!important` label override, add OBPARK CSS tokens, shadows, usable scrollbars, `.obpark-grid`, reduced-motion rules, `overflow-x: clip`
- [ ] `apps/web/lib/theme.ts` — upgrade `createObparkGridTheme()` defaults, add `PARTIALLY_SHIPPED` to `ORDER_STATUS_COLORS`, add `CHART_THEME`
- [ ] `apps/web/store/toast.store.ts` & `apps/web/lib/toast.ts` — non-blocking toast system
- [ ] `apps/web/components/ui/Button.tsx`
- [ ] `apps/web/components/ui/Input.tsx`
- [ ] `apps/web/components/ui/Badge.tsx`
- [ ] `apps/web/components/ui/Card.tsx`
- [ ] `apps/web/components/ui/Tabs.tsx`
- [ ] `apps/web/components/ui/Modal.tsx`
- [ ] `apps/web/components/ui/States.tsx`
- [ ] `apps/web/components/ui/Pagination.tsx`
- [ ] `apps/web/components/ui/Toast.tsx`
- [ ] Upgrade `apps/web/components/ui/KpiCard.tsx`
- [ ] Upgrade `apps/web/components/ui/UniversalDialog.tsx`
- [ ] Wire `ToastContainer` & `<MotionConfig reducedMotion="user">` into `apps/web/components/Providers.tsx`

### Phase 3 — Login, Shell, Sidebar, Header & Command Search
- [ ] `apps/web/app/login/page.tsx` — elevate spatial dark brand panel + crisp glass-rimmed sign-in card (preserve auth/redirect logic)
- [ ] `apps/web/app/admin/layout.tsx` — upgraded auth loading screen + Framer Motion mobile drawer with Escape close
- [ ] `apps/web/components/admin/layout/Sidebar.tsx` — refined grouped navigation, readable Geist section labels, lime active rail, user footer (keep `/admin/products/media` commented out)
- [ ] `apps/web/components/admin/layout/Header.tsx` — sticky liquid-glass bar, mobile page title, mobile search trigger, polished `Ctrl/Cmd+K` command search dropdown with keyboard navigation

### Phase 4 — Dashboard & Analytics
- [ ] `apps/web/app/admin/page.tsx` — Bento Grid executive dashboard, **remove `MOCK_LIVE_USERS_BARS` / demo sessions**, remove duplicate inline AG Grid CSS, improve readability
- [ ] `apps/web/components/admin/dashboard/MonthlyReportCard.tsx` — larger readable chart, crisp axes/tooltip, polished month selector
- [ ] `apps/web/app/admin/analytics/page.tsx` — upgraded Bento analytics charts (`260px+`), readable axes/legends/tooltips

### Phase 5 — Orders, Products, Customers, Categories & Coupons
- [ ] `apps/web/app/admin/orders/page.tsx` — **preserve Request 1 payment-status fix & `PARTIALLY_SHIPPED`**, remove duplicate `<style>`, upgrade filters/AG Grid/actions
- [ ] `apps/web/components/admin/orders/OrderOverview.tsx` — **preserve Request 1 exclusions**, upgrade KPIs/charts/tooltip readability
- [ ] `apps/web/app/admin/products/page.tsx`, `add/page.tsx`, `media/page.tsx`, `reviews/page.tsx`
- [ ] `apps/web/components/admin/products/ProductListTable.tsx` — remove duplicate CSS, upgrade toolbar/AG Grid
- [ ] `apps/web/components/admin/products/ProductMediaGrid.tsx` — polished media cards & empty/loading states
- [ ] `apps/web/components/admin/products/ProductReviewsList.tsx` — replace generic gray/green/amber Tailwind classes with OBPARK tokens
- [ ] `apps/web/components/admin/products/HsnTaxSelect.tsx` — improved readability & contrast
- [ ] `apps/web/components/admin/products/AddProductForm.tsx` & `EditProductModal.tsx` — crisp section hierarchy & focus/error polish
- [ ] `apps/web/app/admin/customers/page.tsx` — **remove `"Live Visitors" 28 Demo` KPI card**
- [ ] `apps/web/components/admin/customers/CustomerTable.tsx`, `CustomerDetailPanel.tsx`, `CustomerMonthOverview.tsx` — remove duplicate CSS, readable contrast/axes
- [ ] `apps/web/app/admin/categories/page.tsx` — remove duplicate CSS, upgrade modals & upload slots
- [ ] `apps/web/app/admin/coupons/page.tsx` — remove duplicate CSS, upgrade validator & modals

### Phase 6 — Vendors, Shipments, Payouts & Transactions
- [ ] `apps/web/app/admin/vendors/page.tsx` — sectioned onboarding modal (Business, Contact, Tax/Commission, Bank/UPI), replace native `alert`/`confirm`
- [ ] `apps/web/app/admin/shipments/page.tsx` — tracking table, override modal, copy-link toast feedback, replace native `alert`/`confirm`
- [ ] `apps/web/app/admin/payouts/page.tsx` — high-readability `tabular-nums` financial ledger, vendor breakdown & settlement modal, replace native `alert`
- [ ] `apps/web/app/admin/transactions/page.tsx` — remove duplicate CSS, honest read-only gateway status card (no misleading `"Active (Demo)"` edit claim), clean detail modal

### Phase 7 — Returns & Claims, Support Desk, Queues, Admin Roles & Settings
- [ ] `apps/web/app/admin/returns/page.tsx` — unified tabs, badges, inspection/refund/warranty modals, replace native `alert`
- [ ] `apps/web/app/admin/support/page.tsx` — modern two-pane inbox, internal note visual distinction, composer polish, create ticket modal
- [ ] `apps/web/app/admin/queues/page.tsx` — clean DLQ hierarchy, payload modal, replace native `confirm`, auto-refresh indicator
- [ ] `apps/web/app/admin/adminrole/page.tsx` & `components/admin/adminrole/*` — consistent tokens/readability (preserve all logic)
- [ ] `apps/web/app/admin/settings/page.tsx` — polished controls, clear non-persistent local demo notice, live API health pill

### Phase 8 — Public Dispatch Portal
- [ ] `apps/web/app/dispatch/[token]/page.tsx` — preserve unauthenticated token API flow, replace native `alert()` with inline error banner, upgrade mobile-first fulfillment card & confirmation state

### Phase 9 — Verification, Screenshots & QA Report
- [ ] `pnpm --filter web lint`
- [ ] `pnpm --filter web test`
- [ ] `npx tsc --noEmit` in `apps/web`
- [ ] `pnpm --filter web build`
- [ ] Verify `git diff --stat` confirms zero unintended changes to `apps/api/`, Prisma, or `.env*`
- [ ] Live visual screenshot check (desktop, tablet, mobile) via browser subagent against local dev server on port 3051
- [ ] Create `OBPARK_UX_QA_REPORT.md` documenting all changes, preserved workflows, fixes, actual test results, and any limitations

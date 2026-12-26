# OBPARK INC Admin — UI/UX Audit

**Date:** 2026-12-26  
**Scope:** `/home/yash/Obrive/obpark-admin/apps/web/` (Frontend-only; `apps/api/`, Prisma, migrations, and `.env*` excluded)  
**Stack:** Next.js 16.2.6, React 19.2.4, Tailwind CSS v4, Framer Motion 12, Radix UI 1.4, AG Grid 36.2, Recharts 3.9, Lucide 1.14, TanStack Query 5, Zustand 5.

---

## 1. Existing Route Inventory

| Route | File | Purpose | Auth | Nav Visibility |
| --- | --- | --- | --- | --- |
| `/` | `app/page.tsx` | Server redirect to `/admin` or `/login` based on session cookie | Session check | Entry |
| `/login` | `app/login/page.tsx` | Dark spatial brand panel + admin credential login form | Public | Entry |
| `/dispatch/[token]` | `app/dispatch/[token]/page.tsx` | Vendor token-based fulfillment & AWB dispatch portal | Public (token) | Standalone |
| `/admin` | `app/admin/page.tsx` | Bento executive dashboard (KPIs, Monthly Report, Recent Orders, Best Selling, Top Products) | Admin | Visible |
| `/admin/analytics` | `app/admin/analytics/page.tsx` | Revenue & order status analytics, top products, coupon metrics | Admin | Visible |
| `/admin/orders` | `app/admin/orders/page.tsx` | Order overview & AG Grid management, status updates, payment badges, invoices, CSV | Admin | Visible |
| `/admin/products` | `app/admin/products/page.tsx` | Product catalog AG Grid table, edit modal, delete, CSV | Admin | Visible |
| `/admin/products/add` | `app/admin/products/add/page.tsx` | Add product form with live preview, HSN/GST tax calculation, multi-image upload | Admin | Visible |
| `/admin/products/media` | `app/admin/products/media/page.tsx` | Product media gallery grid | Admin | **Hidden** (commented out in `Sidebar.tsx` / `adminNav.ts`) |
| `/admin/products/reviews` | `app/admin/products/reviews/page.tsx` | Customer review moderation (approve/reject/delete) | Admin | Visible |
| `/admin/customers` | `app/admin/customers/page.tsx` | Customer directory AG Grid, detail panel, monthly cohort overview | Admin | Visible |
| `/admin/vendors` | `app/admin/vendors/page.tsx` | Vendor onboarding, KYC/GST/commission/bank management, status toggles | Admin | Visible |
| `/admin/shipments` | `app/admin/shipments/page.tsx` | Multi-vendor shipment dispatch, tracking override, dispatch link copy | Admin | Visible |
| `/admin/payouts` | `app/admin/payouts/page.tsx` | Financially sensitive vendor ledger, settlement modal, CSV export | Admin | Visible |
| `/admin/returns` | `app/admin/returns/page.tsx` | Returns & warranty claims tabs, inspection, refunds, claim resolution | Admin | Visible |
| `/admin/support` | `app/admin/support/page.tsx` | Two-pane customer support inbox, conversation thread, internal notes | Admin | Visible |
| `/admin/queues` | `app/admin/queues/page.tsx` | Outbox event queue & DLQ monitoring, retry single/all, purge | Admin | Visible |
| `/admin/transactions` | `app/admin/transactions/page.tsx` | Transaction ledger AG Grid, KPIs, detail modal, CSV export | Admin | Visible |
| `/admin/categories` | `app/admin/categories/page.tsx` | Category management AG Grid, Shop Card / Banner / Slider uploads, preview | Admin | Visible |
| `/admin/coupons` | `app/admin/coupons/page.tsx` | Coupon management AG Grid, validator, add/edit modals | Admin | Visible |
| `/admin/adminrole` | `app/admin/adminrole/page.tsx` | Admin profile overview, edit profile, password change, admin creation | Admin | Visible |
| `/admin/settings` | `app/admin/settings/page.tsx` | System & operations settings panel + live API health indicator | Admin | Visible |

---

## 2. Critical Readability & Global CSS Issues

1. **Root font size compressed to `82.5%` (`app/globals.css:20-22`):**
   - Makes `1rem = 13.2px`, shrinking `text-xs` to `9.9px`, `text-sm` to `11.55px`, and `text-[10px]` to `8.25px`.
   - Severely degrades readability of order IDs, financial figures, customer emails, table cells, and form inputs on standard laptop resolutions (1280px–1440px).
   - **Fix:** Restore `html { font-size: 100%; }` (true 16px root) and standardize a readable typography scale across components.

2. **Aggressive global `!important` `label` override (`app/globals.css:123-129`):**
   - Forces `font-size: 0.875rem !important; font-weight: 600 !important; color: #263431 !important;` onto nearly all `<label>` elements, breaking compact inline labels, toggle labels, and utility overrides.
   - **Fix:** Remove the global `!important` override and control labels cleanly via reusable form components and Tailwind utilities.

3. **Duplicate font loading:**
   - `lib/fonts.ts` loads local `geist-variable.woff2`, local `microgramma-bold.otf`, and Google `Michroma` + `Plus_Jakarta_Sans`.
   - `app/globals.css` also includes a redundant `@import url('https://fonts.googleapis.com/css2?family=Michroma&display=swap')`.
   - **Fix:** Remove the redundant CSS `@import`.

4. **Overuse of `Microgramma Bold` for small UI text:**
   - Microgramma is a wide extended display typeface suited for brand wordmarks and section/page headings.
   - Currently applied to `KpiCard` labels (`10px uppercase tracking-wider`), sidebar group labels, status pills, buttons, and form labels — making micro-copy wide, blurry, and slow to scan.
   - **Fix:** Restrict `Microgramma Bold` to display headings, page titles, and key brand marks. Use `Geist` (`font-sans`) with `tabular-nums` for labels, body copy, tables, badges, controls, and monetary values.

5. **Accessibility contrast deficits:**
   - `#78857F` (secondary text) on `#FFFFFF` is ~3.8:1 (below WCAG AA 4.5:1 for normal text).
   - `#E99A35` (warning) on `#FFFFFF` is ~2.3:1 (unreadable for warning badges/text).
   - **Fix:** Preserve the board palette hues while introducing accessible text pairings: `--obpark-text-muted: #52615B` (~6.5:1 on white) and `--obpark-warning-text: #8F5306` (~5.6:1 on white / amber-tinted surface).

---

## 3. Fake / Demo Data & Misleading Elements

| Screen | Issue Found | Remediation |
| --- | --- | --- |
| `/admin` (`app/admin/page.tsx`) | `"Live user tracking"` card using hardcoded `MOCK_LIVE_USERS_BARS` and `42` `"Active sessions (Demo)"` | **Remove entirely**; promote genuine `"Sales by State"` or real API-backed metrics cleanly. Never invent replacement numbers. |
| `/admin/customers` (`app/admin/customers/page.tsx`) | `"Live Visitors"` KPI card hardcoded to `28` `"Active now (Demo)"` | **Remove** demo KPI card and reflow grid to real API-backed customer KPIs. |
| `/admin/transactions` (`app/admin/transactions/page.tsx`) | `"Active (Demo)"` payment method card with local-only editable modal | Clarify honestly as a read-only Gateway Status/Reference card or remove misleading `"Active (Demo)"` edit state. |
| `/admin/settings` (`app/admin/settings/page.tsx`) | Demo settings panel stored in local session state | Explicitly labeled as **Local Preview / Non-persistent** with clear notice; preserve live `/health` API indicator. |

---

## 4. Component & Pattern Inconsistencies

1. **Duplicate AG Grid CSS blocks:**
   - `admin/page.tsx`, `orders/page.tsx`, `transactions/page.tsx`, `categories/page.tsx`, `coupons/page.tsx`, `ProductListTable.tsx`, and `CustomerTable.tsx` each inject their own `<style>` or `<style jsx global>` blocks duplicating `.ag-cell`, `.ag-cell-wrapper`, `.ag-cell-value`, `.ag-react-container`, and `.ag-header-cell-label` flex centering.
   - **Fix:** Consolidate once into `.obpark-grid` in `globals.css` and enhance `createObparkGridTheme()` in `lib/theme.ts`.

2. **Native browser dialogs (`alert()` / `confirm()`):**
   - `shipments`, `vendors`, `payouts`, `returns`, `queues`, and `dispatch/[token]` still trigger blocking native `alert()` / `confirm()` popups.
   - **Fix:** Replace with `dialog.confirm()` / `dialog.alert()` (`UniversalDialog`), a unified `Toast` notification stack, and inline error/status banners on `/dispatch/[token]`.

3. **Fragmented UI primitives:**
   - No shared `Button`, `Input`, `Textarea`, `Select`, `Badge`, `Card`, `Modal`, `Tabs`, `States` (Empty/Error/Skeleton), `Pagination`, or `Toast` components exist in `components/ui/`.
   - Mixed radii (`rounded-lg`, `rounded-xl`, `rounded-2xl`), inconsistent button color pairs (`#101817`/`#D5E24A` vs `#D5E24A`/`#2A2720`), and widespread `transition-all` declarations.

4. **Small charts & default Recharts tooltips:**
   - `analytics/page.tsx` uses `fontSize={8}` on chart axes with tiny heights (`112px`–`154px`).
   - `MonthlyReportCard.tsx` uses `fontSize={9}` on axes.
   - **Fix:** Raise chart heights (`240px–300px`), axis labels to `11px–12px`, and standardize brand-styled tooltips, gridlines, and legends via `CHART_THEME`.

5. **Outdated `ProductReviewsList.tsx` palette:**
   - Still uses generic Tailwind `bg-gray-100`, `text-gray-800`, `bg-green-100`, `bg-amber-100`, `bg-red-100` instead of OBPARK sage/charcoal/lime tokens.

6. **Mobile navigation & header polish:**
   - Several pages keep unused `drawerOpen` local state while `Header` delegates to `useUIStore.openMobileSidebar()`.
   - Header hides command search completely below `md` with no mobile search button, and hides page titles on extra-small viewports.
   - Mobile drawer lacks Escape-key handling and smooth Framer Motion enter/exit choreography.

7. **Inline `status` dots & color-only indicators:**
   - Some status indicators rely heavily on tiny colored dots/pills. Standardize accessible `Badge` components with clear text labels and subtle Lucide icons where helpful.

---

## 5. Preserved Constraints Checklist

- Zero modifications to `apps/api/`, Prisma schema, migrations, or `.env*`.
- Preserves Request 1 fixes in `orders/page.tsx` and `OrderOverview.tsx` (real payment status resolution + `PARTIALLY_SHIPPED`).
- Preserves `lib/api.ts` single-flight refresh mechanism, `credentials: 'include'`, `ALLOWED_OBPARK_ROLES`, middleware, and redirect sanitization.
- Preserves `/dispatch/[token]` public unauthenticated token workflow.
- Preserves hidden sidebar item `/admin/products/media` commented out in `Sidebar.tsx` / `adminNav.ts`.

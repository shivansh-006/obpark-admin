# OBPARK INC Admin — Design System

**Identity:** OBPARK Commerce & Mobility Operations Workspace  
**Palette Foundation:** Board-approved Sage + Deep Charcoal + Brand Lime (never generic SaaS blue/indigo or OBcrew styling).  
**Primary Goal:** Effortless laptop readability (true 16px root), crisp operational scanning, strong financial hierarchy, and tactile enterprise craft.

---

## 1. Design Philosophy (10 Influences Applied Selectively)

| Influence | Where Applied | Restraint Rule |
| --- | --- | --- |
| **Minimalism** | Global foundation, page whitespace, table cell clarity, form breathing room | Never crowd data or add decorative noise |
| **Bento Grid** | `/admin` Dashboard, `/admin/analytics`, KPI + summary layouts | Modular, aligned 12-col grids with consistent 16px–20px gaps |
| **Glassmorphism / Liquid Glass** | Sticky top header, command search dropdown, modal backdrops, floating overlays | Translucent surface + soft specular top hairline + subtle blur only on floating layers |
| **Spatial UI** | `/login` brand panel (layered contour grid, glowing Commerce/Parking/Mobility route) | Reserve dramatic spatial depth for brand storytelling |
| **Brutalism** | Key operational KPI numbers, high-contrast charcoal CTAs, tabular financial totals | Use sharp typographic contrast only where hierarchy benefits |
| **Neumorphism (subtle)** | Recessed search inputs, segmented tab tracks, subtle inset icon wells | Keep borders crisp for WCAG visibility |
| **Skeuomorphism (subtle)** | Tactile button press states (`active:scale-[0.985]`), hairline physical keycap hints (`⌘K`) | No heavy bevels or faux textures |
| **Claymorphism (subtle)** | Selected small icon badges & primary accent chips | Soft elevation only, never puffy cards |
| **Maximalism (restrained)** | Dense operational tables, multi-metric payout ledgers, order detail views | Rich data presentation without visual clutter |

---

## 2. Color Tokens

### Brand & Surface Tokens

| Token | Hex | Usage |
| --- | --- | --- |
| `--obpark-lime` | `#D5E24A` | Primary brand accent, active markers, primary accent CTAs |
| `--obpark-lime-hover` | `#C6D43B` | Lime hover state |
| `--obpark-lime-soft` | `rgba(213, 226, 74, 0.22)` | Subtle active row/pill/tab tint |
| `--obpark-charcoal` | `#101817` | Primary dark CTA, sidebar surface, dark KPI/brand panels |
| `--obpark-contrast` | `#2A2720` | Strong headings, text on lime backgrounds, dark borders |
| `--obpark-bg` | `#D0DDD4` | Main application canvas |
| `--obpark-surface` | `#FFFFFF` | Primary cards, modals, tables |
| `--obpark-surface-sage` | `#EAF2EF` | Secondary surface, table headers, inset wells, hover rows |
| `--obpark-surface-sage-strong` | `#DCE8E3` | Pressed/selected subtle sage surface |
| `--obpark-muted-sage` | `#839D92` | Decorative lines, subtle icons, secondary chart series |
| `--obpark-border` | `#A3B197` | Structural borders & input outlines |
| `--obpark-border-subtle` | `rgba(163, 177, 151, 0.48)` | Card/divider hairline borders |

### Accessible Text Tokens

| Token | Hex | Contrast on `#FFFFFF` | Usage |
| --- | --- | --- | --- |
| `--obpark-text-primary` | `#1E2B28` | ~14.7:1 | Primary body, table values, input text |
| `--obpark-text-secondary` | `#44534D` | ~8.0:1 | Supporting copy, table subtitles |
| `--obpark-text-muted` | `#52615B` | ~6.5:1 | Labels, captions, placeholders, axis ticks |
| `--obpark-text-legacy-muted` | `#78857F` | ~3.8:1 | Icons/disabled/decorative only (never small body text) |

### Semantic Status Tokens

| Status | Accent Hex | Accessible Text Hex | Tinted BG |
| --- | --- | --- | --- |
| **Success** | `#23865A` | `#1B6A47` | `rgba(35, 134, 90, 0.11)` |
| **Warning** | `#E99A35` | `#8F5306` | `rgba(233, 154, 53, 0.15)` |
| **Error / Danger** | `#D94B45` | `#B02E29` | `rgba(217, 75, 69, 0.11)` |
| **Info / Neutral** | `#3B6D8C` | `#27506A` | `rgba(59, 109, 140, 0.11)` |

---

## 3. Typography Hierarchy

**Root:** `html { font-size: 100%; }` (true `16px`).

| Role | Font Family | Size | Weight | Tracking / Notes |
| --- | --- | --- | --- | --- |
| **Brand / Page Display** | `Microgramma Bold` | `20px–26px` (`1.25–1.625rem`) | `700` | Tight/normal tracking (`-0.01em`), never below `14px` |
| **Section Title** | `Microgramma Bold` | `15px–17px` (`0.9375–1.0625rem`) | `700` | Concise headings only |
| **Card / Subheading** | `Geist` | `14px–15px` | `600` | Clean scannability |
| **KPI Hero Value** | `Geist` (`tabular-nums`) | `24px–32px` | `700` | Crisp numerical alignment for ₹ totals & counts |
| **Body / Table Cells** | `Geist` | `13px–14px` (`0.8125–0.875rem`) | `400–500` | Standard readable density at laptop resolutions |
| **Form Labels** | `Geist` | `13px` (`0.8125rem`) | `600` | Sentence case, clear spacing above input |
| **Badges / Micro Meta** | `Geist` | `12px` (`0.75rem`) | `600` | Readable floor (`12px` minimum for critical info) |
| **IDs / AWB / Currency** | `Geist Mono` / `tabular-nums` | `12.5px–13.5px` | `500–600` | Aligned financial columns & copyable IDs |

---

## 4. Layout, Spacing, Radii & Elevation

- **Spacing unit:** 4px scale (`p-4`, `p-5`, `p-6`, `gap-4`, `gap-5`, `gap-6`).
- **Content max width:** Fluid full width inside desktop shell with comfortable outer padding (`p-4 sm:p-6 lg:p-7`).
- **Radii:**
  - Controls / Inputs / Buttons: `10px–12px` (`rounded-xl`)
  - Cards / Tables / Containers: `16px` (`rounded-2xl`)
  - Modals / Drawers: `20px` (`rounded-2xl` / `rounded-3xl`)
  - Badges / Chips / Segmented pills: `rounded-full`
- **Elevation:**
  - Card resting: `0 1px 2px rgba(16, 24, 23, 0.04), 0 6px 20px -12px rgba(16, 24, 23, 0.10)`
  - Card interactive hover: `0 10px 28px -14px rgba(16, 24, 23, 0.16)`
  - Floating glass header: `bg-[#EAF2EF]/78 backdrop-blur-xl border-b border-[#A3B197]/45` + top hairline highlight
  - Modal / Popover: `0 24px 64px -20px rgba(16, 24, 23, 0.30)`
- **Scrollbars:** Usable `9px` width/height, transparent/sage track, rounded `#839D92/60` thumb, hover `#52615B`.
- **Overflow discipline:** `overflow-x: clip` on `html, body` (never hides sticky positioning).

---

## 5. Core Reusable Components (`apps/web/components/ui/`)

- `Button.tsx` — `primary` (charcoal + lime text), `accent` (lime + contrast text), `secondary` (sage), `outline`, `ghost`, `danger`, `iconOnly`; sizes `sm | md | lg`; loading spinner; tactile press.
- `Input.tsx` — `Input`, `Textarea`, `Select`, `SearchInput`, `FieldLabel`, `FieldHint`, `FieldError`.
- `Badge.tsx` — Semantic status pill (`success`, `warning`, `danger`, `info`, `neutral`, `lime`, `dark`) with optional Lucide icon (never color-only).
- `Card.tsx` — `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `PageHeader`.
- `Tabs.tsx` — Segmented / underline tabs with Framer Motion `layoutId` active indicator.
- `Modal.tsx` — Accessible Escape-key, scroll-lock, glass backdrop, Framer Motion enter/exit dialog shell (`Modal`, `ModalHeader`, `ModalBody`, `ModalFooter`).
- `States.tsx` — `EmptyState`, `ErrorState`, `LoadingState`, `SkeletonBlock`, `SkeletonTable`.
- `Pagination.tsx` — Unified pagination bar for non-AG Grid lists.
- `Toast.tsx` (+ `store/toast.store.ts` & `lib/toast.ts`) — Non-blocking animated toast stack (success, error, warning, info).
- `KpiCard.tsx` — Upgraded Bento KPI card (`default`, `dark`, `lime`, `sage`, `emerald`, `amber`, `danger` tones), readable Geist label, crisp `tabular-nums` value, trend/subtitle, skeleton state.
- `UniversalDialog.tsx` — Upgraded Framer Motion confirm/alert modal using unified `Button` styles.

---

## 6. Data Tables (AG Grid) & Charts (Recharts)

- **AG Grid:** Single `createObparkGridTheme()` in `lib/theme.ts` (`fontSize: 13`, `headerFontSize: 12`, `rowHeight: 54`, `headerHeight: 42`, crisp borders, sage hover, lime-tinted selection) + single `.obpark-grid` centering rule in `globals.css`. No inline `<style>` duplication inside pages.
- **Recharts:** Shared `CHART_THEME` constants in `lib/theme.ts` — axis tick `11.5px` in `#52615B`, dashed `#DCE8E3` horizontal gridlines, consistent OBPARK series colors (`#101817`, `#23865A`, `#839D92`, `#C6D43B`, `#E99A35`, `#D94B45`), custom rounded glass-white tooltip cards with `tabular-nums`.

---

## 7. Motion & Accessibility

- Use Framer Motion sparingly for sidebar drawer, modal/dialog enter-exit, toast stack, command search dropdown, and tab indicator.
- Transitions: fast `150ms–220ms` ease-out; tactile buttons `active:scale-[0.985]`. Never use `transition: all`.
- Honor `@media (prefers-reduced-motion: reduce)` globally and wrap app with `<MotionConfig reducedMotion="user">`.
- Keyboard accessible focus rings (`focus-visible:ring-2 focus-visible:ring-[#D5E24A] focus-visible:ring-offset-2`).

import { themeQuartz } from 'ag-grid-community'

/**
 * Board-approved OBPARK INC color token registry.
 * Source of truth for AG Grid themes, Recharts visualizations, and canvas helpers.
 */
export const BRAND_COLORS = {
  // Core Brand
  lime: '#D5E24A', // Main Brand Identity
  limeHover: '#C6D43B',
  contrast: '#2A2720', // Logo contrast, secondary buttons, icons, headings
  contrastHover: '#1B1915',

  // Surfaces & Backgrounds
  appBg: '#D0DDD4', // App Background
  surface: '#FFFFFF', // Primary card/table/modal Surface
  secondarySurface: '#EAF2EF', // Visual Secondary Surface tint
  sageMuted: '#839D92', // Secondary Surface accent / muted sage
  darkBg: '#101817', // Dark Background

  // Typography & Borders
  textPrimary: '#263431',
  textSecondary: '#78857F',
  border: '#A3B197',
  borderSubtle: 'rgba(163, 177, 151, 0.45)',

  // Semantic Status
  success: '#23865A',
  warning: '#E99A35',
  error: '#D94B45',
} as const

/**
 * Shared AG Grid theme configured to the OBPARK INC board-approved palette.
 */
export function createObparkGridTheme(options?: {
  headerFontSize?: number
  fontSize?: number
  rowHeight?: number
  headerHeight?: number
  borderRadius?: number
}) {
  return themeQuartz.withParams({
    accentColor: BRAND_COLORS.contrast,
    backgroundColor: BRAND_COLORS.surface,
    headerBackgroundColor: BRAND_COLORS.secondarySurface,
    headerTextColor: BRAND_COLORS.textPrimary,
    foregroundColor: BRAND_COLORS.textPrimary,
    headerFontWeight: 700,
    headerFontSize: options?.headerFontSize ?? 12,
    fontSize: options?.fontSize ?? 12,
    borderColor: 'rgba(163, 177, 151, 0.45)',
    borderRadius: options?.borderRadius ?? 12,
    browserColorScheme: 'light',
    rowHoverColor: 'rgba(234, 242, 239, 0.7)',
    selectedRowBackgroundColor: 'rgba(213, 226, 74, 0.18)',
    rowHeight: options?.rowHeight ?? 52,
    headerHeight: options?.headerHeight ?? 40,
  })
}

export const ORDER_STATUS_COLORS: Record<string, string> = {
  DELIVERED: BRAND_COLORS.success,
  CONFIRMED: BRAND_COLORS.lime,
  SHIPPED: BRAND_COLORS.sageMuted,
  PROCESSING: BRAND_COLORS.contrast,
  PENDING: BRAND_COLORS.warning,
  CANCELLED: BRAND_COLORS.error,
  REFUNDED: BRAND_COLORS.textSecondary,
}

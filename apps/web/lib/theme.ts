import { themeQuartz } from 'ag-grid-community'

/**
 * Board-approved OBPARK INC color token registry.
 * Source of truth for AG Grid themes, Recharts visualizations, and canvas helpers.
 */
export const BRAND_COLORS = {
  // Core Brand
  lime: '#D5E24A',
  limeHover: '#C6D43B',
  contrast: '#2A2720',
  contrastHover: '#1B1915',

  // Surfaces & Backgrounds
  appBg: '#D0DDD4',
  surface: '#FFFFFF',
  secondarySurface: '#EAF2EF',
  secondarySurfaceStrong: '#DCE8E3',
  sageMuted: '#839D92',
  darkBg: '#101817',

  // Typography & Borders (accessible pairings)
  textPrimary: '#1E2B28',
  textSecondary: '#44534D',
  textMuted: '#52615B',
  textLegacyMuted: '#78857F',
  border: '#A3B197',
  borderSubtle: 'rgba(163, 177, 151, 0.48)',

  // Semantic Status
  success: '#23865A',
  successText: '#1B6A47',
  warning: '#E99A35',
  warningText: '#8F5306',
  error: '#D94B45',
  errorText: '#B02E29',
  info: '#3B6D8C',
  infoText: '#27506A',
} as const

/**
 * Shared AG Grid theme configured to the OBPARK INC board-approved palette
 * with readable laptop-resolution defaults.
 */
export function createObparkGridTheme(options?: {
  headerFontSize?: number
  fontSize?: number
  rowHeight?: number
  headerHeight?: number
  borderRadius?: number
  cellHorizontalPadding?: number
}) {
  return themeQuartz.withParams({
    accentColor: BRAND_COLORS.contrast,
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    headerBackgroundColor: 'rgba(234, 242, 239, 0.65)',
    headerTextColor: '#263431',
    foregroundColor: BRAND_COLORS.textPrimary,
    headerFontWeight: 600,
    headerFontSize: options?.headerFontSize ?? 12.5,
    fontSize: options?.fontSize ?? 13,
    borderColor: 'rgba(163, 177, 151, 0.42)',
    borderRadius: options?.borderRadius ?? 12,
    browserColorScheme: 'light',
    rowHoverColor: 'rgba(234, 242, 239, 0.78)',
    selectedRowBackgroundColor: 'rgba(213, 226, 74, 0.22)',
    rowHeight: options?.rowHeight ?? 54,
    headerHeight: options?.headerHeight ?? 42,
    cellHorizontalPadding: options?.cellHorizontalPadding ?? 14,
  })
}

/**
 * Shared Recharts theme constants for consistent readable typography and palette.
 */
export const CHART_THEME = {
  gridStroke: '#DCE8E3',
  axisStroke: '#52615B',
  axisFontSize: 12,
  legendFontSize: 12,
  tooltipStyle: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    border: '1px solid rgba(163, 177, 151, 0.65)',
    borderRadius: '12px',
    boxShadow: '0 12px 28px -12px rgba(16, 24, 23, 0.22)',
    color: '#1E2B28',
    fontSize: '12.5px',
    padding: '10px 12px',
  },
  series: [
    BRAND_COLORS.darkBg,
    BRAND_COLORS.success,
    BRAND_COLORS.sageMuted,
    BRAND_COLORS.limeHover,
    BRAND_COLORS.warning,
    BRAND_COLORS.error,
  ],
} as const

export const ORDER_STATUS_COLORS: Record<string, string> = {
  DELIVERED: BRAND_COLORS.success,
  CONFIRMED: BRAND_COLORS.limeHover,
  SHIPPED: BRAND_COLORS.sageMuted,
  PARTIALLY_SHIPPED: BRAND_COLORS.info,
  PROCESSING: BRAND_COLORS.contrast,
  PENDING: BRAND_COLORS.warning,
  CANCELLED: BRAND_COLORS.error,
  REFUNDED: BRAND_COLORS.textMuted,
}

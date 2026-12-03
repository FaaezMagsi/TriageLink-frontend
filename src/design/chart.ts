import type { CSSProperties } from 'react'

/** Recharts styling that follows the active theme (values are CSS variables). */
export const chart = {
  primary: 'var(--chart-1)',
  secondary: 'var(--chart-2)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
  severity: {
    Low: 'var(--chart-low)',
    Moderate: 'var(--chart-mod)',
    High: 'var(--chart-high)',
    Critical: 'var(--chart-crit)',
  },
  tick: { fill: 'var(--chart-axis)', fontSize: 12 },
  tooltip: {
    background: 'var(--raised)',
    border: '1px solid var(--line)',
    borderRadius: 14,
    boxShadow: 'var(--sh-md)',
    color: 'var(--ink)',
    fontSize: 13,
    padding: '8px 12px',
  } satisfies CSSProperties,
} as const

/** Light haptic feedback through the Vibration API (Android and most phones; silently ignored elsewhere).
 *  Reserved for meaningful moments, so people do not learn to ignore it:
 *  tick    a gesture or toggle committed
 *  success an action finished
 *  alert   a critical event that needs attention now */
const PATTERNS = { tick: 8, success: [10, 40, 10], alert: [60, 50, 60, 50, 120] } as const

export type Haptic = keyof typeof PATTERNS

export function haptic(kind: Haptic) {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
    // Reduced motion also means calmer feedback.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches && kind !== 'alert') return
    navigator.vibrate(PATTERNS[kind] as number | number[])
  } catch { /* feedback is a nicety, never a failure */ }
}

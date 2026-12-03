import { cn } from '@/lib/cn'
import { haptic } from '@/lib/haptics'

/** Navy (light) or plum (dark) when on, so green stays reserved for clinical priority and success states.
 *  Track at least 3:1 against cards in both appearances; the knob swaps colour so it always contrasts with the track. */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => { haptic('tick'); onChange(!checked) }}
      className={cn(
        'group relative h-8 w-14 shrink-0 rounded-full transition-colors transition-ios disabled:cursor-not-allowed disabled:opacity-45',
        // Invisible 44 px tall hit area
        'before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[""]',
        checked ? 'bg-[var(--on-fill)] hover:bg-[var(--on-fill-hover)]' : 'bg-control hover:bg-muted',
      )}
    >
      <span className={cn('absolute left-1 top-1 h-6 w-6 rounded-full shadow-sm transition-[transform,width] transition-ios group-active:w-7', checked ? 'translate-x-6 bg-primary-ink group-active:translate-x-5' : 'bg-white')} />
    </button>
  )
}

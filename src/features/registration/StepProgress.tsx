import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

/** Where you are in the form: one bar and one label per step. Any step can be tapped to go there. */
export function StepProgress({ steps, current, onGo }: { steps: readonly { id: string; label: string; short: string }[]; current: number; onGo: (i: number) => void }) {
  return (
    <nav aria-label="Form steps">
      <p className="sr-only" aria-live="polite">Step {current + 1} of {steps.length}: {steps[current]!.label}</p>
      <ol className="grid grid-cols-3 gap-2 sm:gap-3">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button type="button" onClick={() => onGo(i)} aria-current={i === current ? 'step' : undefined} className="group flex w-full flex-col gap-2.5 rounded-md py-1 text-left pointer-coarse:min-h-11">
              <span className="block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                <span className={cn('block h-full origin-left rounded-full bg-primary transition-transform duration-300 transition-ios', i <= current ? 'scale-x-100' : 'scale-x-0')} />
              </span>
              <span className={cn('flex items-center gap-1.5 text-footnote font-semibold', i === current ? 'text-ink' : 'text-muted group-hover:text-ink')}>
                {i < current ? <Check className="tick-draw size-4 shrink-0" aria-hidden="true" /> : <span className="num" aria-hidden="true">{i + 1}.</span>}
                <span className="sm:hidden">{s.short}</span><span className="hidden sm:inline">{s.label}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

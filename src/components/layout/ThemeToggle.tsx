import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '@/providers/useTheme'
import type { ThemePreference } from '@/providers/theme-context'
import { cn } from '@/lib/cn'

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light theme', Icon: Sun },
  { value: 'system', label: 'Match system theme', Icon: Monitor },
  { value: 'dark', label: 'Dark theme', Icon: Moon },
]

export function ThemeToggle({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme()
  return (
    <div role="radiogroup" aria-label="Theme" className={cn('flex gap-1 rounded-full bg-sunken p-1', className)}>
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={preference === value}
          aria-label={label}
          onClick={() => setPreference(value)}
          className={cn('grid h-9 flex-1 place-items-center rounded-full pointer-coarse:h-11 transition-[background-color,color,box-shadow] transition-ios', preference === value ? 'bg-raised text-ink shadow-sm' : 'text-muted hover:text-ink')}
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

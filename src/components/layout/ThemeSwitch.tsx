import { AnimatePresence, motion } from 'framer-motion'
import { Monitor, Moon, Sun } from 'lucide-react'
import { IconButton, Tooltip } from '@/components/ui'
import { useTheme } from '@/providers/useTheme'
import type { ThemePreference } from '@/providers/theme-context'

const NEXT: Record<ThemePreference, ThemePreference> = { system: 'light', light: 'dark', dark: 'system' }
const NAME: Record<ThemePreference, string> = { system: 'Match system', light: 'Light', dark: 'Dark' }
const ICON = { system: Monitor, light: Sun, dark: Moon } as const

/** One button that steps through Match system, Light and Dark. The icon shows the current choice.
 *  Choosing Match system is what lets the app follow the device (Apple asks apps not to override it). */
export function ThemeSwitch() {
  const { preference, setPreference } = useTheme()
  const Icon = ICON[preference]
  const next = NEXT[preference]
  return (
    <Tooltip label={`Theme: ${NAME[preference]}`} side="bottom">
      <IconButton
        label={`Theme: ${NAME[preference]}. Switch to ${NAME[next]}`}
        variant="plain"
        size="sm"
        onClick={() => setPreference(next)}
        className="text-ink-2"
        icon={
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={preference} initial={{ rotate: -60, opacity: 0, scale: 0.7 }} animate={{ rotate: 0, opacity: 1, scale: 1 }} exit={{ rotate: 60, opacity: 0, scale: 0.7 }} transition={{ duration: 0.16 }} className="grid place-items-center">
              <Icon />
            </motion.span>
          </AnimatePresence>
        }
      />
    </Tooltip>
  )
}

import type { ReactNode } from 'react'

/** Every screen starts with this: one title, one line of context, and the main actions. */
export function PageHeader({ title, description, actions, badge }: { title: string; description?: ReactNode; actions?: ReactNode; badge?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h1 data-large-title className="text-largetitle text-ink">{title}</h1>
          {badge}
        </div>
        {description && <p className="mt-1.5 max-w-2xl text-callout text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  )
}

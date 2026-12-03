import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { EmptyState, PageHeader } from '@/components/ui'
import { Page } from '@/components/layout/PageContainer'

export function NotFoundPage() {
  return (
    <Page narrow>
      <PageHeader title="Page not found" description="That address does not match any screen." />
      <EmptyState icon={<SearchX className="size-6" aria-hidden="true" />} title="Nothing here" description="Check the address, or go back to the overview." action={<Link to="/" className="inline-flex h-12 items-center rounded-md bg-primary px-6 font-semibold text-primary-ink">Back to overview</Link>} />
    </Page>
  )
}

import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/cn'

const VARIANT = {
  /** A name that opens its record. It sits among data, so it stays in ink and underlines on hover. */
  name: 'rounded-md font-semibold text-ink hover:underline pointer-coarse:-my-[0.8125rem] pointer-coarse:inline-block pointer-coarse:py-[0.8125rem]',
  /** A way onward from a section, standing on its own. Accent colour, so it reads as tappable without hovering. */
  action: 'inline-flex min-h-9 items-center whitespace-nowrap rounded-md text-callout font-semibold text-accent-ink hover:underline pointer-coarse:min-h-11',
  /** Inside a sentence. Always underlined, because colour alone would not mark it. */
  inline: 'rounded-md underline',
}

/** The three ways a text link looks. */
export function TextLink({ variant = 'name', className, ...rest }: LinkProps & { variant?: keyof typeof VARIANT }) {
  return <Link className={cn('underline-offset-4', VARIANT[variant], className)} {...rest} />
}

import type { LucideIcon, LucideProps } from 'lucide-react'

type Weight = 'regular' | 'medium' | 'semibold'

interface IconProps extends Omit<LucideProps, 'ref' | 'strokeWidth' | 'absoluteStrokeWidth'> {
  /** The glyph, for example `as={Bell}`. */
  as: LucideIcon
  /** Selected or "on" state. Apple fills a symbol when it is selected, so the glyph gets a soft fill and a heavier line. */
  filled?: boolean
  /** Line weight. Leave it out to follow the weight of the surrounding text (see index.css). */
  weight?: Weight
}

/** The one way to draw a glyph where state matters (navigation, toggles, tabs).
 *  Line weight follows the text around it, the way SF Symbols follow font weight.
 *  Other icons get the same weight rules from index.css without needing this component.
 *  Decorative by default: pass aria-label to make it meaningful. */
export function Icon({ as: Glyph, filled, weight, ...rest }: IconProps) {
  const labelled = rest['aria-label'] != null
  return <Glyph data-filled={filled || undefined} data-weight={filled && !weight ? 'semibold' : weight} aria-hidden={labelled ? undefined : true} {...rest} />
}

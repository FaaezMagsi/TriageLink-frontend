import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Tell tailwind-merge about our custom type scale, otherwise it treats
// text-body (a size) and text-primary-ink (a colour) as the same group and drops one.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['largetitle', 'value', 'title1', 'title2', 'title3', 'headline', 'body', 'callout', 'footnote', 'caption'] }],
    },
  },
})

/** Join class names and resolve Tailwind conflicts (last one wins). */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs))

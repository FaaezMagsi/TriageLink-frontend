import type { Transition, Variants } from 'framer-motion'

/** Motion follows Apple's fluid-interface rules: springs, not fixed tweens, for anything the person can touch.
 *  A spring is described by `bounce` (0 = critically damped, no overshoot) and `duration` (how fast it settles).
 *  Springs animate from the live on-screen value, so they can be interrupted and reversed at any moment. */
export const easeIOS = [0.32, 0.72, 0, 1] as const

/** Default for every interaction: smooth settle, no overshoot. */
export const spring: Transition = { type: 'spring', bounce: 0, duration: 0.4 }
/** Only for motion that follows a flick or throw, where a little overshoot feels physical. */
export const springMomentum: Transition = { type: 'spring', bounce: 0.2, duration: 0.4 }
export const fade: Transition = { duration: 0.2, ease: easeIOS }

/** How far a release velocity (px/s) will carry on its own, using Apple's exponential-decay projection. */
export const project = (velocity: number, deceleration = 0.998) =>
  ((velocity / 1000) * deceleration) / (1 - deceleration)

/** Opacity only. Switching sections should feel like changing tabs, not like a new page sliding in. */
export const pageVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.16, ease: easeIOS } },
}

/** Bottom sheet (phones). Leaves along the path it arrived on. */
export const bottomSheetVariants: Variants = {
  initial: { y: 'calc(100% + 1rem)' },
  animate: { y: 0, transition: spring },
  exit: { y: 'calc(100% + 1rem)', transition: spring },
}

/** Centred dialog (tablet and up). Exit is the exact reverse of entry. */
export const dialogVariants: Variants = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1, transition: spring },
  exit: { opacity: 0, scale: 0.96, transition: { ...spring, duration: 0.25 } },
}

/** Side panel (tablet and up). Slides in from the right edge and leaves the same way. */
export const sidePanelVariants: Variants = {
  initial: { x: 'calc(100% + 1rem)' },
  animate: { x: 0, transition: spring },
  exit: { x: 'calc(100% + 1rem)', transition: spring },
}

export const backdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: fade },
  exit: { opacity: 0, transition: fade },
}

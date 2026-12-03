/** A one-shot signal from the screen to the page transition: "the new screen is now on the page".
 *  See ViewTransitionLinks for why the transition has to wait for it. */
let waiting: (() => void) | null = null

/** The transition registers what to do when the new screen has been drawn. */
export function onRouteDrawn(fn: () => void) {
  waiting = fn
}

/** AppShell calls this after every route change. It does nothing when no transition is waiting. */
export function signalRouteDrawn() {
  const fn = waiting
  waiting = null
  fn?.()
}

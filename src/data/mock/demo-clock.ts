/** The one clock of the demo: real time, plus however far the demo has been moved ahead.
 *  Patient data, the top bar and every staff action read it, so no two times on screen can disagree. */
let ahead = 0

export const demoNow = () => Date.now() + ahead
/** How far the demo is ahead of real time, in milliseconds. */
export const demoAhead = () => ahead
/** Only DemoDataProvider calls this, so the screens are redrawn with the move. */
export const moveDemoClock = (ms: number) => { ahead += ms }

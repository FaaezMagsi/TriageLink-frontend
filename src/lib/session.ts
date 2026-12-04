/** Demo sign-in state. Kept in sessionStorage so each new visit (new tab or browser session) starts at the sign-in page.
 *  This is a convenience for the demo, not security: there is no server and nothing here is secret. */
const KEY = 'triagelink-session'

export function isSignedIn(): boolean {
  try { return sessionStorage.getItem(KEY) === '1' } catch { return false }
}
export function signIn(): void {
  try { sessionStorage.setItem(KEY, '1') } catch { /* storage blocked */ }
}
export function signOut(): void {
  try { sessionStorage.removeItem(KEY) } catch { /* storage blocked */ }
}

import { useContext } from 'react'
import { MciContext } from './mci-context'

export function useMci() {
  const v = useContext(MciContext)
  if (!v) throw new Error('useMci must be used inside MciProvider')
  return v
}

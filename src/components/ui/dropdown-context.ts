import { createContext, useContext } from 'react'

export const CloseContext = createContext<() => void>(() => {})
/** Lets content inside a Dropdown panel close it, for example after following a link. */
export const useDropdownClose = () => useContext(CloseContext)

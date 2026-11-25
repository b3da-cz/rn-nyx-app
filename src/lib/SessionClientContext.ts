import { createContext, useContext } from 'react'
import type { Nyx } from './Nyx'

export const SessionClientContext = createContext<Nyx | undefined>(undefined)
export const useSessionClient = () => useContext(SessionClientContext)

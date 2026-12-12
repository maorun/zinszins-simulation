import { createContext } from 'react'
import type { SimulationStore } from './simulation-store'

/** Hold the store instance of one `SimulationProvider`. Each provider has its own store. */
export const SimulationStoreContext = createContext<SimulationStore | undefined>(undefined)

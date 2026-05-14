/**
 * ==========================================
 * DATEI: store/AppContext.tsx
 * ZWECK: Globaler React Context mit useReducer — State-Root der App
 * ==========================================
 */
import { createContext, useContext, useReducer, useCallback, type ReactNode } from 'react'
import type { AppState } from '../types'
import type { AppAction } from './actions'
import { appReducer, initialState } from './reducer'

interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  /** Setzt einen Fehler im UI-State */
  setError: (message: string) => void
  /** Setzt eine Erfolgsmeldung im UI-State */
  setSuccess: (message: string) => void
  /** Setzt den Lade-Zustand */
  setLoading: (message: string) => void
  /** Beendet den Lade-Zustand */
  clearLoading: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

/**
 * Provider-Komponente — umschließt die gesamte App.
 * @param children - Kind-Elemente
 */
export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  const setError = useCallback((message: string) => {
    dispatch({ type: 'SET_ERROR', payload: message })
  }, [])

  const setSuccess = useCallback((message: string) => {
    dispatch({ type: 'SET_SUCCESS', payload: message })
    // Erfolgsmeldung nach 4 Sekunden automatisch ausblenden
    setTimeout(() => dispatch({ type: 'CLEAR_SUCCESS' }), 4000)
  }, [])

  const setLoading = useCallback((message: string) => {
    dispatch({ type: 'SET_LOADING', payload: message })
  }, [])

  const clearLoading = useCallback(() => {
    dispatch({ type: 'CLEAR_LOADING' })
  }, [])

  return (
    <AppContext.Provider value={{ state, dispatch, setError, setSuccess, setLoading, clearLoading }}>
      {children}
    </AppContext.Provider>
  )
}

/**
 * Hook für Zugriff auf den App-Context.
 * @returns AppContextValue
 */
export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppContext muss innerhalb von AppProvider verwendet werden.')
  return ctx
}

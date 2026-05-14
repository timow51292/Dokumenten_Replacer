/**
 * ==========================================
 * DATEI: components/layout/AppShell.tsx
 * ZWECK: Haupt-Layout mit NavBar, StatusBar und Seiteninhalt
 * ==========================================
 */
import type { ReactNode } from 'react'
import { NavBar } from './NavBar'
import { StatusBar } from './StatusBar'
import { useAppContext } from '../../store/AppContext'
import { Loader } from '../common/Loader'

interface AppShellProps {
  children: ReactNode
}

/**
 * Umschließt alle Seiten mit Navigation und globalem Status.
 * @param children - Seiteninhalt
 */
export function AppShell({ children }: AppShellProps) {
  const { state } = useAppContext()

  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      <StatusBar />
      <main className="flex-1 px-6 py-6 max-w-7xl mx-auto w-full">
        {children}
      </main>
      {state.ui.isLoading && <Loader message={state.ui.loadingMessage} />}
    </div>
  )
}
